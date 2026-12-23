/**
 * Kiểu dữ liệu của bộ sinh đề Đại số tuyến tính vô hạn (cấu trúc 8 – 4 – 4).
 *
 * Câu hỏi sinh ra CHỨA đáp án và lời giải: chỉ gọi ở server, lược bỏ đáp án
 * trước khi gửi xuống client.
 */
import type { OptionKey, StatementKey } from "../../types/question";

export type Difficulty = "standard_plus" | "hard";
export type ExamPart = "part1_mcq" | "part2_tf" | "part3_short";
export type CoreChapter = "matrix_determinant" | "linear_system" | "vector_space" | "linear_map_eigen";
export type Chapter = CoreChapter | "euclid";

export const DIFFICULTIES: readonly Difficulty[] = ["standard_plus", "hard"];
export const CORE_CHAPTERS: readonly CoreChapter[] = [
  "matrix_determinant",
  "linear_system",
  "vector_space",
  "linear_map_eigen",
];

export interface QuestionMetadata {
  templateId: string;
  /** Cùng (templateId, seed, difficulty) luôn sinh lại đúng câu này. */
  seed: number;
  difficulty: Difficulty;
  part: ExamPart;
  chapter: Chapter;
  isEuclid: boolean;
}

interface QuestionBase {
  /** Đề bài: chữ + LaTeX trong `$...$` / `$$...$$`. */
  stem: string;
  /** Lời giải chi tiết đầy đủ. */
  solution: string;
  metadata: QuestionMetadata;
}

export interface McqItem extends QuestionBase {
  part: "part1_mcq";
  options: Record<OptionKey, string>;
  correct: OptionKey;
}

export interface TrueFalseItem extends QuestionBase {
  part: "part2_tf";
  statements: Record<StatementKey, string>;
  /** Đúng/Sai theo thứ tự a, b, c, d. */
  answers: [boolean, boolean, boolean, boolean];
  /** Lời giải riêng cho từng ý. */
  statementSolutions: Record<StatementKey, string>;
}

export type ShortAnswerType = "SCALAR" | "VECTOR" | "SET";

export interface ShortAnswerItem extends QuestionBase {
  part: "part3_short";
  answerType: ShortAnswerType;
  /** Đáp án dạng chuẩn hóa ("-3", "7/2"): so khớp bằng `matchesShortAnswer`. */
  answer: string;
  answerLatex: string;
}

export type GeneratedItem = McqItem | TrueFalseItem | ShortAnswerItem;

export interface QuestionTemplate<Q extends GeneratedItem = GeneratedItem> {
  templateId: string;
  title: string;
  part: Q["part"];
  chapter: Chapter;
  isEuclid: boolean;
  generate(seed: number, difficulty: Difficulty): Q;
}

/** Bộ template theo từng phần của đề. */
export interface TemplateSet {
  part1: readonly QuestionTemplate<McqItem>[];
  part2: readonly QuestionTemplate<TrueFalseItem>[];
  part3: readonly QuestionTemplate<ShortAnswerItem>[];
}
