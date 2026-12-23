/** Chuẩn hóa và so khớp đáp án Phần III (trả lời ngắn). */
import { parseRational } from "./rational";
import type { ShortAnswerType } from "./types";
import { sortedUnique } from "./matrix-utils";

/**
 * Đưa câu trả lời về dạng chuẩn để so sánh bằng `===`; null nếu không đọc được.
 *  - SCALAR: "0.5", " 1 / 2 ", "\frac{1}{2}", "m = 0,5" → "1/2"
 *  - VECTOR: "( 1; 0.5 )" → "(1;1/2)" (giữ thứ tự)
 *  - SET:    "{2; -1; 2}" → "{-1;2}" (bỏ trùng, không phụ thuộc thứ tự)
 *
 * VECTOR/SET ngăn cách bằng ";"; chỉ khi không có ";" thì dấu "," mới là dấu ngăn cách.
 */
export function normalizeShortAnswer(input: string, type: ShortAnswerType): string | null {
  const text = input.replace(/\$/g, "").trim();
  if (type === "SCALAR") {
    // Cho phép viết kèm tên đại lượng: "m = 3", "S = 1/2", "\lambda = -1".
    const value = parseRational(text.replace(/^\\?[a-zA-Zλ]+\s*=\s*/, ""));
    return value === null ? null : value.toString();
  }
  const body = text.replace(/\\left|\\right/g, "").replace(/^\s*\\?[({[]/, "").replace(/\\?[)}\]]\s*$/, "");
  const values = body.split(body.includes(";") ? ";" : ",").map(parseRational);
  if (!values.every((v) => v !== null)) return null;
  return type === "VECTOR" ? `(${values.join(";")})` : `{${sortedUnique(values).join(";")}}`;
}

/** Câu trả lời có khớp đáp án không (so sánh chính xác, không dùng sai số). */
export function matchesShortAnswer(input: string, answer: string, type: ShortAnswerType = "SCALAR"): boolean {
  const normalized = normalizeShortAnswer(input, type);
  return normalized !== null && normalized === normalizeShortAnswer(answer, type);
}
