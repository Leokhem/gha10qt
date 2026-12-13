/**
 * Thống kê thô theo từng Phần cho màn hình kết quả: ngoài điểm, đếm số câu đúng
 * (trắc nghiệm, trả lời ngắn) hoặc số ý đúng (đúng/sai — mỗi câu 4 ý).
 * Code thuần, không I/O — dùng được cả ở client.
 */
import type { AttemptResult, ExamSection } from "../types/exam";
import { STATEMENT_KEYS, type QuestionType } from "../types/question";
import { roundScore } from "./number";

export interface SectionTally {
  key: string;
  title: string;
  type: QuestionType;
  score: number;
  maxScore: number;
  /** "statement" cho Phần đúng/sai (đếm theo ý), "question" cho các Phần còn lại. */
  unit: "question" | "statement";
  /** Số câu đúng (hoặc số ý đúng với Phần đúng/sai). */
  correct: number;
  /** Tổng số câu (hoặc tổng số ý = 4 × số câu với Phần đúng/sai). */
  total: number;
  /** Số câu trong Phần. */
  questionCount: number;
  /** Số câu đạt trọn điểm (đúng/sai: đúng cả 4 ý). */
  fullyCorrect: number;
}

export function tallySections(sections: ExamSection[], result: AttemptResult): SectionTally[] {
  return sections.map((section) => {
    const sectionResult = result.sections.find((s) => s.key === section.key);
    const isTrueFalse = section.type === "true_false";
    let correct = 0;
    let fullyCorrect = 0;
    for (const id of section.questionIds) {
      const q = result.questions[id];
      if (q?.status === "correct") fullyCorrect++;
      if (isTrueFalse) {
        correct += STATEMENT_KEYS.filter((k) => q?.statements?.[k] === true).length;
      } else if (q?.status === "correct") {
        correct++;
      }
    }
    const questionCount = section.questionIds.length;
    return {
      key: section.key,
      title: section.title,
      type: section.type,
      score: roundScore(sectionResult?.score ?? 0),
      maxScore: roundScore(sectionResult?.maxScore ?? 0),
      unit: isTrueFalse ? "statement" : "question",
      correct,
      total: isTrueFalse ? questionCount * STATEMENT_KEYS.length : questionCount,
      questionCount,
      fullyCorrect,
    };
  });
}

/** Nhãn ngắn kiểu "32/40 câu đúng" hoặc "11/16 ý đúng". */
export function tallyLabel(t: Pick<SectionTally, "correct" | "total" | "unit">): string {
  return `${t.correct}/${t.total} ${t.unit === "statement" ? "ý" : "câu"} đúng`;
}
