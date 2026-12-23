"use server";
/**
 * Server Actions của chế độ Luyện tập theo chương / dạng bài. Như mọi Server
 * Action, đây là endpoint công khai: kiểm tra đầu vào bằng zod ở đây, còn xác
 * thực / ủy quyền nằm trong Data Access Layer (src/lib/data/practice.ts).
 */
import { z } from "zod";
import { checkPracticeAnswer, nextPracticeQuestion, PracticeError } from "@/lib/data/practice";
import { difficultySchema } from "@/lib/exam/linalg-options";
import type { PracticeCheckPayload, PracticeQuestionPayload } from "@/lib/practice/types";
import {
  practiceRecentStemsSchema,
  practiceTicketSchema,
  practiceTopicIdsSchema,
  questionResponseSchema,
} from "@/lib/schemas";

const slugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(100);
const previousSchema = z.string().max(40).nullable();

export type PracticeActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(task: () => Promise<T>): Promise<PracticeActionResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    if (error instanceof PracticeError) return { ok: false, error: error.message };
    throw error;
  }
}

export async function nextPracticeQuestionAction(
  slug: unknown,
  topicIds: unknown,
  previous: unknown,
  difficulty: unknown,
  recentStemKeys: unknown = [],
): Promise<PracticeActionResult<PracticeQuestionPayload>> {
  const s = slugSchema.safeParse(slug);
  if (!s.success) return { ok: false, error: "Môn học không hợp lệ." };
  const ids = practiceTopicIdsSchema.safeParse(topicIds);
  if (!ids.success) return { ok: false, error: "Hãy chọn ít nhất một dạng bài hợp lệ." };
  const d = difficultySchema.safeParse(difficulty);
  if (!d.success) return { ok: false, error: "Độ khó không hợp lệ." };
  const prev = previousSchema.catch(null).parse(previous);
  const recent = practiceRecentStemsSchema.catch([]).parse(recentStemKeys);
  return run(() => nextPracticeQuestion(s.data, ids.data, prev, d.data, recent));
}

export async function checkPracticeAnswerAction(
  slug: unknown,
  ticket: unknown,
  response: unknown,
): Promise<PracticeActionResult<PracticeCheckPayload>> {
  const s = slugSchema.safeParse(slug);
  const t = practiceTicketSchema.safeParse(ticket);
  const r = questionResponseSchema.safeParse(response);
  if (!s.success || !t.success || !r.success) return { ok: false, error: "Dữ liệu bài làm không hợp lệ." };
  return run(() => checkPracticeAnswer(s.data, t.data, r.data));
}
