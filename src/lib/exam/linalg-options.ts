/**
 * Lựa chọn đề của môn Đại số tuyến tính: độ khó + phạm vi Không gian Euclid.
 * Không chứa generator → an toàn để import từ Client Component.
 */
import { z } from "zod";
import { DIFFICULTIES, type Difficulty } from "../math/linear-algebra/types";

export const LINALG_SLUG = "dai-so-tuyen-tinh";

/**
 * Chỉ tài khoản có `include_euclid` được chọn khác "off" (kiểm tra ở server):
 *  - off:   4 chương lõi;
 *  - mixed: gộp 2 + 1 + 1 câu Euclid vào đề;
 *  - only:  cả 16 câu thuộc chuyên đề Không gian Euclid.
 */
export const EUCLID_MODES = ["off", "mixed", "only"] as const;
export type EuclidMode = (typeof EUCLID_MODES)[number];

export interface LinalgExamOptions {
  difficulty: Difficulty;
  euclid: EuclidMode;
}

export const DEFAULT_LINALG_OPTIONS: LinalgExamOptions = { difficulty: "standard_plus", euclid: "off" };

export const difficultySchema = z.enum(DIFFICULTIES as [Difficulty, ...Difficulty[]]);

/** Trường không gửi lên → mặc định; giá trị lạ → không hợp lệ. */
export const linalgOptionsSchema: z.ZodType<LinalgExamOptions, unknown> = z.object({
  difficulty: difficultySchema.default(DEFAULT_LINALG_OPTIONS.difficulty),
  euclid: z.enum(EUCLID_MODES).default(DEFAULT_LINALG_OPTIONS.euclid),
});

export const DIFFICULTY_NAME: Record<Difficulty, string> = {
  standard_plus: "Bình thường+",
  hard: "Khó",
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  standard_plus: `Đề ${DIFFICULTY_NAME.standard_plus}`,
  hard: `Đề ${DIFFICULTY_NAME.hard}`,
};

/** Nhãn của một đề đã sinh, suy ra từ tag câu hỏi; đề không thuộc bộ sinh này → []. */
export function linalgExamLabels(questions: readonly { tags?: string[] }[]): string[] {
  const difficulty = DIFFICULTIES.find((d) => questions[0]?.tags?.includes(d));
  if (!difficulty) return [];
  const euclid = questions.filter((q) => q.tags?.includes("euclid")).length;
  const labels = [DIFFICULTY_LABEL[difficulty]];
  if (euclid > 0) labels.push(euclid === questions.length ? "Chuyên đề Không gian Euclid" : "Có Không gian Euclid");
  return labels;
}
