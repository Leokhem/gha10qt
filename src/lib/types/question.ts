/**
 * Mô hình câu hỏi thống nhất (UnifiedQuestion) cho mọi môn học.
 *
 * 3 loại câu hỏi, theo cấu trúc đề 3 phần:
 *  - `mcq`          Phần I   · Trắc nghiệm 4 lựa chọn A/B/C/D
 *  - `true_false`   Phần II  · 4 mệnh đề a/b/c/d, mỗi mệnh đề Đúng/Sai
 *  - `short_answer` Phần III · Trả lời ngắn, 5 sub-type:
 *        scalar | matrix | vector | condition | parametric
 *
 * Văn bản (đề, lựa chọn, mệnh đề, lời giải) là chuỗi có thể chứa LaTeX
 * trong `$...$` (inline) hoặc `$$...$$` (display), render bằng KaTeX.
 *
 * QUAN TRỌNG: `answerKey` và `solution` chỉ tồn tại ở server. Client chỉ nhận
 * `PublicQuestion` trong lúc làm bài; đáp án chỉ được gửi xuống sau khi nộp.
 */

export const QUESTION_TYPES = ["mcq", "true_false", "short_answer"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const SHORT_ANSWER_SUBTYPES = [
  "scalar",
  "matrix",
  "vector",
  "condition",
  "parametric",
] as const;
export type ShortAnswerSubtype = (typeof SHORT_ANSWER_SUBTYPES)[number];

export const OPTION_KEYS = ["A", "B", "C", "D"] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

export const STATEMENT_KEYS = ["a", "b", "c", "d"] as const;
export type StatementKey = (typeof STATEMENT_KEYS)[number];

export const COMPARISON_OPS = ["<", "<=", ">", ">=", "=", "!="] as const;
export type ComparisonOp = (typeof COMPARISON_OPS)[number];

/** Sai số chấp nhận khi so sánh số thực: |x - key| <= max(abs, rel·|key|). */
export interface Tolerance {
  abs?: number;
  rel?: number;
}

// ---------------------------------------------------------------------------
// Short answer: đặc tả ô nhập (public) và đáp án (server-only) theo sub-type
// ---------------------------------------------------------------------------

interface SpecBase {
  /** Gợi ý hiển thị dưới ô nhập, ví dụ "Làm tròn đến hàng phần trăm". */
  hint?: string;
}

export interface ScalarSpec extends SpecBase {
  subtype: "scalar";
  unit?: string;
}

export interface MatrixSpec extends SpecBase {
  subtype: "matrix";
  rows: number;
  cols: number;
  /**
   * Đề yêu cầu một ma trận đường chéo: ô ngoài đường chéo bỏ trống được hiểu là 0
   * (phòng thi gợi ý 0, trạng thái câu chỉ xét các ô trên đường chéo, trang Xem lại
   * hiển thị 0). Bản công khai của `MatrixKey.unorderedDiagonal` — hai cờ luôn đi cùng nhau.
   */
  diagonal?: boolean;
}

export interface VectorSpec extends SpecBase {
  subtype: "vector";
  dimension: number;
  orientation?: "row" | "column";
  /** Nhãn từng thành phần, ví dụ ["x", "y", "z"]. */
  labels?: string[];
}

export interface ConditionSpec extends SpecBase {
  subtype: "condition";
  /** Tên biến/tham số, ví dụ "m". */
  variable: string;
  /** Số mệnh đề so sánh tối đa sinh viên được nhập (ví dụ m ≠ 2 và m ≠ −2 → 2). */
  maxClauses: number;
}

export interface ParametricSpec extends SpecBase {
  subtype: "parametric";
  /** Ẩn cần biểu diễn, ví dụ ["x", "y", "z"]. */
  variables: string[];
  /** Tham số tự do, ví dụ ["t"]. */
  parameters: string[];
}

export type ShortAnswerSpec =
  | ScalarSpec
  | MatrixSpec
  | VectorSpec
  | ConditionSpec
  | ParametricSpec;

export interface ScalarKey {
  subtype: "scalar";
  value: number;
  tolerance?: Tolerance;
}

export interface MatrixKey {
  subtype: "matrix";
  value: number[][];
  tolerance?: Tolerance;
  /**
   * Đáp án là ma trận đường chéo mà thứ tự các phần tử trên đường chéo chính
   * không quan trọng (ví dụ ma trận đường chéo đồng dạng với A): chấp nhận bài làm
   * có mọi phần tử ngoài đường chéo bằng 0 và multiset đường chéo khớp đáp án.
   * Ô ngoài đường chéo bỏ trống được hiểu là 0.
   */
  unorderedDiagonal?: boolean;
}

export interface VectorKey {
  subtype: "vector";
  value: number[];
  tolerance?: Tolerance;
  /** Chấp nhận mọi vectơ khác 0 cùng phương (vectơ riêng, vectơ chỉ phương...). */
  acceptScalarMultiple?: boolean;
}

export interface ConditionClause {
  op: ComparisonOp;
  value: number;
}

export interface ConditionKey {
  subtype: "condition";
  clauses: ConditionClause[];
  combinator: "and" | "or";
  tolerance?: Tolerance;
}

export interface ParametricKey {
  subtype: "parametric";
  /** Một điểm thuộc tập nghiệm (nghiệm riêng). */
  point: number[];
  /** Các vectơ chỉ phương, mỗi phần tử ứng với một tham số. */
  directions: number[][];
  /**
   * `affine` (mặc định): chấp nhận mọi cách tham số hóa cho cùng một tập nghiệm.
   * `exact`: phải trùng khớp từng hệ số.
   */
  mode?: "affine" | "exact";
  tolerance?: Tolerance;
}

export type ShortAnswerKey =
  | ScalarKey
  | MatrixKey
  | VectorKey
  | ConditionKey
  | ParametricKey;

type SpecFor<S extends ShortAnswerSubtype> = Extract<ShortAnswerSpec, { subtype: S }>;
type KeyFor<S extends ShortAnswerSubtype> = Extract<ShortAnswerKey, { subtype: S }>;

// ---------------------------------------------------------------------------
// UnifiedQuestion
// ---------------------------------------------------------------------------

export interface QuestionMeta {
  id: string;
  subjectSlug: string;
  /** Đề bài (Markdown nhẹ + LaTeX). */
  stem: string;
  topic?: string | null;
  difficulty?: 1 | 2 | 3 | null;
  tags?: string[];
  /** Lời giải chi tiết — chỉ có sau khi nộp bài. */
  solution?: string | null;
}

export interface McqQuestion extends QuestionMeta {
  type: "mcq";
  options: Record<OptionKey, string>;
  answerKey: { correct: OptionKey };
}

export interface TrueFalseQuestion extends QuestionMeta {
  type: "true_false";
  statements: Record<StatementKey, string>;
  answerKey: { correct: Record<StatementKey, boolean> };
}

export type ShortAnswerQuestion<S extends ShortAnswerSubtype = ShortAnswerSubtype> =
  S extends ShortAnswerSubtype
    ? QuestionMeta & {
        type: "short_answer";
        spec: SpecFor<S>;
        answerKey: KeyFor<S>;
      }
    : never;

/** Câu hỏi đầy đủ (kèm đáp án) — chỉ dùng ở server. */
export type UnifiedQuestion = McqQuestion | TrueFalseQuestion | ShortAnswerQuestion;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** Câu hỏi an toàn để gửi xuống client trong lúc làm bài (không có đáp án/lời giải). */
export type PublicQuestion = DistributiveOmit<UnifiedQuestion, "answerKey" | "solution">;

// ---------------------------------------------------------------------------
// Bài làm của sinh viên — giữ nguyên chuỗi gõ vào, chỉ parse khi chấm
// ---------------------------------------------------------------------------

export interface McqResponse {
  type: "mcq";
  choice: OptionKey | null;
}

export interface TrueFalseResponse {
  type: "true_false";
  values: Partial<Record<StatementKey, boolean>>;
}

export interface ScalarResponse {
  type: "short_answer";
  subtype: "scalar";
  value: string;
}

export interface MatrixResponse {
  type: "short_answer";
  subtype: "matrix";
  cells: string[][];
}

export interface VectorResponse {
  type: "short_answer";
  subtype: "vector";
  components: string[];
}

export interface ConditionResponse {
  type: "short_answer";
  subtype: "condition";
  clauses: { op: ComparisonOp; value: string }[];
  combinator: "and" | "or";
}

export interface ParametricResponse {
  type: "short_answer";
  subtype: "parametric";
  /** Mỗi hàng ứng với một ẩn: [hằng số, hệ số tham số 1, hệ số tham số 2, ...]. Ô trống = 0. */
  rows: string[][];
}

export type ShortAnswerResponse =
  | ScalarResponse
  | MatrixResponse
  | VectorResponse
  | ConditionResponse
  | ParametricResponse;

export type QuestionResponse = McqResponse | TrueFalseResponse | ShortAnswerResponse;

/** Toàn bộ bài làm: questionId → câu trả lời. */
export type AnswerSheet = Record<string, QuestionResponse>;
