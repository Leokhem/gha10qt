import "server-only";
/**
 * Data Access Layer cho bài thi. Mọi hàm tự xác thực người dùng; client không
 * bao giờ nhận `answer_key` / `solution` trước khi bài được nộp.
 *
 *  - Đọc bài thi / câu hỏi khi đang làm  → client theo phiên (RLS + column grant)
 *  - Lưu đáp án                          → client theo phiên (RLS chỉ cho UPDATE answers)
 *  - Bốc / sinh đề, chấm điểm, lời giải  → service_role, sau khi kiểm tra quyền sở hữu
 *
 * Môn có engine_type = 'generator' | 'hybrid': đề được sinh mới ở server lúc bắt
 * đầu và chụp lại vào exam_attempts.question_snapshot (public) + answer_snapshot
 * (đáp án — authenticated không có quyền SELECT cột này).
 */
import { notFound, redirect } from "next/navigation";
import { LINALG_SLUG, linalgExamLabels, type LinalgExamOptions } from "@/lib/exam/linalg-options";
import { assembleExam, createRng, GeneratorError, getGeneratorSuite, randomSeed } from "@/lib/generators";
import { assembleLinalgExam } from "@/lib/generators/linalg-exam";
import { gradeAttempt } from "@/lib/grading/grade";
import { toPublicQuestion, toUnifiedQuestion } from "@/lib/questions/mapper";
import {
  fullFromSnapshot,
  parseAnswerSnapshot,
  parseQuestionSnapshot,
  publicFromSnapshot,
  toSnapshot,
  type QuestionSnapshotEntry,
} from "@/lib/questions/snapshot";
import {
  answerSheetSchema,
  attemptResultSchema,
  engineTypeSchema,
  examBlueprintSchema,
  examSectionsSchema,
  type QuestionReportInput,
} from "@/lib/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database, Json } from "@/lib/supabase/database.types";
import { isPreviewMode } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AttemptSummary, ExamSection, ExamSession, ReviewData } from "@/lib/types/exam";
import type { AnswerSheet, UnifiedQuestion } from "@/lib/types/question";
import { canUseEuclid, getCurrentStudent } from "./auth";
import {
  getPreviewReview,
  getPreviewSession,
  isPreviewAttemptId,
  listPreviewAttempts,
  startPreviewExam,
  submitPreviewExam,
} from "./preview";

/** Thời gian ân hạn sau khi hết giờ (khớp với policy RLS: 30 giây). */
const GRACE_MS = 30_000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Lỗi hiển thị được cho người dùng. */
export class ExamError extends Error {}

function assertAttemptId(attemptId: string) {
  if (!UUID_RE.test(attemptId)) notFound();
}

function orderBySections<T extends { id: string }>(sections: ExamSection[], items: T[]): T[] {
  const byId = new Map(items.map((q) => [q.id, q]));
  return sections.flatMap((s) => s.questionIds).flatMap((id) => byId.get(id) ?? []);
}

const subjectOf = (s: { slug: string; name: string } | null) =>
  s ? { slug: s.slug, name: s.name } : { slug: "", name: "Môn học" };

/** Các câu của bài thi KHÔNG nằm trong snapshot → lấy từ ngân hàng questions. */
function bankIdsOf(questionIds: string[], snapshot: QuestionSnapshotEntry[]): string[] {
  const generated = new Set(snapshot.map((e) => e.id));
  return questionIds.filter((id) => !generated.has(id));
}

// ---------------------------------------------------------------------------
// Bắt đầu làm bài
// ---------------------------------------------------------------------------

export async function startExam(subjectSlug: string, linalgOptions: LinalgExamOptions): Promise<string> {
  const student = await getCurrentStudent();
  const isLinalg = subjectSlug === LINALG_SLUG;
  // Giao diện không hiện lựa chọn này cho tài khoản thiếu quyền; chặn request tự tạo.
  if (isLinalg && linalgOptions.euclid !== "off" && !(await canUseEuclid())) {
    throw new ExamError("Lựa chọn đề không hợp lệ. Hãy tải lại trang.");
  }
  if (isPreviewMode()) return startPreviewExam(subjectSlug, linalgOptions);

  const supabase = await createSupabaseServerClient();
  const { data: subject } = await supabase
    .from("subjects")
    .select("id, slug, status, engine_type, exam_config")
    .eq("slug", subjectSlug)
    .maybeSingle();
  if (!subject) throw new ExamError("Không tìm thấy môn học.");
  if (subject.status !== "active") throw new ExamError("Môn học này chưa mở.");
  const blueprint = examBlueprintSchema.safeParse(subject.exam_config);
  if (!blueprint.success) throw new ExamError("Cấu trúc đề của môn học chưa hợp lệ.");
  const engine = engineTypeSchema.catch("bank").parse(subject.engine_type);

  // Đang có bài làm dở còn hạn → tiếp tục bài đó thay vì tạo bài mới.
  const { data: ongoing } = await supabase
    .from("exam_attempts")
    .select("id")
    .eq("subject_id", subject.id)
    .eq("status", "in_progress")
    .gt("expires_at", new Date().toISOString())
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (ongoing) return ongoing.id;

  const admin = createSupabaseAdminClient();
  let pool: { id: string; type: "mcq" | "true_false" | "short_answer" }[] = [];
  if (engine !== "generator" && !isLinalg) {
    const { data, error: poolError } = await admin
      .from("questions")
      .select("id, type")
      .eq("subject_id", subject.id)
      .eq("is_published", true);
    if (poolError) throw new Error(poolError.message);
    pool = data;
  }

  let assembled;
  try {
    const common = { subjectSlug: subject.slug, blueprint: blueprint.data, newId: () => crypto.randomUUID() };
    assembled = isLinalg
      ? await assembleLinalgExam({ ...common, options: linalgOptions, seed: randomSeed() })
      : assembleExam({
          ...common,
          engine,
          suite: getGeneratorSuite(subject.slug),
          bankPool: pool,
          rng: createRng(randomSeed()),
        });
  } catch (error) {
    if (error instanceof GeneratorError) {
      console.error(`[startExam] ${subject.slug}:`, error.message);
      throw new ExamError("Không sinh được đề thi lúc này. Vui lòng thử lại.");
    }
    throw error;
  }
  const { sections, generated } = assembled;
  const questionIds = sections.flatMap((s) => s.questionIds);
  if (questionIds.length === 0) throw new ExamError("Môn học chưa có câu hỏi nào.");
  // Đáp án của câu sinh tự động chỉ nằm trong answer_snapshot (không cấp SELECT cho client).
  const snapshot = generated.length > 0 ? toSnapshot(generated) : null;

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + blueprint.data.durationMinutes * 60_000);
  const { data: created, error } = await admin
    .from("exam_attempts")
    .insert({
      user_id: student.userId,
      subject_id: subject.id,
      sections: sections as unknown as Json,
      question_ids: questionIds,
      question_snapshot: snapshot ? (snapshot.questions as unknown as Json) : null,
      answer_snapshot: snapshot ? (snapshot.answers as unknown as Json) : null,
      started_at: startedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return created.id;
}

// ---------------------------------------------------------------------------
// Phòng thi
// ---------------------------------------------------------------------------

export async function getExamSession(attemptId: string): Promise<ExamSession> {
  const student = await getCurrentStudent();
  if (isPreviewMode()) {
    if (!isPreviewAttemptId(attemptId)) notFound();
    return getPreviewSession(attemptId);
  }
  assertAttemptId(attemptId);

  const supabase = await createSupabaseServerClient();
  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select(
      "id, status, sections, question_ids, answers, started_at, expires_at, question_snapshot, subject:subjects(slug, name)",
    )
    .eq("id", attemptId)
    .maybeSingle();
  if (!attempt) notFound();

  if (attempt.status === "submitted") redirect(`/exam/${attemptId}/review`);
  if (Date.now() > new Date(attempt.expires_at).getTime() + GRACE_MS) {
    await finalizeAttempt(attemptId, student.userId);
    redirect(`/exam/${attemptId}/review`);
  }

  const sections = examSectionsSchema.parse(attempt.sections);
  const subject = subjectOf(attempt.subject);
  // Câu sinh tự động: phần public nằm sẵn trong question_snapshot (answer_snapshot
  // không đọc được bằng client theo phiên).
  const snapshot = parseQuestionSnapshot(attempt.question_snapshot);
  const bankIds = bankIdsOf(attempt.question_ids, snapshot);
  let rows: Parameters<typeof toPublicQuestion>[0][] = [];
  if (bankIds.length > 0) {
    // Column grant chỉ cho phép đọc các cột public; RLS chỉ trả câu trong bài của mình.
    const { data, error } = await supabase
      .from("questions")
      .select("id, type, content, topic, difficulty, tags")
      .in("id", bankIds);
    if (error) throw new Error(error.message);
    rows = data;
  }
  const questions = [...rows.map((r) => toPublicQuestion(r, subject.slug)), ...publicFromSnapshot(snapshot, subject.slug)];

  const answers = answerSheetSchema.safeParse(attempt.answers);
  return {
    attemptId,
    subject,
    labels: linalgExamLabels(questions),
    startedAt: attempt.started_at,
    expiresAt: attempt.expires_at,
    serverNow: new Date().toISOString(),
    sections,
    questions: orderBySections(sections, questions),
    answers: answers.success ? answers.data : {},
    isPreview: false,
  };
}

export type SaveResult = { ok: true; savedAt: string } | { ok: false; reason: "closed" | "error" };

export async function saveAnswers(attemptId: string, answers: AnswerSheet): Promise<SaveResult> {
  if (isPreviewMode()) return { ok: true, savedAt: new Date().toISOString() };
  if (!UUID_RE.test(attemptId)) return { ok: false, reason: "error" };

  // RLS: chỉ chủ bài, bài còn in_progress, chưa quá hạn + ân hạn, và chỉ cột answers.
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("exam_attempts")
    .update({ answers: answers as unknown as Json })
    .eq("id", attemptId)
    .select("id");
  if (error) return { ok: false, reason: "error" };
  if (data.length === 0) return { ok: false, reason: "closed" };
  return { ok: true, savedAt: new Date().toISOString() };
}

// ---------------------------------------------------------------------------
// Nộp bài & chấm điểm
// ---------------------------------------------------------------------------

/**
 * Toàn bộ câu hỏi (kèm đáp án) của một bài thi: câu ngân hàng đọc từ `questions`,
 * câu sinh tự động ghép từ question_snapshot + answer_snapshot. Chỉ dùng service_role.
 */
async function loadFullQuestions(
  questionIds: string[],
  subjectSlug: string,
  rawSnapshot: { question_snapshot: unknown; answer_snapshot: unknown },
): Promise<UnifiedQuestion[]> {
  const snapshot = parseQuestionSnapshot(rawSnapshot.question_snapshot);
  const generated = fullFromSnapshot(snapshot, parseAnswerSnapshot(rawSnapshot.answer_snapshot), subjectSlug);
  const bankIds = bankIdsOf(questionIds, snapshot);
  if (bankIds.length === 0) return generated;

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("questions")
    .select("id, type, content, answer_key, solution, topic, difficulty, tags")
    .in("id", bankIds);
  if (error) throw new Error(error.message);
  return [...data.map((row) => toUnifiedQuestion(row, subjectSlug)), ...generated];
}

/** Chấm và khóa bài. `finalAnswers` bị bỏ qua nếu nộp sau thời gian ân hạn. */
async function finalizeAttempt(attemptId: string, userId: string, finalAnswers?: AnswerSheet): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { data: attempt, error } = await admin
    .from("exam_attempts")
    .select(
      "id, user_id, status, sections, question_ids, answers, expires_at, question_snapshot, answer_snapshot, subject:subjects(slug)",
    )
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!attempt) notFound();
  if (attempt.status === "submitted") return;

  const inTime = Date.now() <= new Date(attempt.expires_at).getTime() + GRACE_MS;
  const stored = answerSheetSchema.safeParse(attempt.answers);
  const answers = finalAnswers && inTime ? finalAnswers : stored.success ? stored.data : {};

  const sections = examSectionsSchema.parse(attempt.sections);
  const questions = await loadFullQuestions(attempt.question_ids, attempt.subject?.slug ?? "", attempt);
  const result = gradeAttempt(sections, new Map(questions.map((q) => [q.id, q])), answers);

  // Điều kiện status = in_progress chống nộp hai lần đồng thời.
  const { error: updateError } = await admin
    .from("exam_attempts")
    .update({
      status: "submitted",
      submitted_at: new Date().toISOString(),
      answers: answers as unknown as Json,
      score: result.score,
      max_score: result.maxScore,
      result: result as unknown as Json,
    })
    .eq("id", attemptId)
    .eq("status", "in_progress");
  if (updateError) throw new Error(updateError.message);
}

export async function submitExam(attemptId: string, answers: AnswerSheet): Promise<void> {
  const student = await getCurrentStudent();
  if (isPreviewMode()) {
    if (!isPreviewAttemptId(attemptId)) notFound();
    return submitPreviewExam(attemptId, answers);
  }
  assertAttemptId(attemptId);
  await finalizeAttempt(attemptId, student.userId, answers);
}

// ---------------------------------------------------------------------------
// Xem lại lời giải
// ---------------------------------------------------------------------------

export async function getAttemptReview(attemptId: string): Promise<ReviewData> {
  const student = await getCurrentStudent();
  if (isPreviewMode()) {
    if (!isPreviewAttemptId(attemptId)) notFound();
    return getPreviewReview(attemptId);
  }
  assertAttemptId(attemptId);

  const supabase = await createSupabaseServerClient();
  const select =
    "id, status, sections, question_ids, answers, started_at, expires_at, submitted_at, result, subject:subjects(slug, name, exam_config)" as const;
  let { data: attempt } = await supabase.from("exam_attempts").select(select).eq("id", attemptId).maybeSingle();
  if (!attempt) notFound();

  if (attempt.status !== "submitted") {
    if (Date.now() <= new Date(attempt.expires_at).getTime() + GRACE_MS) redirect(`/exam/${attemptId}`);
    await finalizeAttempt(attemptId, student.userId);
    ({ data: attempt } = await supabase.from("exam_attempts").select(select).eq("id", attemptId).maybeSingle());
    if (!attempt) notFound();
  }

  // Bài đã nộp và thuộc về người dùng (RLS ở truy vấn trên) → được xem đáp án.
  // answer_snapshot không đọc được bằng client theo phiên → đọc bằng service_role.
  const subject = subjectOf(attempt.subject);
  const blueprint = examBlueprintSchema.safeParse(attempt.subject?.exam_config);
  const sections = examSectionsSchema.parse(attempt.sections);
  const admin = createSupabaseAdminClient();
  const { data: snapshotRow, error: snapshotError } = await admin
    .from("exam_attempts")
    .select("question_snapshot, answer_snapshot")
    .eq("id", attemptId)
    .eq("user_id", student.userId)
    .eq("status", "submitted")
    .maybeSingle();
  if (snapshotError) throw new Error(snapshotError.message);
  if (!snapshotRow) notFound();
  const questions = await loadFullQuestions(attempt.question_ids, subject.slug, snapshotRow);
  const answers = answerSheetSchema.safeParse(attempt.answers);
  const stored = attemptResultSchema.safeParse(attempt.result);
  const sheet = answers.success ? answers.data : {};

  return {
    attemptId,
    subject,
    scoringNote: blueprint.success ? (blueprint.data.scoringNote ?? null) : null,
    labels: linalgExamLabels(questions),
    startedAt: attempt.started_at,
    submittedAt: attempt.submitted_at ?? attempt.expires_at,
    sections,
    questions: orderBySections(sections, questions),
    answers: sheet,
    result: stored.success
      ? stored.data
      : gradeAttempt(sections, new Map(questions.map((q) => [q.id, q])), sheet),
    isPreview: false,
  };
}

// ---------------------------------------------------------------------------
// Lịch sử làm bài
// ---------------------------------------------------------------------------

export async function listMyAttempts(options: { subjectSlug?: string; limit?: number } = {}): Promise<AttemptSummary[]> {
  await getCurrentStudent();
  if (isPreviewMode()) return listPreviewAttempts(options.subjectSlug);

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("exam_attempts")
    .select("id, status, started_at, expires_at, submitted_at, score, max_score, subject:subjects!inner(slug, name)")
    .order("started_at", { ascending: false })
    .limit(options.limit ?? 20);
  if (options.subjectSlug) query = query.eq("subject.slug", options.subjectSlug);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const now = Date.now();
  return data.map((a) => {
    const remainingMs = Math.max(0, new Date(a.expires_at).getTime() - now);
    return {
      id: a.id,
    subjectSlug: a.subject.slug,
    subjectName: a.subject.name,
    status: a.status,
    startedAt: a.started_at,
    expiresAt: a.expires_at,
    submittedAt: a.submitted_at,
    score: a.score === null ? null : Number(a.score),
    maxScore: a.max_score === null ? null : Number(a.max_score),
    isLive: a.status === "in_progress" && remainingMs > 0,
    remainingMs,
    };
  });
}

// ---------------------------------------------------------------------------
// Báo lỗi câu hỏi
// ---------------------------------------------------------------------------

export type ReportResult = { ok: true; preview?: boolean } | { ok: false; message: string };

/**
 * Các cột bổ sung cho câu của bộ sinh ĐSTT: nguồn gốc (templateId, seed…) và nguyên văn
 * câu hỏi kèm đáp án. null nếu câu không có metadata (môn khác, đề cũ).
 * Người gọi phải kiểm tra trước rằng bài thi thuộc về `userId`.
 */
async function generatedReportColumns(attemptId: string, userId: string, entry: QuestionSnapshotEntry) {
  const { data, error } = await createSupabaseAdminClient()
    .from("exam_attempts")
    .select("answer_snapshot")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const answer = parseAnswerSnapshot(data?.answer_snapshot)[entry.id];
  if (!answer?.metadata) return null;
  const { templateId, seed, difficulty, part, isEuclid } = answer.metadata;
  return {
    template_id: templateId,
    seed,
    difficulty,
    part,
    is_euclid: isEuclid,
    question_snapshot: {
      id: entry.id,
      type: entry.type,
      topic: entry.topic,
      content: entry.content,
      answer_key: answer.answer_key,
      solution: answer.solution,
    },
  };
}

export async function reportQuestion(input: QuestionReportInput): Promise<ReportResult> {
  const student = await getCurrentStudent();
  if (isPreviewMode()) return { ok: true, preview: true };

  const supabase = await createSupabaseServerClient();
  const attemptId = input.attemptId && UUID_RE.test(input.attemptId) ? input.attemptId : null;

  // Câu do generator sinh không có trong bảng questions: tra snapshot của lượt thi
  // (RLS chỉ trả bài của chính mình) để báo lỗi theo generated_question_id.
  let generated: QuestionSnapshotEntry | null = null;
  if (attemptId) {
    const { data: attempt } = await supabase
      .from("exam_attempts")
      .select("question_snapshot")
      .eq("id", attemptId)
      .maybeSingle();
    try {
      generated = parseQuestionSnapshot(attempt?.question_snapshot).find((e) => e.id === input.questionId) ?? null;
    } catch {
      generated = null;
    }
  }

  const common = { attempt_id: attemptId, reason: input.reason, message: input.message };
  const target: Database["public"]["Tables"]["question_reports"]["Insert"] = generated
    ? { ...common, generated_question_id: generated.id, generator_id: generated.generator }
    : { ...common, question_id: input.questionId };
  const details = generated && attemptId ? await generatedReportColumns(attemptId, student.userId, generated) : null;
  // `details` chứa seed + đáp án nên client theo phiên không có quyền ghi các cột đó → service_role
  // (RLS ở truy vấn snapshot phía trên đã xác nhận câu hỏi thuộc bài thi của chính người dùng).
  const { error } = details
    ? await createSupabaseAdminClient()
        .from("question_reports")
        .insert({ ...target, ...details, user_id: student.userId })
    : await supabase.from("question_reports").insert(target);
  if (!error) return { ok: true };
  if (error.code === "23505") {
    return { ok: false, message: "Bạn đã báo lỗi câu này rồi, giảng viên đang xem xét." };
  }
  console.error("[reportQuestion]", error.message);
  return { ok: false, message: "Không gửi được báo lỗi. Vui lòng thử lại." };
}
