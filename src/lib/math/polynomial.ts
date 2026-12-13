/**
 * Đa thức một biến hệ số hữu tỉ (chính xác), phục vụ bộ sinh đề Đại số tuyến tính:
 * định thức chứa tham số (nội suy), nghiệm hữu tỉ (định lý nghiệm hữu tỉ),
 * đa thức đặc trưng dạng tích.
 *
 * Quy ước: `Poly` là mảng hệ số từ BẬC CAO xuống bậc 0, ví dụ [1, -3, 2] = x² − 3x + 2.
 */
import { Rational, gcd, lcm, type RationalLike } from "./rational";

export type Poly = Rational[];

export function poly(coefs: readonly RationalLike[]): Poly {
  return trim(coefs.map((c) => Rational.from(c)));
}

/** Bỏ các hệ số 0 ở đầu (đa thức 0 → [0]). */
export function trim(p: Poly): Poly {
  let i = 0;
  while (i < p.length - 1 && p[i].isZero()) i++;
  return p.length === 0 ? [Rational.ZERO] : p.slice(i);
}

export function degree(p: Poly): number {
  const t = trim(p);
  return t.length === 1 && t[0].isZero() ? -Infinity : t.length - 1;
}

export function evaluate(p: Poly, x: RationalLike): Rational {
  const v = Rational.from(x);
  return p.reduce<Rational>((acc, c) => acc.mul(v).add(c), Rational.ZERO);
}

export function add(p: Poly, q: Poly): Poly {
  const n = Math.max(p.length, q.length);
  const a = [...Array<Rational>(n - p.length).fill(Rational.ZERO), ...p];
  const b = [...Array<Rational>(n - q.length).fill(Rational.ZERO), ...q];
  return trim(a.map((x, i) => x.add(b[i])));
}

export function scale(p: Poly, k: RationalLike): Poly {
  return trim(p.map((c) => c.mul(k)));
}

export function multiply(p: Poly, q: Poly): Poly {
  const out = Array.from({ length: p.length + q.length - 1 }, () => Rational.ZERO);
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j] = out[i + j].add(a.mul(b)))));
  return trim(out);
}

/** k·∏(x − rᵢ). */
export function fromRoots(roots: readonly RationalLike[], leading: RationalLike = 1): Poly {
  return roots.reduce<Poly>(
    (acc, r) => multiply(acc, [Rational.ONE, Rational.from(r).neg()]),
    [Rational.from(leading)],
  );
}

/** Chia p cho (x − r) bằng sơ đồ Horner; trả về thương (giả sử r là nghiệm). */
function deflate(p: Poly, r: Rational): Poly {
  const out: Rational[] = [];
  let acc = Rational.ZERO;
  for (let i = 0; i < p.length - 1; i++) {
    acc = acc.mul(r).add(p[i]);
    out.push(acc);
  }
  return out.length === 0 ? [Rational.ZERO] : out;
}

/** Đa thức nội suy Newton đi qua các điểm (xᵢ, yᵢ) — xᵢ đôi một khác nhau. */
export function interpolate(xs: readonly RationalLike[], ys: readonly RationalLike[]): Poly {
  if (xs.length !== ys.length || xs.length === 0) throw new RangeError("Cần cùng số điểm x và y (≥ 1).");
  const X = xs.map((x) => Rational.from(x));
  const coef = ys.map((y) => Rational.from(y));
  const n = X.length;
  for (let j = 1; j < n; j++) {
    for (let i = n - 1; i >= j; i--) coef[i] = coef[i].sub(coef[i - 1]).div(X[i].sub(X[i - j]));
  }
  // Dạng Newton → dạng chính tắc.
  let result: Poly = [coef[n - 1]];
  for (let i = n - 2; i >= 0; i--) result = add(multiply(result, [Rational.ONE, X[i].neg()]), [coef[i]]);
  return trim(result);
}

/** Đa thức bậc ≤ d xác định bởi hàm f, nội suy tại 0, 1, ..., d. */
export function fromSamples(f: (x: Rational) => Rational, maxDegree: number): Poly {
  const xs = Array.from({ length: maxDegree + 1 }, (_, i) => Rational.of(i));
  return interpolate(xs, xs.map(f));
}

function divisors(n: number): number[] {
  const a = Math.abs(n);
  const out: number[] = [];
  for (let d = 1; d * d <= a; d++) {
    if (a % d === 0) {
      out.push(d);
      if (d * d !== a) out.push(a / d);
    }
  }
  return out;
}

/**
 * Mọi nghiệm hữu tỉ của p (kể cả bội), sắp tăng dần. Đa thức tách hoàn toàn
 * trên Q khi số nghiệm bằng bậc — xem `splitsOverQ`.
 */
export function rationalRoots(p: Poly): Rational[] {
  let cur = trim(p);
  if (degree(cur) <= 0) return [];
  const roots: Rational[] = [];
  while (degree(cur) >= 1 && cur[cur.length - 1].isZero()) {
    roots.push(Rational.ZERO);
    cur = deflate(cur, Rational.ZERO);
  }
  let found = true;
  while (found && degree(cur) >= 1) {
    found = false;
    const d = cur.reduce((acc, c) => lcm(acc, c.den), 1);
    const ints = cur.map((c) => c.mul(d).num);
    const g = ints.reduce((acc, x) => gcd(acc, x), 0);
    const lead = ints[0] / g;
    const constant = ints[ints.length - 1] / g;
    search: for (const q of divisors(lead)) {
      for (const pNum of divisors(constant)) {
        for (const s of [1, -1]) {
          const r = Rational.of(s * pNum, q);
          if (evaluate(cur, r).isZero()) {
            roots.push(r);
            cur = deflate(cur, r);
            found = true;
            break search;
          }
        }
      }
    }
  }
  return roots.sort((a, b) => a.compare(b));
}

export function splitsOverQ(p: Poly): boolean {
  const d = degree(p);
  return d >= 1 && rationalRoots(p).length === d;
}

/** Gom nghiệm theo bội: [2, 2, 5] → [{root: 2, multiplicity: 2}, {root: 5, multiplicity: 1}]. */
export function groupRoots(roots: readonly Rational[]): { root: Rational; multiplicity: number }[] {
  const out: { root: Rational; multiplicity: number }[] = [];
  for (const r of [...roots].sort((a, b) => a.compare(b))) {
    const last = out.at(-1);
    if (last && last.root.equals(r)) last.multiplicity++;
    else out.push({ root: r, multiplicity: 1 });
  }
  return out;
}
