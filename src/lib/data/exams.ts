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
import { ENGINE_OVERRIDES } from "@/data/subjects";
import { examLabelOf } from "@/lib/exam/chapters";
import { LINALG_SLUG, linalgExamLabels, type LinalgExamOptions } from "@/lib/exam/linalg-options";
import { assembleExam, createRng, GeneratorError, getGeneratorSuite, randomSeed } from "@/lib/generators";
import { assembleLinalgExam } from "@/lib/generators/linalg-exam";
import { buildChapterExamPlan, CHAPTER_EXAM_DUPLICATE_RETRIES, supportsChapterExam } from "@/lib/generators/chapter-exam";
import { gradeAttempt } from "@/lib/grading/grade";
import { toPublicQuestion, toUnifiedQuestion } from "@/lib/questions/mapper";
import { buildReportSnapshot, type ReportSnapshot } from "@/lib/questions/report-snapshot";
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

export interface StartExamOptions {
  /** Chỉ có tác dụng với Đại số tuyến tính. */
  linalgOptions: LinalgExamOptions;
  /** Rỗng = đề thi thử chuẩn; có giá trị = "Đề luyện theo chương" (chỉ các chương đã chọn). */
  chapterKeys: readonly string[];
}

export async function startExam(subjectSlug: string, options: StartExamOptions): Promise<string> {
  const { linalgOptions, chapterKeys } = options;
  const student = await getCurrentStudent();
  const isLinalg = subjectSlug === LINALG_SLUG;
  // Giao diện không hiện lựa chọn này cho tài khoản thiếu quyền; chặn request tự tạo.
  if (isLinalg && linalgOptions.euclid !== "off" && !(await canUseEuclid())) {
    throw new ExamError("Lựa chọn đề không hợp lệ. Hãy tải lại trang.");
  }
  if (chapterKeys.length > 0 && !supportsChapterExam(subjectSlug)) {
    throw new ExamError("Môn này chưa hỗ trợ đề luyện theo chương.");
  }
  if (isPreviewMode()) return startPreviewExam(subjectSlug, options);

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
  // Môn có ma trận generator phủ 100% blueprint (2 môn Toán) luôn sinh mới toàn bộ
  // đề — không bao giờ bù câu mẫu từ ngân hàng dù DB còn ghi "hybrid".
  const engine = ENGINE_OVERRIDES[subject.slug] ?? engineTypeSchema.catch("bank").parse(subject.engine_type);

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
  let examBlueprint = blueprint.data;
  let chapters: string[] = [];
  try {
    const common = { subjectSlug: subject.slug, newId: () => crypto.randomUUID() };
    if (isLinalg && chapterKeys.length === 0) {
      assembled = await assembleLinalgExam({
        ...common,
        blueprint: examBlueprint,
        options: linalgOptions,
        seed: randomSeed(),
      });
    } else {
      let suite = getGeneratorSuite(subject.slug);
      if (chapterKeys.length > 0) {
        // Đề theo chương: blueprint + ma trận riêng, luôn sinh mới toàn bộ bằng generator.
        const plan = buildChapterExamPlan(subject.slug, blueprint.data, chapterKeys);
        examBlueprint = plan.blueprint;
        suite = plan.suite;
        chapters = plan.chapterKeys;
      }
      assembled = assembleExam({
        ...common,
        blueprint: examBlueprint,
        engine: chapters.length > 0 ? "generator" : engine,
        suite,
        bankPool: pool,
        // Seed mới hoàn toàn (crypto.randomBytes) cho mỗi lượt thi.
        rng: createRng(randomSeed()),
        maxDuplicateRetries: chapters.length > 0 ? CHAPTER_EXAM_DUPLICATE_RETRIES : undefined,
      });
    }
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
  const expiresAt = new Date(startedAt.getTime() + examBlueprint.durationMinutes * 60_000);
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
      exam_mode: chapters.length > 0 ? "chapters" : "standard",
      chapter_keys: chapters,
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
      "id, status, sections, question_ids, answers, started_at, expires_at, question_snapshot, exam_mode, chapter_keys, subject:subjects(slug, name)",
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
    examLabel: examLabelOf(subject.slug, attempt.exam_mode, attempt.chapter_keys),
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
    "id, status, sections, question_ids, answers, started_at, expires_at, submitted_at, result, exam_mode, chapter_keys, subject:subjects(slug, name, exam_config)" as const;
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
    examLabel: examLabelOf(subject.slug, attempt.exam_mode, attempt.chapter_keys),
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
    .select(
      "id, status, started_at, expires_at, submitted_at, score, max_score, exam_mode, chapter_keys, subject:subjects!inner(slug, name)",
    )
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
      examLabel: examLabelOf(a.subject.slug, a.exam_mode, a.chapter_keys),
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

  // Chụp câu hỏi TRƯỚC khi ghi: lỗi dựng snapshot không được làm mất báo lỗi.
  let details: ReportDetails | null = null;
  try {
    details = await captureReportDetails(student.userId, input, attemptId, generated?.generator ?? null);
  } catch (error) {
    console.error("[reportQuestion] không dựng được snapshot:", error);
  }

  // INSERT bằng client theo phiên: policy RLS kiểm tra câu hỏi thuộc bài thi của mình.
  const common = { attempt_id: attemptId, reason: input.reason, message: input.message };
  const { data: inserted, error } = await supabase
    .from("question_reports")
    .insert(
      generated
        ? { ...common, generated_question_id: generated.id, generator_id: generated.generator }
        : { ...common, question_id: input.questionId },
    )
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "Bạn đã báo lỗi câu này rồi, giảng viên đang xem xét." };
    }
    console.error("[reportQuestion]", error.message);
    return { ok: false, message: "Không gửi được báo lỗi. Vui lòng thử lại." };
  }

  // Snapshot chứa đáp án đúng, còn seed thì suy ra được đáp án → sinh viên không có quyền
  // ghi/đọc các cột này; ghi bằng service_role.
  if (details) {
    const { error: snapError } = await createSupabaseAdminClient()
      .from("question_reports")
      .update(details)
      .eq("id", inserted.id);
    if (snapError) console.error("[reportQuestion] không lưu được snapshot:", snapError.message);
  }
  return { ok: true };
}

type ReportDetails = Database["public"]["Tables"]["question_reports"]["Update"];

/**
 * Các cột chỉ server ghi của một báo lỗi: ảnh chụp câu hỏi (định dạng trang /admin/reports
 * đọc) và, với câu của bộ sinh ĐSTT, nguồn gốc (templateId, seed…) để dựng lại đúng câu đó.
 * Đọc bằng service_role (cần đáp án đúng). Chỉ đọc
 * lượt thi của chính `userId`. Đáp án sinh viên: bài đã nộp → bản đã lưu (chính thức);
 * đang làm → bản trên màn hình (có thể chưa kịp tự lưu), thiếu thì lấy bản đã lưu.
 */
async function captureReportDetails(
  userId: string,
  input: QuestionReportInput,
  attemptId: string | null,
  generatorId: string | null,
): Promise<ReportDetails | null> {
  if (!attemptId) return null;
  const admin = createSupabaseAdminClient();
  const { data: attempt, error } = await admin
    .from("exam_attempts")
    .select("status, sections, question_ids, answers, question_snapshot, answer_snapshot, subject:subjects(slug, name)")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!attempt || !attempt.question_ids.includes(input.questionId)) return null;

  const subject = subjectOf(attempt.subject);
  const entries = parseQuestionSnapshot(attempt.question_snapshot).filter((e) => e.id === input.questionId);
  let question: UnifiedQuestion | undefined;
  let origin: ReportDetails = {};
  if (entries.length > 0) {
    const answers = parseAnswerSnapshot(attempt.answer_snapshot);
    question = fullFromSnapshot(entries, answers, subject.slug)[0];
    const metadata = answers[input.questionId]?.metadata;
    if (metadata) {
      const { templateId, seed, difficulty, part, isEuclid } = metadata;
      origin = { template_id: templateId, seed, difficulty, part, is_euclid: isEuclid };
    }
  } else {
    const { data: row, error: qError } = await admin
      .from("questions")
      .select("id, type, content, answer_key, solution, topic, difficulty, tags")
      .eq("id", input.questionId)
      .maybeSingle();
    if (qError) throw new Error(qError.message);
    if (row) question = toUnifiedQuestion(row, subject.slug);
  }
  if (!question) return null;

  const stored = answerSheetSchema.safeParse(attempt.answers);
  const saved = stored.success ? stored.data[input.questionId] : undefined;
  const useClient = attempt.status === "in_progress" && input.response != null;
  const sections = examSectionsSchema.safeParse(attempt.sections);

  const snapshot: ReportSnapshot = buildReportSnapshot({
    question,
    subject,
    generatorId,
    sections: sections.success ? sections.data : [],
    response: useClient ? { value: input.response, from: "client" } : { value: saved, from: "saved" },
  });
  return { ...origin, question_snapshot: snapshot as unknown as Json };
}
