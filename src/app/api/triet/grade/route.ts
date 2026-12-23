import { z } from "zod";
import { AiProviderError } from "@/lib/ai";
import { getCurrentStudent } from "@/lib/data/auth";
import { createRateLimiter, type RateLimiter } from "@/lib/rate-limit";
import {
  TrietGradeInputError,
  countWords,
  gradeRubric,
  gradeTrietEssay,
  resolveGradeTarget,
  tooShortResult,
} from "@/lib/triet-grade";
import { TRIET_GRADING, type TrietGradeResult } from "@/types/triet";

/** Model chính tối đa 25s + model dự phòng tối đa 45s (xem `src/lib/ai/providers/gemini.ts`). */
export const maxDuration = 75;

const OVERLOADED_MESSAGE = "Hệ thống chấm bài đang quá tải nhẹ, vui lòng thử lại sau 30 giây";

/** Chỉ nhận 3 trường; rubric/evaluation_hint client gửi kèm (nếu có) bị bỏ qua. */
const bodySchema = z.object({
  problemId: z.string().trim().min(1).max(32),
  statement: z.string().trim().min(1).max(2_000),
  studentAnswer: z.string().max(30_000, "Bài làm quá dài (tối đa 30.000 ký tự)."),
});

// Giữ qua các lần HMR khi chạy `next dev`.
const globalForLimiter = globalThis as typeof globalThis & { __trietGradeLimiter?: RateLimiter };
const limiter = (globalForLimiter.__trietGradeLimiter ??= createRateLimiter({
  dailyLimit: 10,
  cooldownMs: 20_000,
}));

export interface TrietGradeResponse {
  result: TrietGradeResult;
  meta: { words: number; model: string | null; remainingToday: number | null };
}

function errorResponse(status: number, error: string, headers?: HeadersInit) {
  return Response.json({ error }, { status, headers });
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

/**
 * Chấm bài tự luận Phần 2. Body: `{ problemId, statement, studentAnswer }`.
 * Trả `{ result, meta }` (200) hoặc `{ error }` kèm mã lỗi.
 */
export async function POST(request: Request) {
  const student = await getCurrentStudent();

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return errorResponse(400, body.error.issues[0]?.message ?? "Dữ liệu gửi lên không hợp lệ.");
  }
  const { problemId, statement, studentAnswer } = body.data;

  let target;
  try {
    target = resolveGradeTarget(problemId, statement);
  } catch (error) {
    if (error instanceof TrietGradeInputError) return errorResponse(error.status, error.message);
    throw error;
  }

  // Chặn trước khi gọi AI: bài quá ngắn không tốn quota và không tính lượt.
  const words = countWords(studentAnswer);
  if (words < TRIET_GRADING.minWords) {
    return Response.json({
      result: tooShortResult(gradeRubric(target.problem), words),
      meta: { words, model: null, remainingToday: null },
    } satisfies TrietGradeResponse);
  }

  // Chế độ xem trước dùng chung 1 tài khoản giả → giới hạn theo IP.
  const key = student.isPreview ? `ip:${clientIp(request)}` : `user:${student.userId}`;
  const slot = limiter.reserve(key);
  if (!slot.ok) {
    const message =
      slot.reason === "cooldown"
        ? `Bạn vừa nộp chấm, vui lòng đợi ${slot.retryAfterSec} giây rồi thử lại.`
        : `Bạn đã dùng hết 10 lượt chấm hôm nay. Lượt chấm sẽ được làm mới lúc 0 giờ.`;
    return errorResponse(429, message, { "Retry-After": String(slot.retryAfterSec) });
  }

  try {
    const outcome = await gradeTrietEssay(target, studentAnswer, { signal: request.signal });
    return Response.json({
      result: outcome.result,
      meta: { words: outcome.words, model: outcome.model, remainingToday: slot.remaining },
    } satisfies TrietGradeResponse);
  } catch (error) {
    slot.release(); // lỗi phía AI → hoàn lại lượt trong ngày
    if (!(error instanceof AiProviderError)) throw error;

    console.error(`[api/triet/grade] ${error.kind}: ${error.message}`);
    switch (error.kind) {
      case "overloaded":
        return errorResponse(503, OVERLOADED_MESSAGE, { "Retry-After": "30" });
      case "network":
        return errorResponse(504, "Không kết nối được dịch vụ chấm bài, vui lòng thử lại sau ít phút.");
      case "bad_response":
        return errorResponse(502, "Dịch vụ chấm bài trả kết quả không đọc được, vui lòng bấm chấm lại.");
      case "config":
        return errorResponse(500, "Dịch vụ chấm bài chưa được cấu hình đúng. Vui lòng báo quản trị viên.");
    }
  }
}
