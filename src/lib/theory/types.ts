/**
 * Kiểu dữ liệu của phần Lý thuyết — an toàn để import từ Client Component.
 * `text` là văn bản có LaTeX theo cú pháp của `MathText`.
 */
export interface TheoryFormula {
  label: string;
  /** Luôn có dấu `$$…$$` (bộ nạp tự thêm nếu file thiếu). */
  latex: string;
  note: string;
}

export interface TheoryStep {
  action: string;
  detail: string;
}

export interface TheoryExample {
  problem: string;
  solutionSteps: string[];
  finalAnswer: string;
}

export interface TheoryTopic {
  id: string;
  title: string;
  intuition: string;
  formulas: TheoryFormula[];
  steps: TheoryStep[];
  traps: string[];
  example: TheoryExample | null;
}

export interface TheoryChapter {
  /** Duy nhất trong một môn, ví dụ "1" hoặc "5-euclid". */
  key: string;
  chapterNumber: number;
  /** "Chương 1" */
  label: string;
  /** Tên chương, đã bỏ tiền tố "Chương 1:". */
  title: string;
  isEuclid: boolean;
  topics: TheoryTopic[];
}
