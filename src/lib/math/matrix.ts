/**
 * Đại số ma trận CHÍNH XÁC trên số hữu tỉ (lớp `Rational`) cho bộ sinh đề môn
 * Đại số tuyến tính. Không dùng số thực dấu phẩy động ở bất kỳ bước nào, nên
 * định thức, hạng, nghịch đảo, nghiệm hệ phương trình luôn đúng tuyệt đối.
 *
 * Quy ước: `Matrix` là mảng các HÀNG; `Vector` là mảng phần tử (vectơ cột khi
 * nhân với ma trận). Mọi hàm đều thuần, không sửa dữ liệu đầu vào. Sai kích thước
 * hoặc ma trận suy biến khi cần nghịch đảo sẽ ném RangeError.
 */
import { Rational, gcd, lcm, type RationalLike } from "./rational";

export type Matrix = Rational[][];
export type Vector = Rational[];
export type MatrixLike = readonly (readonly RationalLike[])[];
export type VectorLike = readonly RationalLike[];

// ---------------------------------------------------------------------------
// Khởi tạo & tiện ích
// ---------------------------------------------------------------------------

export function matrix(rows: MatrixLike): Matrix {
  if (rows.length === 0) throw new RangeError("Ma trận rỗng.");
  const cols = rows[0].length;
  if (cols === 0 || rows.some((r) => r.length !== cols)) {
    throw new RangeError("Các hàng của ma trận phải có cùng số cột (≥ 1).");
  }
  return rows.map((r) => r.map((x) => Rational.from(x)));
}

export function vector(values: VectorLike): Vector {
  return values.map((x) => Rational.from(x));
}

export function zeros(rows: number, cols: number): Matrix {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => Rational.ZERO));
}

export function identity(n: number): Matrix {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? Rational.ONE : Rational.ZERO)),
  );
}

export function diagonal(values: VectorLike): Matrix {
  const d = vector(values);
  return d.map((_, i) => d.map((x, j) => (i === j ? x : Rational.ZERO)));
}

export function shape(A: Matrix): [rows: number, cols: number] {
  return [A.length, A[0]?.length ?? 0];
}

export function isSquare(A: Matrix): boolean {
  const [r, c] = shape(A);
  return r === c;
}

function assertSquare(A: Matrix, op: string): number {
  const [r, c] = shape(A);
  if (r !== c) throw new RangeError(`${op} cần ma trận vuông (nhận ${r}×${c}).`);
  return r;
}

export function clone(A: Matrix): Matrix {
  return A.map((r) => r.slice());
}

export function row(A: Matrix, i: number): Vector {
  return A[i].slice();
}

export function column(A: Matrix, j: number): Vector {
  return A.map((r) => r[j]);
}

/** Ghép các vectơ thành ma trận có các vectơ đó là CỘT. */
export function fromColumns(columns: readonly VectorLike[]): Matrix {
  if (columns.length === 0) throw new RangeError("Cần ít nhất một cột.");
  const n = columns[0].length;
  if (columns.some((c) => c.length !== n)) throw new RangeError("Các cột phải cùng độ dài.");
  return Array.from({ length: n }, (_, i) => columns.map((c) => Rational.from(c[i])));
}

/** Ma trận cột n×1 từ vectơ. */
export function columnMatrix(v: VectorLike): Matrix {
  return v.map((x) => [Rational.from(x)]);
}

/** Ghép ngang [A | B]. */
export function augment(A: Matrix, B: Matrix | Vector): Matrix {
  const right: Matrix = Array.isArray(B[0]) ? (B as Matrix) : columnMatrix(B as Vector);
  if (right.length !== A.length) throw new RangeError("Ghép ngang cần cùng số hàng.");
  return A.map((r, i) => [...r, ...right[i]]);
}

export function equals(A: Matrix, B: Matrix): boolean {
  const [r1, c1] = shape(A);
  const [r2, c2] = shape(B);
  return r1 === r2 && c1 === c2 && A.every((r, i) => r.every((x, j) => x.equals(B[i][j])));
}

export function vectorEquals(u: Vector, v: Vector): boolean {
  return u.length === v.length && u.every((x, i) => x.equals(v[i]));
}

export function isIdentity(A: Matrix): boolean {
  return isSquare(A) && equals(A, identity(A.length));
}

export function isZeroMatrix(A: Matrix): boolean {
  return A.every((r) => r.every((x) => x.isZero()));
}

export function isZeroVector(v: Vector): boolean {
  return v.every((x) => x.isZero());
}

export function isDiagonal(A: Matrix): boolean {
  return A.every((r, i) => r.every((x, j) => i === j || x.isZero()));
}

export function isSymmetric(A: Matrix): boolean {
  return isSquare(A) && equals(A, transpose(A));
}

export function isIntegerMatrix(A: Matrix): boolean {
  return A.every((r) => r.every((x) => x.isInteger()));
}

export function toNumbers(A: Matrix): number[][] {
  return A.map((r) => r.map((x) => x.toNumber()));
}

export function vectorToNumbers(v: Vector): number[] {
  return v.map((x) => x.toNumber());
}

/** Giá trị tuyệt đối lớn nhất của các phần tử (dùng để giới hạn độ "xấu" của đề). */
export function maxAbs(A: Matrix | Vector): number {
  const flat: Rational[] = Array.isArray(A[0]) ? (A as Matrix).flat() : (A as Vector);
  return flat.reduce((m, x) => Math.max(m, Math.abs(x.toNumber())), 0);
}

/** Mẫu số chung nhỏ nhất của mọi phần tử. */
export function commonDenominator(A: Matrix | Vector): number {
  const flat: Rational[] = Array.isArray(A[0]) ? (A as Matrix).flat() : (A as Vector);
  return flat.reduce((d, x) => lcm(d, x.den), 1);
}

// ---------------------------------------------------------------------------
// Phép toán
// ---------------------------------------------------------------------------

function assertSameShape(A: Matrix, B: Matrix, op: string): void {
  const [r1, c1] = shape(A);
  const [r2, c2] = shape(B);
  if (r1 !== r2 || c1 !== c2) throw new RangeError(`${op}: kích thước ${r1}×${c1} và ${r2}×${c2} không khớp.`);
}

export function add(A: Matrix, B: Matrix): Matrix {
  assertSameShape(A, B, "Cộng ma trận");
  return A.map((r, i) => r.map((x, j) => x.add(B[i][j])));
}

export function sub(A: Matrix, B: Matrix): Matrix {
  assertSameShape(A, B, "Trừ ma trận");
  return A.map((r, i) => r.map((x, j) => x.sub(B[i][j])));
}

export function scale(A: Matrix, k: RationalLike): Matrix {
  const c = Rational.from(k);
  return A.map((r) => r.map((x) => x.mul(c)));
}

/** pA + qI. */
export function affine(A: Matrix, p: RationalLike, q: RationalLike): Matrix {
  const n = assertSquare(A, "pA + qI");
  return add(scale(A, p), scale(identity(n), q));
}

export function transpose(A: Matrix): Matrix {
  const [r, c] = shape(A);
  return Array.from({ length: c }, (_, j) => Array.from({ length: r }, (_, i) => A[i][j]));
}

export function multiply(A: Matrix, B: Matrix): Matrix {
  const [r1, c1] = shape(A);
  const [r2, c2] = shape(B);
  if (c1 !== r2) throw new RangeError(`Không nhân được ma trận ${r1}×${c1} với ${r2}×${c2}.`);
  return Array.from({ length: r1 }, (_, i) =>
    Array.from({ length: c2 }, (_, j) => {
      let s = Rational.ZERO;
      for (let k = 0; k < c1; k++) s = s.add(A[i][k].mul(B[k][j]));
      return s;
    }),
  );
}

/** Tích nhiều ma trận từ trái sang phải. */
export function product(...factors: Matrix[]): Matrix {
  if (factors.length === 0) throw new RangeError("Cần ít nhất một ma trận.");
  return factors.reduce((acc, M) => multiply(acc, M));
}

export function multiplyVector(A: Matrix, v: VectorLike): Vector {
  const [, c] = shape(A);
  if (v.length !== c) throw new RangeError(`Không nhân được ma trận ${A.length}×${c} với vectơ ${v.length} chiều.`);
  return A.map((r) => r.reduce((s, x, j) => s.add(x.mul(v[j])), Rational.ZERO));
}

export function power(A: Matrix, k: number): Matrix {
  const n = assertSquare(A, "Lũy thừa");
  if (!Number.isInteger(k)) throw new RangeError("Số mũ phải nguyên.");
  if (k < 0) return power(inverse(A), -k);
  let result = identity(n);
  let base = A;
  let e = k;
  while (e > 0) {
    if (e & 1) result = multiply(result, base);
    base = multiply(base, base);
    e >>= 1;
  }
  return result;
}

export function trace(A: Matrix): Rational {
  const n = assertSquare(A, "Vết");
  let s = Rational.ZERO;
  for (let i = 0; i < n; i++) s = s.add(A[i][i]);
  return s;
}

export function dot(u: VectorLike, v: VectorLike): Rational {
  if (u.length !== v.length) throw new RangeError("Tích vô hướng cần hai vectơ cùng chiều.");
  return u.reduce<Rational>((s, x, i) => s.add(Rational.from(x).mul(v[i])), Rational.ZERO);
}

export function vectorAdd(u: VectorLike, v: VectorLike): Vector {
  if (u.length !== v.length) throw new RangeError("Cộng vectơ cần cùng chiều.");
  return u.map((x, i) => Rational.from(x).add(v[i]));
}

export function vectorSub(u: VectorLike, v: VectorLike): Vector {
  if (u.length !== v.length) throw new RangeError("Trừ vectơ cần cùng chiều.");
  return u.map((x, i) => Rational.from(x).sub(v[i]));
}

export function vectorScale(v: VectorLike, k: RationalLike): Vector {
  return v.map((x) => Rational.from(x).mul(k));
}

/** Tổ hợp tuyến tính Σ cᵢ·vᵢ. */
export function linearCombination(coefs: VectorLike, vectors: readonly VectorLike[]): Vector {
  if (coefs.length !== vectors.length || vectors.length === 0) throw new RangeError("Số hệ số phải bằng số vectơ.");
  return vectors.reduce<Vector>(
    (acc, v, i) => vectorAdd(acc, vectorScale(v, coefs[i])),
    vectors[0].map(() => Rational.ZERO),
  );
}

/** Ma trận con bỏ hàng i, cột j. */
export function minorMatrix(A: Matrix, i: number, j: number): Matrix {
  return A.filter((_, r) => r !== i).map((r) => r.filter((_, c) => c !== j));
}

/** Phần bù đại số Aᵢⱼ = (−1)^{i+j}·Mᵢⱼ (chỉ số từ 0). */
export function cofactor(A: Matrix, i: number, j: number): Rational {
  assertSquare(A, "Phần bù đại số");
  const m = det(minorMatrix(A, i, j));
  return (i + j) % 2 === 0 ? m : m.neg();
}

/** Ma trận phụ hợp adj(A) = (Aⱼᵢ) — thỏa A·adj(A) = det(A)·I. */
export function adjugate(A: Matrix): Matrix {
  const n = assertSquare(A, "Ma trận phụ hợp");
  if (n === 1) return [[Rational.ONE]];
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => cofactor(A, j, i)));
}

// ---------------------------------------------------------------------------
// Định thức, hạng, dạng bậc thang
// ---------------------------------------------------------------------------

/** Định thức bằng khử Gauss trên Q (chính xác). */
export function det(A: Matrix): Rational {
  const n = assertSquare(A, "Định thức");
  const M = clone(A);
  let result = Rational.ONE;
  for (let c = 0; c < n; c++) {
    let p = c;
    while (p < n && M[p][c].isZero()) p++;
    if (p === n) return Rational.ZERO;
    if (p !== c) {
      [M[p], M[c]] = [M[c], M[p]];
      result = result.neg();
    }
    const pivot = M[c][c];
    result = result.mul(pivot);
    for (let r = c + 1; r < n; r++) {
      if (M[r][c].isZero()) continue;
      const f = M[r][c].div(pivot);
      for (let k = c; k < n; k++) M[r][k] = M[r][k].sub(f.mul(M[c][k]));
    }
  }
  return result;
}

export interface RrefResult {
  /** Ma trận bậc thang rút gọn. */
  matrix: Matrix;
  /** Chỉ số cột trụ (theo thứ tự hàng). */
  pivots: number[];
  rank: number;
}

/**
 * Dạng bậc thang rút gọn theo hàng. `columns` giới hạn số cột được chọn làm trụ
 * (dùng cho ma trận bổ sung [A | b]: chỉ tìm trụ trong phần A khi cần).
 */
export function rref(A: Matrix, columns = shape(A)[1]): RrefResult {
  const M = clone(A);
  const [rows, cols] = shape(M);
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < Math.min(columns, cols) && r < rows; c++) {
    let p = r;
    while (p < rows && M[p][c].isZero()) p++;
    if (p === rows) continue;
    [M[p], M[r]] = [M[r], M[p]];
    const pivot = M[r][c];
    M[r] = M[r].map((x) => x.div(pivot));
    for (let i = 0; i < rows; i++) {
      if (i === r || M[i][c].isZero()) continue;
      const f = M[i][c];
      M[i] = M[i].map((x, k) => x.sub(f.mul(M[r][k])));
    }
    pivots.push(c);
    r++;
  }
  return { matrix: M, pivots, rank: pivots.length };
}

export function rank(A: Matrix): number {
  return rref(A).rank;
}

export function isInvertible(A: Matrix): boolean {
  return isSquare(A) && !det(A).isZero();
}

/** Ma trận nghịch đảo bằng Gauss–Jordan trên [A | I]. Ném RangeError nếu A suy biến. */
export function inverse(A: Matrix): Matrix {
  const n = assertSquare(A, "Nghịch đảo");
  const { matrix: R, pivots } = rref(augment(A, identity(n)), n);
  if (pivots.length < n) throw new RangeError("Ma trận suy biến (det = 0), không khả nghịch.");
  return R.map((r) => r.slice(n));
}

/** Một cơ sở của không gian nghiệm Ax = 0 (mỗi ẩn tự do = 1, các ẩn tự do khác = 0). */
export function nullspace(A: Matrix): Vector[] {
  const [, n] = shape(A);
  const { matrix: R, pivots } = rref(A);
  const free = Array.from({ length: n }, (_, j) => j).filter((j) => !pivots.includes(j));
  return free.map((f) => {
    const v = Array.from({ length: n }, (_, j) => (j === f ? Rational.ONE : Rational.ZERO));
    pivots.forEach((p, i) => {
      v[p] = R[i][f].neg();
    });
    return v;
  });
}

export type LinearSolution =
  | { kind: "unique"; solution: Vector; rank: number }
  | { kind: "none"; rank: number; augmentedRank: number }
  | {
      kind: "infinite";
      /** Nghiệm riêng ứng với mọi ẩn tự do bằng 0. */
      particular: Vector;
      /** Cơ sở của không gian nghiệm thuần nhất (một vectơ cho mỗi ẩn tự do). */
      basis: Vector[];
      /** Chỉ số các ẩn tự do. */
      free: number[];
      rank: number;
    };

/** Giải Ax = b chính xác (định lý Kronecker–Capelli). */
export function solveLinearSystem(A: Matrix, b: VectorLike): LinearSolution {
  const [rows, n] = shape(A);
  if (b.length !== rows) throw new RangeError(`Vế phải có ${b.length} phần tử, cần ${rows}.`);
  const { matrix: R, pivots } = rref(augment(A, vector(b)), n);
  const rankA = pivots.length;
  const inconsistent = R.some((r) => r.slice(0, n).every((x) => x.isZero()) && !r[n].isZero());
  if (inconsistent) return { kind: "none", rank: rankA, augmentedRank: rankA + 1 };

  const particular = Array.from({ length: n }, () => Rational.ZERO);
  pivots.forEach((p, i) => {
    particular[p] = R[i][n];
  });
  if (rankA === n) return { kind: "unique", solution: particular, rank: rankA };
  const free = Array.from({ length: n }, (_, j) => j).filter((j) => !pivots.includes(j));
  return { kind: "infinite", particular, basis: nullspace(A), free, rank: rankA };
}

/**
 * Hệ số đa thức đặc trưng chuẩn det(λI − A), từ bậc cao xuống bậc 0 (hệ số đầu = 1),
 * tính bằng thuật toán Faddeev–LeVerrier trên Q.
 * Lưu ý: det(A − λI) = (−1)ⁿ · det(λI − A).
 */
export function characteristicPolynomial(A: Matrix): Rational[] {
  const n = assertSquare(A, "Đa thức đặc trưng");
  const coefs: Rational[] = [Rational.ONE];
  let Mk = zeros(n, n);
  for (let k = 1; k <= n; k++) {
    Mk = add(multiply(A, Mk), scale(identity(n), coefs[k - 1]));
    coefs.push(trace(multiply(A, Mk)).div(-k));
  }
  return coefs;
}

/**
 * Dạng bậc thang KHÔNG chứa phân số (chỉ dùng phép Rᵢ ← p·Rᵢ − q·Rⱼ rồi chia cho
 * ƯCLN của hàng) — để trình bày lời giải gọn đẹp. Các hàng 0 dồn xuống cuối.
 * `columns` giới hạn số cột được chọn làm trụ.
 */
export function integerEchelon(A: Matrix, columns = shape(A)[1]): Matrix {
  const scaleRow = (r: Rational[]): Rational[] => {
    const d = r.reduce((acc, x) => lcm(acc, x.den), 1);
    const ints = r.map((x) => x.mul(d).num);
    const g = ints.reduce((acc, x) => gcd(acc, x), 0) || 1;
    const firstNonZero = ints.find((x) => x !== 0) ?? 1;
    const s = firstNonZero < 0 ? -g : g;
    return ints.map((x) => Rational.of(x / s));
  };
  const M = A.map(scaleRow);
  const [rows, cols] = shape(M);
  let r = 0;
  for (let c = 0; c < Math.min(columns, cols) && r < rows; c++) {
    // Ưu tiên trụ có trị tuyệt đối nhỏ nhất để số giữ nhỏ.
    let p = -1;
    for (let i = r; i < rows; i++) {
      if (M[i][c].isZero()) continue;
      if (p < 0 || M[i][c].abs().compare(M[p][c].abs()) < 0) p = i;
    }
    if (p < 0) continue;
    [M[p], M[r]] = [M[r], M[p]];
    for (let i = r + 1; i < rows; i++) {
      if (M[i][c].isZero()) continue;
      const a = M[r][c];
      const b = M[i][c];
      M[i] = scaleRow(M[i].map((x, k) => x.mul(a).sub(b.mul(M[r][k]))));
    }
    r++;
  }
  return M;
}
