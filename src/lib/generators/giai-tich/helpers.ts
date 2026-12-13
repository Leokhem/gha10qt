/**
 * Tiện ích LaTeX dùng chung cho các generator môn Giải tích.
 */
import { formatTerms, monomial, paren } from "../../math/latexFormat";
import { Rational, lcm, type RationalLike } from "../../math/rational";

export const tex = String.raw;

/** Bọc công thức inline. */
export const m = (s: string) => `$${s}$`;

/** Hiển thị đẹp: `\displaystyle\lim_{x \to a}`. */
export const lim = (to: string) => tex`\displaystyle\lim_{x \to ${to}}`;

/** Đối số nhân: k = 1 → "x", k = 3 → "3x". */
export function arg(k: number, variable = "x"): string {
  if (k === 1) return variable;
  if (k === -1) return `-${variable}`;
  return `${k}${variable}`;
}

export const sin = (k: number, v = "x") => tex`\sin ${arg(k, v)}`;
export const cos = (k: number, v = "x") => tex`\cos ${arg(k, v)}`;

/** `\dfrac{num}{den}`. */
export const frac = (num: string, den: string) => tex`\dfrac{${num}}{${den}}`;

/**
 * Phân số có hệ số hữu tỉ: c · numBody / denBody, gộp hệ số vào tử/mẫu.
 * `coefFrac(rat(3,2), "(x - 1)", "x^4")` = "\dfrac{3(x - 1)}{2x^4}".
 */
export function coefFrac(coef: RationalLike, numBody: string, denBody: string): string {
  const c = Rational.from(coef);
  if (c.isZero()) return "0";
  const a = c.abs();
  const top = numBody ? (a.num === 1 ? numBody : `${a.num}${numBody}`) : String(a.num);
  const bottom = denBody ? (a.den === 1 ? denBody : `${a.den}${denBody}`) : String(a.den);
  const body = bottom === "1" ? top : frac(top, bottom);
  return c.sign < 0 ? `-${body}` : body;
}

/** Tích các lũy thừa: `mono([["x", 2], ["y", 5]])` = "x^2y^5" (bỏ mũ 0). */
export function mono(factors: [string, number][]): string {
  return factors.map(([v, d]) => monomial(v, d)).join("");
}

/** Điểm `(1; -2)` với tọa độ hữu tỉ. */
export function point(x: RationalLike, y: RationalLike, dfrac = false): string {
  const fx = Rational.from(x).toLatex({ dfrac });
  const fy = Rational.from(y).toLatex({ dfrac });
  const body = `${fx}; ${fy}`;
  return /frac/.test(body) ? paren(body) : `(${body})`;
}

/** Giá trị giới hạn: hữu tỉ hoặc vô cực. */
export type LimitValue = Rational | "+inf" | "-inf";

export function limitTex(v: LimitValue): string {
  if (v === "+inf") return tex`+\infty`;
  if (v === "-inf") return tex`-\infty`;
  return v.toLatex();
}

export function addLimit(v: LimitValue, r: RationalLike): LimitValue {
  return typeof v === "string" ? v : v.add(r);
}

/**
 * Tổ hợp tuyến tính có hệ số hữu tỉ, rút mẫu chung ra ngoài:
 * [{5/3, ""}, {-2/3, "e^{-3x}"}] → "\dfrac{1}{3}\left(5 - 2e^{-3x}\right)".
 */
export function combo(terms: { coef: RationalLike; body: string }[]): string {
  const live = terms.map((t) => ({ coef: Rational.from(t.coef), body: t.body })).filter((t) => !t.coef.isZero());
  if (live.length === 0) return "0";
  const d = live.reduce((acc, t) => lcm(acc, t.coef.den), 1);
  if (d === 1) return formatTerms(live);
  const inner = formatTerms(live.map((t) => ({ coef: t.coef.mul(d), body: t.body })));
  if (live.length === 1) return formatTerms(live);
  return tex`\dfrac{1}{${d}}\left(${inner}\right)`;
}

/** Ngoặc vuông co giãn. */
export const bracket = (s: string) => tex`\left[${s}\right]`;

/** Lấy phần tử ngẫu nhiên khác giá trị đã có (so bằng ===). */
export function distinctPair<T>(pick: () => T, equal: (a: T, b: T) => boolean = (a, b) => a === b): [T, T] {
  const a = pick();
  for (let i = 0; i < 100; i++) {
    const b = pick();
    if (!equal(a, b)) return [a, b];
  }
  throw new Error("Không chọn được cặp khác nhau");
}
