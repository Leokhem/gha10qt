/**
 * Dựng biểu thức LaTeX gọn gàng từ các số hạng có hệ số hữu tỉ:
 *  - ẩn số hạng có hệ số 0,
 *  - bỏ hệ số 1 (và viết "-x" thay cho "-1x"), trừ khi là hằng số,
 *  - chuẩn hóa dấu: không bao giờ sinh ra "+ -", "- -", "+ +".
 *
 * Quy ước: `body` là phần chữ đã là LaTeX hợp lệ ("x^2", "\sin 3x", "e^{2x}").
 * `body` rỗng nghĩa là hằng số.
 */
import { Rational, type RationalLike } from "./rational";

export interface Term {
  coef: RationalLike;
  /** Phần chữ; rỗng/không có = hằng số. */
  body?: string;
  /**
   * Cách viết hệ số phân số: "coef" → `\frac{2}{3}x` (mặc định),
   * "merge" → `\frac{2x}{3}` (hợp với π: `\frac{\pi}{4}`).
   */
  fraction?: "coef" | "merge";
}

export interface FormatOptions {
  fraction?: "coef" | "merge";
  dfrac?: boolean;
}

/** Thân bắt đầu bằng chữ số hoặc phân số cần `\cdot` để không bị đọc thành hỗn số / số khác. */
function needsCdot(body: string): boolean {
  return /^[0-9]/.test(body) || /^\\d?frac/.test(body);
}

/** |hệ số| × thân, không kèm dấu. */
function magnitude(coef: Rational, body: string, fraction: "coef" | "merge", dfrac: boolean): string {
  const a = coef.abs();
  if (!body) return a.toLatex({ dfrac });
  const frac = dfrac ? "\\dfrac" : "\\frac";
  if (a.isInteger()) {
    if (a.num === 1) return body;
    return needsCdot(body) ? `${a.num} \\cdot ${body}` : `${a.num}${body}`;
  }
  if (fraction === "merge") {
    const top = a.num === 1 ? body : needsCdot(body) ? `${a.num} \\cdot ${body}` : `${a.num}${body}`;
    return `${frac}{${top}}{${a.den}}`;
  }
  return needsCdot(body) ? `${a.toLatex({ dfrac })} \\cdot ${body}` : `${a.toLatex({ dfrac })}${body}`;
}

/** Ghép các số hạng thành một biểu thức. Trả về "0" nếu mọi hệ số bằng 0. */
export function formatTerms(terms: Term[], options: FormatOptions = {}): string {
  const out: string[] = [];
  for (const term of terms) {
    const coef = Rational.from(term.coef);
    if (coef.isZero()) continue;
    const mag = magnitude(coef, term.body ?? "", term.fraction ?? options.fraction ?? "coef", options.dfrac ?? false);
    if (out.length === 0) out.push(coef.sign < 0 ? `-${mag}` : mag);
    else out.push(coef.sign < 0 ? `- ${mag}` : `+ ${mag}`);
  }
  return out.length > 0 ? out.join(" ") : "0";
}

/** Một số hạng đơn: `formatTerm(-1, "x")` = "-x", `formatTerm(3, "")` = "3". */
export function formatTerm(coef: RationalLike, body = "", options: FormatOptions = {}): string {
  return formatTerms([{ coef, body }], options);
}

/** `x`, `x^2`, `x^{12}`; bậc 0 → "" (hằng số). */
export function monomial(variable: string, degree: number): string {
  if (degree === 0) return "";
  if (degree === 1) return variable;
  return degree >= 0 && degree < 10 ? `${variable}^${degree}` : `${variable}^{${degree}}`;
}

/** Đa thức theo hệ số từ bậc cao xuống bậc thấp: `poly([1, -3, 2])` = "x^2 - 3x + 2". */
export function poly(coefs: RationalLike[], variable = "x", options: FormatOptions = {}): string {
  const n = coefs.length - 1;
  return formatTerms(
    coefs.map((coef, i) => ({ coef, body: monomial(variable, n - i) })),
    options,
  );
}

/** Nhị thức `x - r` (r = 0 → "x"). */
export function linearFactor(root: RationalLike, variable = "x"): string {
  return formatTerms([{ coef: 1, body: variable }, { coef: Rational.from(root).neg() }]);
}

/**
 * Chuẩn hóa dấu cho chuỗi đã ghép tay: "+ -" → "-", "- -" → "+", "+ +" → "+",
 * "- +" → "-", bỏ dấu "+" ở đầu biểu thức.
 */
export function normalizeSigns(expr: string): string {
  let current = expr;
  let previous: string;
  do {
    previous = current;
    current = current
      .replace(/\+\s*-/g, "- ")
      .replace(/-\s*-/g, "+ ")
      .replace(/\+\s*\+/g, "+ ")
      .replace(/-\s*\+/g, "- ");
  } while (current !== previous);
  return current.replace(/\s{2,}/g, " ").replace(/^\s*\+\s*/, "").trim();
}

/** Bọc ngoặc co giãn. */
export function paren(expr: string): string {
  return `\\left(${expr}\\right)`;
}

/** Bọc ngoặc nếu biểu thức có nhiều số hạng hoặc bắt đầu bằng dấu trừ. */
export function parenIfNeeded(expr: string): string {
  return /^-|.\s[+-]\s/.test(expr) ? paren(expr) : expr;
}

/** Số hữu tỉ → LaTeX. */
export function texNum(value: RationalLike, options: { dfrac?: boolean } = {}): string {
  return Rational.from(value).toLatex(options);
}

/**
 * Lũy thừa với cơ số hữu tỉ: `2^n`, `(-3)^n`, `\left(\frac{1}{3}\right)^n`.
 * Cơ số 1 → "" (để dùng làm `body` của hằng số).
 */
export function powerOf(base: RationalLike, exponent = "n"): string {
  const b = Rational.from(base);
  if (b.equals(1)) return "";
  const exp = exponent.length === 1 ? exponent : `{${exponent}}`;
  if (b.isInteger()) return b.num < 0 ? `(${b.num})^${exp}` : `${b.num}^${exp}`;
  return `${paren(b.toLatex())}^${exp}`;
}

/** `e^{kx}`: k = 0 → "" (hằng số 1), k = 1 → `e^{x}`, k = -2 → `e^{-2x}`. */
export function expBody(k: RationalLike, variable = "x"): string {
  const r = Rational.from(k);
  if (r.isZero()) return "";
  return `e^{${formatTerm(r, variable)}}`;
}

/** `e^r` cho số mũ hữu tỉ: 0 → "1", 1 → "e", -6 → `e^{-6}`, 1/2 → `e^{\frac{1}{2}}`. */
export function expOf(exponent: RationalLike): string {
  const r = Rational.from(exponent);
  if (r.isZero()) return "1";
  if (r.equals(1)) return "e";
  return `e^{${r.toLatex()}}`;
}
