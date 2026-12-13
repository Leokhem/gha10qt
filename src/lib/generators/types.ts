/**
 * Kiến trúc Engine tự sinh câu hỏi.
 *
 *  - Mỗi `QuestionGenerator` sinh MỘT câu hỏi hoàn chỉnh theo chuẩn
 *    `UnifiedQuestion` (kèm `answerKey` và `solution`) từ một rng có seed.
 *  - Một `GeneratorSuite` gom các generator của một môn thành "ma trận đề":
 *    với mỗi loại câu (mcq / true_false / short_answer), danh sách
 *    (generator, số câu) theo đúng thứ tự xuất hiện trong đề.
 *  - `assembleExam` (engine.ts) đọc blueprint của môn và lắp đề từ suite
 *    (engine `generator`), từ ngân hàng (`bank`) hoặc kết hợp (`hybrid`).
 *
 * Generator là code thuần (không I/O), chỉ được gọi ở server: kết quả chứa đáp án.
 */
import type { QuestionType, UnifiedQuestion } from "../types/question";
import type { Rng } from "./random";

export interface GeneratorContext {
  rng: Rng;
  /** Thứ tự câu của generator này trong đề (0, 1, ...), dùng để luân phiên biến thể. */
  slot: number;
  /** UUID của câu hỏi sẽ sinh. */
  id: string;
  subjectSlug: string;
}

export interface QuestionGenerator<Q extends UnifiedQuestion = UnifiedQuestion> {
  /** Mã ổn định, ví dụ "gt-1.1". Lưu vào snapshot và báo lỗi câu hỏi. */
  id: string;
  /** Mã dạng trong đặc tả, ví dụ "1.1". */
  code: string;
  title: string;
  type: Q["type"];
  topic: string;
  generate(ctx: GeneratorContext): Q;
}

export interface PlanItem {
  generator: QuestionGenerator;
  count: number;
}

export interface GeneratorSuite {
  subjectSlug: string;
  /** Ma trận đề theo loại câu hỏi, đúng thứ tự xuất hiện trong đề. */
  plans: Partial<Record<QuestionType, PlanItem[]>>;
}

/** Lỗi khi generator không tạo được câu hợp lệ (engine sẽ thử lại với tham số khác). */
export class GeneratorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeneratorError";
  }
}
