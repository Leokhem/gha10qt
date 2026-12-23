/**
 * Kiểm tra một câu hỏi sinh tự động trước khi đưa vào đề:
 *  - không có NaN / Infinity / undefined / null lọt vào văn bản,
 *  - nội dung và answer_key đi qua đúng schema zod của cột DB (vòng tròn
 *    UnifiedQuestion → cột → UnifiedQuestion),
 *  - câu trắc nghiệm có 4 phương án đôi một khác nhau.
 */
import { toQuestionColumns, toUnifiedQuestion } from "../questions/mapper";
import type { Json } from "../supabase/database.types";
import { OPTION_KEYS, STATEMENT_KEYS, type UnifiedQuestion } from "../types/question";
import { GeneratorError } from "./types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BAD_TOKEN = /NaN|Infinity|undefined|\bnull\b|\[object /;

/** Chuẩn hóa phương án để so trùng: bỏ khoảng trắng, \left/\right, \dfrac ≡ \frac. */
export function normalizeOption(text: string): string {
  return text
    .replace(/\\dfrac/g, "\\frac")
    .replace(/\\left|\\right/g, "")
    .replace(/\\[,;:! ]/g, "")
    .replace(/\s+/g, "");
}

/**
 * Khóa so trùng đề bài: chuẩn hóa như phương án (bỏ khoảng trắng, \left/\right,
 * \dfrac ≡ \frac) và không phân biệt hoa thường.
 */
export function normalizeStem(stem: string): string {
  return normalizeOption(stem).toLowerCase();
}

/** Mọi đoạn văn bản hiển thị của câu hỏi (đề, phương án, mệnh đề, lời giải). */
export function questionTexts(q: UnifiedQuestion): string[] {
  const texts = [q.stem, q.solution ?? ""];
  if (q.type === "mcq") texts.push(...OPTION_KEYS.map((k) => q.options[k]));
  if (q.type === "true_false") texts.push(...STATEMENT_KEYS.map((k) => q.statements[k]));
  return texts;
}

export function assertValidQuestion(q: UnifiedQuestion): void {
  if (!UUID_RE.test(q.id)) throw new GeneratorError(`ID câu hỏi không phải UUID: ${q.id}`);
  for (const text of questionTexts(q)) {
    if (typeof text !== "string") throw new GeneratorError(`Văn bản không phải chuỗi ở câu ${q.id}`);
    const bad = BAD_TOKEN.exec(text);
    if (bad) throw new GeneratorError(`Văn bản chứa "${bad[0]}": ${text.slice(0, 160)}`);
  }
  if (!q.stem.trim()) throw new GeneratorError("Đề bài rỗng");

  if (q.type === "mcq") {
    const seen = new Set<string>();
    for (const key of OPTION_KEYS) {
      const option = q.options[key];
      if (!option?.trim()) throw new GeneratorError(`Phương án ${key} rỗng`);
      const normalized = normalizeOption(option);
      if (seen.has(normalized)) throw new GeneratorError(`Phương án bị trùng: ${option}`);
      seen.add(normalized);
    }
  }

  // Vòng tròn qua schema zod của cột DB: content / answer_key phải hợp lệ.
  const columns = toQuestionColumns(q);
  try {
    toUnifiedQuestion(
      { ...columns, content: columns.content as unknown as Json, answer_key: columns.answer_key as unknown as Json },
      q.subjectSlug,
    );
  } catch (error) {
    throw new GeneratorError(`Câu hỏi không qua schema: ${(error as Error).message}`);
  }
}
