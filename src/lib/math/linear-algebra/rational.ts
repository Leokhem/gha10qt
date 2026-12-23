/**
 * Số hữu tỉ chính xác cho bộ sinh đề Đại số tuyến tính.
 *
 * Lớp `Rational` (tử/mẫu nguyên an toàn, luôn tối giản, mẫu dương, không float) là
 * lõi dùng chung của dự án ở `../rational`; file này bổ sung phần đọc chuỗi →
 * số hữu tỉ CHÍNH XÁC, phục vụ so khớp đáp án trả lời ngắn.
 */
import { Rational } from "../rational";

export { Rational, gcd, lcm, rat, type RationalLike } from "../rational";

const DECIMAL = String.raw`(?:\d+(?:[.,]\d*)?|[.,]\d+)`;
const NUMBER_RE = new RegExp(`^([+-]?)(${DECIMAL})(?:/([+-]?)(${DECIMAL}))?$`);

/** "12", "0.5", ",25" → số hữu tỉ chính xác (0.5 = 5/10 = 1/2). */
function decimalToRational(text: string): Rational {
  const [whole, fraction = ""] = text.replace(",", ".").split(".");
  return Rational.of(Number(`${whole}${fraction}` || "0"), 10 ** fraction.length);
}

/**
 * Đọc một số do sinh viên gõ: số nguyên, thập phân (dấu "." hoặc ","), phân số a/b,
 * `\frac{a}{b}` / `\dfrac{a}{b}`, dấu trừ Unicode, có hoặc không có `$`. Khoảng trắng
 * thừa được bỏ qua, trừ khi nằm giữa hai chữ số ("1 1/2" mơ hồ → từ chối).
 * Trả về null nếu không đọc được, mẫu bằng 0 hoặc số quá lớn để giữ chính xác.
 */
export function parseRational(raw: string): Rational | null {
  const text = raw
    .replace(/[−–—‒]/g, "-")
    .replace(/[⁄∕÷]/g, "/")
    .replace(/\$/g, "")
    .replace(/\\[,;:! ]/g, " ")
    .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "$1/$2")
    .trim();
  if (/[\d.,]\s+[\d.,]/.test(text)) return null;
  const match = NUMBER_RE.exec(text.replace(/\s+/g, ""));
  if (!match) return null;
  const [, sign, top, bottomSign = "", bottom] = match;
  try {
    const value = decimalToRational(top).div(bottom === undefined ? 1 : decimalToRational(bottom));
    return (sign === "-") !== (bottomSign === "-") ? value.neg() : value;
  } catch (error) {
    // RangeError = mẫu bằng 0 hoặc vượt số nguyên an toàn: coi như không đọc được.
    if (error instanceof RangeError) return null;
    throw error;
  }
}
