/**
 * Luyện điền từ (cloze): tách câu thành đoạn chữ / chỗ trống, chuẩn hóa và
 * so khớp đáp án. Hàm thuần — dùng được ở client lẫn trong test.
 */
import type { TrietCloze } from "@/types/triet";

export type ClozeSegment =
  | { kind: "text"; text: string }
  /** `index` tính từ 0: `[___1___]` → 0. */
  | { kind: "blank"; index: number };

/** "A [___1___] B" → text "A ", blank 0, text " B". */
export function splitCloze(prompt: string): ClozeSegment[] {
  const segments: ClozeSegment[] = [];
  let last = 0;
  for (const m of prompt.matchAll(/\[___(\d+)___\]/g)) {
    const at = m.index ?? 0;
    if (at > last) segments.push({ kind: "text", text: prompt.slice(last, at) });
    segments.push({ kind: "blank", index: Number(m[1]) - 1 });
    last = at + m[0].length;
  }
  if (last < prompt.length) segments.push({ kind: "text", text: prompt.slice(last) });
  return segments;
}

/** Các loại gạch nối / gạch ngang: - ‐ ‑ ‒ – — ― − */
const DASHES = /[-‐-―−]/g;
/** Dấu câu / ngoặc / nháy ở hai đầu không làm sai đáp án. */
const EDGE_PUNCT = /^[\s"'“”‘’«».,;:!?()[\]]+|[\s"'“”‘’«».,;:!?()[\]]+$/g;

/**
 * Chuẩn hóa để so khớp: Unicode NFC (bàn phím macOS/iOS có thể gõ dạng tổ hợp),
 * chữ thường, mọi loại gạch nối coi như khoảng trắng ("kinh tế - vật chất" =
 * "kinh tế-vật chất" = "kinh tế vật chất"), chuẩn khoảng trắng quanh dấu phẩy,
 * gộp khoảng trắng thừa, bỏ dấu câu ở hai đầu.
 */
export function normalizeClozeAnswer(value: string): string {
  return value
    .normalize("NFC")
    .toLocaleLowerCase("vi")
    .replace(DASHES, " ")
    .replace(/\s*,\s*/g, ", ")
    .replace(/\s+/g, " ")
    .replace(EDGE_PUNCT, "")
    .trim();
}

/** Đúng nếu khớp đáp án chính hoặc một biến thể được chấp nhận. Ô trống luôn sai. */
export function isClozeAnswerCorrect(input: string, answer: string, variants: readonly string[] = []): boolean {
  const given = normalizeClozeAnswer(input);
  if (!given) return false;
  return [answer, ...variants].some((accepted) => normalizeClozeAnswer(accepted) === given);
}

export interface ClozeQuestion extends TrietCloze {
  /** `acceptable_variants[i]` ứng với `answers[i]`; thiếu = không có biến thể. */
  acceptable_variants?: readonly (readonly string[])[];
}

/** Kết quả từng chỗ trống theo thứ tự `answers`. */
export function checkClozeAnswers(question: ClozeQuestion, inputs: readonly string[]): boolean[] {
  return question.answers.map((answer, i) =>
    isClozeAnswerCorrect(inputs[i] ?? "", answer, question.acceptable_variants?.[i] ?? []),
  );
}

/** Lấy ngẫu nhiên tối đa `count` phần tử (Fisher–Yates trên bản sao). */
export function sampleItems<T>(items: readonly T[], count: number, random: () => number = Math.random): T[] {
  const pool = items.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.max(0, count));
}
