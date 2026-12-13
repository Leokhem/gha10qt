import type { Tolerance } from "../types/question";

const UNSIGNED = String.raw`(?:\d+(?:[.,]\d*)?|[.,]\d+)`;
const DECIMAL_RE = new RegExp(String.raw`^[+-]?${UNSIGNED}(?:e[+-]?\d+)?$`, "i");
const FRACTION_RE = new RegExp(String.raw`^([+-]?)(${UNSIGNED})/([+-]?)(${UNSIGNED})$`);

/**
 * Đọc số sinh viên gõ vào. Chấp nhận:
 *  - số nguyên / thập phân, dấu thập phân là "," hoặc "." (0,5 · 0.5 · -2 · .25)
 *  - phân số a/b, dấu đặt ở tử hoặc mẫu (1/2 · -3/4 · 3/-4 · 2,5/5)
 *  - dấu trừ Unicode (−, –) và gạch phân số (⁄, ∕, ÷)
 *  - ký hiệu khoa học (1e-3)
 * Khoảng trắng quanh dấu được bỏ qua ("- 3 / 4"), nhưng khoảng trắng nằm giữa
 * hai chữ số ("1 1/2", "1 000") là mơ hồ nên bị từ chối thay vì đọc thành 11/2.
 * Trả về null nếu không đọc được hoặc ô trống.
 */
export function parseNumber(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  const trimmed = raw
    .trim()
    .replace(/[−–—‒]/g, "-")
    .replace(/[⁄∕÷]/g, "/");
  if (trimmed === "") return null;
  if (/[\d.,]\s+[\d.,]/.test(trimmed)) return null;
  const s = trimmed.replace(/\s+/g, "");

  const fraction = FRACTION_RE.exec(s);
  if (fraction) {
    const numerator = Number(fraction[2].replace(",", "."));
    const denominator = Number(fraction[4].replace(",", "."));
    if (denominator === 0 || !Number.isFinite(numerator) || !Number.isFinite(denominator)) return null;
    const value = numerator / denominator;
    const negative = (fraction[1] === "-") !== (fraction[3] === "-");
    return negative ? -value : value;
  }

  if (!DECIMAL_RE.test(s)) return null;
  const value = Number(s.replace(",", "."));
  return Number.isFinite(value) ? value : null;
}

export function isBlank(raw: string | null | undefined): boolean {
  return raw == null || raw.trim() === "";
}

export const DEFAULT_TOLERANCE: Required<Tolerance> = { abs: 1e-6, rel: 1e-9 };

export function approxEqual(actual: number, expected: number, tolerance?: Tolerance): boolean {
  const abs = tolerance?.abs ?? DEFAULT_TOLERANCE.abs;
  const rel = tolerance?.rel ?? DEFAULT_TOLERANCE.rel;
  return Math.abs(actual - expected) <= Math.max(abs, rel * Math.abs(expected));
}

/** Làm tròn điểm về 2 chữ số thập phân, tránh nhiễu dấu phẩy động (0.1 + 0.2). */
export function roundScore(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
