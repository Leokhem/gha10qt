/**
 * Dựng câu trắc nghiệm 4 lựa chọn từ bản nháp: 1 đáp án đúng + danh sách đáp án
 * nhiễu xếp theo mức ưu tiên (lỗi sai phổ biến trước, phương án dự phòng sau).
 * Lấy 3 phương án nhiễu đầu tiên KHÁC đáp án đúng và khác nhau đôi một, rồi
 * xáo vị trí A/B/C/D bằng rng.
 */
import { OPTION_KEYS, type McqQuestion, type OptionKey } from "../types/question";
import type { GeneratorContext, QuestionGenerator } from "./types";
import { GeneratorError } from "./types";
import { normalizeOption } from "./validate";

export interface McqDraft {
  stem: string;
  /** Văn bản phương án đúng (có thể chứa `$...$`). */
  correct: string;
  /** Phương án nhiễu theo thứ tự ưu tiên; cần ít nhất 3 phương án khác nhau. */
  distractors: string[];
  /** Lời giải từng bước (LaTeX). */
  solution: string;
  /** Ghi đè độ khó mặc định của generator cho câu này. */
  difficulty?: 1 | 2 | 3;
}

export function pickDistractors(correct: string, candidates: string[], count = 3): string[] {
  const seen = new Set([normalizeOption(correct)]);
  const picked: string[] = [];
  for (const candidate of candidates) {
    const key = normalizeOption(candidate);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(candidate);
    if (picked.length === count) return picked;
  }
  throw new GeneratorError(`Chỉ có ${picked.length}/${count} phương án nhiễu khác nhau cho đáp án ${correct}`);
}

export interface McqGeneratorSpec {
  id: string;
  code: string;
  title: string;
  topic: string;
  difficulty: 1 | 2 | 3;
  draft(ctx: GeneratorContext): McqDraft;
}

export function defineMcqGenerator(spec: McqGeneratorSpec): QuestionGenerator<McqQuestion> {
  return {
    id: spec.id,
    code: spec.code,
    title: spec.title,
    type: "mcq",
    topic: spec.topic,
    generate(ctx) {
      const draft = spec.draft(ctx);
      const distractors = pickDistractors(draft.correct, draft.distractors);
      const ordered = ctx.rng.shuffle([draft.correct, ...distractors]);
      const options = Object.fromEntries(OPTION_KEYS.map((key, i) => [key, ordered[i]])) as Record<OptionKey, string>;
      const correct = OPTION_KEYS[ordered.indexOf(draft.correct)];
      return {
        id: ctx.id,
        subjectSlug: ctx.subjectSlug,
        type: "mcq",
        topic: spec.topic,
        difficulty: draft.difficulty ?? spec.difficulty,
        tags: [spec.id],
        stem: draft.stem,
        options,
        answerKey: { correct },
        solution: draft.solution,
      };
    },
  };
}
