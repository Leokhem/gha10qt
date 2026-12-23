/**
 * Snapshot đề do generator sinh, gắn với một lượt thi (exam_attempts):
 *
 *   question_snapshot  — mảng phần PUBLIC của từng câu (giống cột questions.content
 *                        + topic/difficulty/tags + mã generator). Client theo phiên
 *                        được đọc để hiển thị đề.
 *   answer_snapshot    — map id → { answer_key, solution, metadata? }. Bị thu hồi quyền SELECT
 *                        ở tầng column grant (giống questions.answer_key/solution):
 *                        chỉ service_role đọc khi chấm điểm / xem lại sau khi nộp.
 *
 * Cùng định dạng được dùng cho chế độ xem trước (lưu trong bộ nhớ server).
 */
import { answerSnapshotSchema, questionSnapshotSchema, type GeneratedMetadata } from "../schemas";
import type { GeneratedQuestion } from "../generators/engine";
import type { Json } from "../supabase/database.types";
import type { PublicQuestion, UnifiedQuestion } from "../types/question";
import { toPublicQuestion, toQuestionColumns, toUnifiedQuestion } from "./mapper";

export interface QuestionSnapshotEntry {
  id: string;
  type: UnifiedQuestion["type"];
  content: Json;
  topic: string | null;
  difficulty: number | null;
  tags: string[];
  generator: string | null;
}

export type AnswerSnapshot = Record<string, { answer_key: Json; solution: string; metadata?: GeneratedMetadata }>;

export interface ExamSnapshot {
  questions: QuestionSnapshotEntry[];
  answers: AnswerSnapshot;
}

export function toSnapshot(generated: GeneratedQuestion[]): ExamSnapshot {
  const questions: QuestionSnapshotEntry[] = [];
  const answers: AnswerSnapshot = {};
  for (const { generatorId, question, metadata } of generated) {
    const cols = toQuestionColumns(question);
    questions.push({
      id: cols.id,
      type: cols.type,
      content: cols.content as unknown as Json,
      topic: cols.topic,
      difficulty: cols.difficulty,
      tags: cols.tags,
      generator: generatorId,
    });
    answers[cols.id] = {
      answer_key: cols.answer_key as unknown as Json,
      solution: cols.solution,
      ...(metadata ? { metadata } : {}),
    };
  }
  return { questions, answers };
}

/** Đọc phần public của snapshot (dữ liệu từ DB → kiểm tra bằng zod). Snapshot hỏng/rỗng → []. */
export function parseQuestionSnapshot(raw: unknown): QuestionSnapshotEntry[] {
  if (raw === null || raw === undefined) return [];
  return questionSnapshotSchema.parse(raw) as QuestionSnapshotEntry[];
}

export function parseAnswerSnapshot(raw: unknown): AnswerSnapshot {
  if (raw === null || raw === undefined) return {};
  return answerSnapshotSchema.parse(raw) as AnswerSnapshot;
}

export function publicFromSnapshot(entries: QuestionSnapshotEntry[], subjectSlug: string): PublicQuestion[] {
  return entries.map((e) => toPublicQuestion(e, subjectSlug));
}

export function fullFromSnapshot(
  entries: QuestionSnapshotEntry[],
  answers: AnswerSnapshot,
  subjectSlug: string,
): UnifiedQuestion[] {
  return entries.map((e) => {
    const key = answers[e.id];
    if (!key) throw new Error(`Thiếu đáp án trong snapshot cho câu ${e.id}`);
    return toUnifiedQuestion({ ...e, answer_key: key.answer_key, solution: key.solution }, subjectSlug);
  });
}

/** Mã generator của một câu trong snapshot (null nếu không phải câu sinh tự động). */
export function generatorOf(entries: QuestionSnapshotEntry[], questionId: string): string | null {
  return entries.find((e) => e.id === questionId)?.generator ?? null;
}
