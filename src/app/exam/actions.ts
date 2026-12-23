"use server";
/**
 * Server Actions là endpoint công khai: luôn kiểm tra đầu vào bằng zod,
 * còn xác thực/ủy quyền nằm trong Data Access Layer (src/lib/data).
 */
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ExamError,
  reportQuestion,
  saveAnswers,
  startExam,
  submitExam,
  type ReportResult,
  type SaveResult,
} from "@/lib/data/exams";
import { EXAM_MODES, MAX_CHAPTER_KEYS, normalizeChapterKeys } from "@/lib/exam/chapters";
import { linalgOptionsSchema } from "@/lib/exam/linalg-options";
import { answerSheetSchema, questionReportSchema } from "@/lib/schemas";

const attemptIdSchema = z.string().min(1).max(64);
const slugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const examModeSchema = z.enum(EXAM_MODES);
const chapterKeysSchema = z.array(z.string().regex(/^[0-9]{1,2}$/)).min(1).max(MAX_CHAPTER_KEYS);

export type StartExamState = { error: string } | null;

export async function startExamAction(_prev: StartExamState, formData: FormData): Promise<StartExamState> {
  const slug = slugSchema.safeParse(formData.get("slug"));
  if (!slug.success) return { error: "Môn học không hợp lệ." };
  // Chỉ form Đại số tuyến tính gửi hai trường này; các môn khác nhận giá trị mặc định và bỏ qua.
  const options = linalgOptionsSchema.safeParse({
    difficulty: formData.get("difficulty") ?? undefined,
    euclid: formData.get("euclid") ?? undefined,
  });
  if (!options.success) return { error: "Lựa chọn đề không hợp lệ. Hãy tải lại trang." };
  const mode = examModeSchema.safeParse(formData.get("mode") ?? "standard");
  if (!mode.success) return { error: "Chế độ đề không hợp lệ." };
  let chapters: string[] = [];
  if (mode.data === "chapters") {
    const parsed = chapterKeysSchema.safeParse(formData.getAll("chapter"));
    if (!parsed.success) return { error: "Hãy tích chọn ít nhất 1 chương." };
    const normalized = normalizeChapterKeys(slug.data, parsed.data);
    if (!normalized) return { error: "Danh sách chương không hợp lệ." };
    chapters = normalized;
  }

  let attemptId: string;
  try {
    attemptId = await startExam(slug.data, { linalgOptions: options.data, chapterKeys: chapters });
  } catch (error) {
    if (error instanceof ExamError) return { error: error.message };
    throw error;
  }
  redirect(`/exam/${attemptId}`);
}

export async function saveAnswersAction(attemptId: unknown, answers: unknown): Promise<SaveResult> {
  const id = attemptIdSchema.safeParse(attemptId);
  const sheet = answerSheetSchema.safeParse(answers);
  if (!id.success || !sheet.success) return { ok: false, reason: "error" };
  return saveAnswers(id.data, sheet.data);
}

export type SubmitResult = { ok: true; redirectTo: string } | { ok: false; error: string };

export async function submitExamAction(attemptId: unknown, answers: unknown): Promise<SubmitResult> {
  const id = attemptIdSchema.safeParse(attemptId);
  const sheet = answerSheetSchema.safeParse(answers);
  if (!id.success || !sheet.success) return { ok: false, error: "Dữ liệu bài làm không hợp lệ." };
  await submitExam(id.data, sheet.data);
  return { ok: true, redirectTo: `/exam/${id.data}/review` };
}

export async function reportQuestionAction(input: unknown): Promise<ReportResult> {
  const parsed = questionReportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Nội dung báo lỗi không hợp lệ." };
  return reportQuestion(parsed.data);
}
