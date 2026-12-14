import "server-only";
/**
 * Chế độ xem trước (chưa cấu hình Supabase): dùng ngân hàng câu hỏi mẫu cục bộ
 * và bộ generator của môn. Trạng thái bài làm được lưu trong cookie httpOnly để
 * trang Xem lại hoạt động giống hệt luồng thật (chấm ở server, client không nhận
 * đáp án trước khi nộp).
 *
 *  - Cookie bắt đầu: { startedAt, seed } — seed quyết định toàn bộ đề sinh tự động.
 *  - Snapshot đề (cùng định dạng cột exam_attempts.question_snapshot/answer_snapshot)
 *    được giữ trong bộ nhớ server; nếu server khởi động lại thì sinh lại tất định
 *    từ seed, nên đề và đáp án không bao giờ phải gửi xuống trình duyệt.
 *  - Cookie kết quả: đáp án theo thứ tự câu trong đề + seed, nén deflate.
 */
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { SAMPLE_QUESTIONS } from "@/data/sample-questions";
import { SUBJECT_CATALOG } from "@/data/subjects";
import { assembleExam, createRng, getGeneratorSuite, randomSeed, uuidFromRng } from "@/lib/generators";
import { gradeAttempt } from "@/lib/grading/grade";
import { stripAnswer } from "@/lib/questions/mapper";
import { fullFromSnapshot, publicFromSnapshot, toSnapshot, type ExamSnapshot } from "@/lib/questions/snapshot";
import { answerSheetSchema } from "@/lib/schemas";
import type { AttemptSummary, ExamSection, ExamSession, ReviewData } from "@/lib/types/exam";
import type { AnswerSheet, PublicQuestion, QuestionResponse, UnifiedQuestion } from "@/lib/types/question";

export const PREVIEW_PREFIX = "preview-";

const startCookie = (slug: string) => `preview_start_${slug}`;
const resultCookie = (slug: string) => `preview_result_${slug}`;
const cookieOptions = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 };

export function isPreviewAttemptId(id: string) {
  return id.startsWith(PREVIEW_PREFIX);
}

// ---------------------------------------------------------------------------
// Lắp đề tất định theo seed + bộ nhớ đệm snapshot
// ---------------------------------------------------------------------------

interface PreviewExam {
  sections: ExamSection[];
  snapshot: ExamSnapshot;
  /** Mọi câu (kèm đáp án) theo đúng thứ tự trong đề — CHỈ dùng ở server. */
  questions: UnifiedQuestion[];
  /** Câu hỏi đã bỏ đáp án, theo đúng thứ tự trong đề. */
  publicQuestions: PublicQuestion[];
}

const CACHE_LIMIT = 64;
const globalCache = globalThis as typeof globalThis & { __previewExamCache?: Map<string, PreviewExam> };
const examCache = (globalCache.__previewExamCache ??= new Map<string, PreviewExam>());

function previewSubject(slug: string) {
  const subject = SUBJECT_CATALOG.find((s) => s.slug === slug && s.status === "active");
  if (!subject?.examConfig) notFound();
  return { ...subject, examConfig: subject.examConfig };
}

function buildPreviewExam(slug: string, seed: number): PreviewExam {
  const cacheKey = `${slug}:${seed}`;
  const cached = examCache.get(cacheKey);
  if (cached) return cached;

  const subject = previewSubject(slug);
  const pool = SAMPLE_QUESTIONS.filter((q) => q.subjectSlug === slug);
  // Hai luồng ngẫu nhiên tách biệt: tham số câu hỏi và UUID của câu.
  const rng = createRng(seed);
  const idRng = createRng(seed ^ 0x9e3779b9);
  const { sections, generated } = assembleExam({
    subjectSlug: slug,
    blueprint: subject.examConfig,
    engine: subject.engineType,
    suite: getGeneratorSuite(slug),
    bankPool: pool,
    rng,
    newId: () => uuidFromRng(idRng),
    bankRandom: null,
  });

  const snapshot = toSnapshot(generated);
  const fromSnapshot = fullFromSnapshot(snapshot.questions, snapshot.answers, slug);
  const publicSnapshot = publicFromSnapshot(snapshot.questions, slug);
  const fullById = new Map<string, UnifiedQuestion>([...pool, ...fromSnapshot].map((q) => [q.id, q]));
  const publicById = new Map<string, PublicQuestion>([
    ...pool.map((q) => [q.id, stripAnswer(q)] as const),
    ...publicSnapshot.map((q) => [q.id, q] as const),
  ]);
  const ids = sections.flatMap((s) => s.questionIds);
  const exam: PreviewExam = {
    sections,
    snapshot,
    questions: ids.flatMap((id) => fullById.get(id) ?? []),
    publicQuestions: ids.flatMap((id) => publicById.get(id) ?? []),
  };

  if (examCache.size >= CACHE_LIMIT) {
    const oldest = examCache.keys().next().value;
    if (oldest !== undefined) examCache.delete(oldest);
  }
  examCache.set(cacheKey, exam);
  return exam;
}

// ---------------------------------------------------------------------------
// Cookie
// ---------------------------------------------------------------------------

interface StartState {
  startedAt: string;
  seed: number;
  /** Cookie định dạng cũ (không có seed) — chỉ hợp lệ với môn bốc đề từ ngân hàng. */
  legacy?: boolean;
}

const isSeed = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 0xffffffff;

function encodeStart(state: StartState): string {
  return Buffer.from(JSON.stringify(state)).toString("base64url");
}

function decodeStart(raw: string | undefined): StartState | null {
  if (!raw) return null;
  // Định dạng cũ: chỉ có chuỗi ISO thời điểm bắt đầu (đề cố định) → seed 0.
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw) && !Number.isNaN(Date.parse(raw))) return { startedAt: raw, seed: 0, legacy: true };
  try {
    const data = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (typeof data?.startedAt === "string" && !Number.isNaN(Date.parse(data.startedAt)) && isSeed(data.seed)) {
      return { startedAt: data.startedAt, seed: data.seed };
    }
  } catch {
    // cookie hỏng
  }
  return null;
}

interface ResultState {
  seed: number;
  startedAt: string;
  submittedAt: string;
  answers: AnswerSheet;
}

/** Đáp án lưu theo vị trí câu trong đề (không lặp lại UUID) rồi nén — giữ cookie nhỏ dưới 4 KB. */
function encodeResult(state: ResultState, exam: PreviewExam): string {
  const positional: (QuestionResponse | null)[] = exam.questions.map((q) => state.answers[q.id] ?? null);
  while (positional.length && positional[positional.length - 1] === null) positional.pop();
  const json = JSON.stringify({ v: 2, s: state.seed, t0: state.startedAt, t1: state.submittedAt, a: positional });
  return deflateRawSync(Buffer.from(json, "utf8")).toString("base64url");
}

function decodeResult(raw: string, slug: string): ResultState | null {
  try {
    const data = JSON.parse(inflateRawSync(Buffer.from(raw, "base64url")).toString("utf8"));
    if (data?.v !== 2 || !isSeed(data.s) || !Array.isArray(data.a)) return null;
    if (typeof data.t0 !== "string" || typeof data.t1 !== "string") return null;
    const exam = buildPreviewExam(slug, data.s);
    const sheet: Record<string, unknown> = {};
    exam.questions.forEach((q, i) => {
      if (data.a[i] != null) sheet[q.id] = data.a[i];
    });
    return { seed: data.s, startedAt: data.t0, submittedAt: data.t1, answers: answerSheetSchema.parse(sheet) };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Luồng làm bài
// ---------------------------------------------------------------------------

const slugOf = (attemptId: string) => attemptId.slice(PREVIEW_PREFIX.length);

/**
 * Trạng thái bắt đầu hợp lệ của bài xem trước. Môn có generator KHÔNG bao giờ rơi
 * về seed cố định (đề giống hệt nhau mỗi lần): thiếu cookie / cookie cũ → quay về
 * trang môn học để bắt đầu một đề mới với seed mới.
 */
function requireStart(slug: string, engineType: string, start: StartState | null): StartState {
  if (engineType === "bank") return start ?? { startedAt: new Date().toISOString(), seed: 0 };
  if (!start || start.legacy) redirect(`/subjects/${slug}`);
  return start;
}

export async function startPreviewExam(slug: string): Promise<string> {
  const attemptId = `${PREVIEW_PREFIX}${slug}`;
  const subject = previewSubject(slug);
  // Môn có generator: mỗi lần bắt đầu là một đề mới hoàn toàn (seed mới từ crypto.randomBytes).
  const seed = subject.engineType === "bank" ? 0 : randomSeed();
  buildPreviewExam(slug, seed); // sinh và kiểm tra đề ngay ở server
  const store = await cookies();
  store.set(startCookie(slug), encodeStart({ startedAt: new Date().toISOString(), seed }), cookieOptions);
  store.delete(resultCookie(slug));
  return attemptId;
}

export async function getPreviewSession(attemptId: string): Promise<ExamSession> {
  await connection(); // đọc cookie rồi `new Date()` → chỉ chạy lúc có request thật
  const slug = slugOf(attemptId);
  const subject = previewSubject(slug);
  const store = await cookies();
  const now = new Date();
  const start = requireStart(slug, subject.engineType, decodeStart(store.get(startCookie(slug))?.value));
  const durationMs = subject.examConfig.durationMinutes * 60_000;

  let startedAt = new Date(start.startedAt);
  let expiresAt = new Date(startedAt.getTime() + durationMs);
  if (expiresAt <= now) {
    // Bài xem trước đã hết giờ: cho làm lại từ đầu (cùng đề).
    startedAt = now;
    expiresAt = new Date(now.getTime() + durationMs);
  }
  const exam = buildPreviewExam(slug, start.seed);
  return {
    attemptId,
    subject: { slug, name: subject.name },
    startedAt: startedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    serverNow: now.toISOString(),
    sections: exam.sections,
    questions: exam.publicQuestions,
    answers: {},
    isPreview: true,
  };
}

export async function submitPreviewExam(attemptId: string, answers: AnswerSheet): Promise<void> {
  const slug = slugOf(attemptId);
  const subject = previewSubject(slug);
  const store = await cookies();
  const start = requireStart(slug, subject.engineType, decodeStart(store.get(startCookie(slug))?.value));
  const seed = start.seed;
  const exam = buildPreviewExam(slug, seed);
  const value = encodeResult(
    {
      seed,
      startedAt: start.startedAt,
      submittedAt: new Date().toISOString(),
      answers,
    },
    exam,
  );
  store.set(resultCookie(slug), value, cookieOptions);
}

export async function getPreviewReview(attemptId: string): Promise<ReviewData> {
  const slug = slugOf(attemptId);
  const subject = previewSubject(slug);
  const store = await cookies();
  const raw = store.get(resultCookie(slug))?.value;
  if (!raw) redirect(`/exam/${attemptId}`);
  const parsed = decodeResult(raw, slug);
  if (!parsed) redirect(`/exam/${attemptId}`);

  const exam = buildPreviewExam(slug, parsed.seed);
  return {
    attemptId,
    subject: { slug, name: subject.name },
    scoringNote: subject.examConfig.scoringNote ?? null,
    startedAt: parsed.startedAt,
    submittedAt: parsed.submittedAt,
    sections: exam.sections,
    questions: exam.questions,
    answers: parsed.answers,
    result: gradeAttempt(exam.sections, new Map(exam.questions.map((q) => [q.id, q])), parsed.answers),
    isPreview: true,
  };
}

export async function listPreviewAttempts(slug?: string): Promise<AttemptSummary[]> {
  const store = await cookies();
  const out: AttemptSummary[] = [];
  for (const subject of SUBJECT_CATALOG) {
    if (subject.status !== "active" || (slug && subject.slug !== slug)) continue;
    const raw = store.get(resultCookie(subject.slug))?.value;
    if (!raw) continue;
    const parsed = decodeResult(raw, subject.slug);
    if (!parsed) continue; // cookie hỏng: bỏ qua
    const exam = buildPreviewExam(subject.slug, parsed.seed);
    const result = gradeAttempt(exam.sections, new Map(exam.questions.map((q) => [q.id, q])), parsed.answers);
    out.push({
      id: `${PREVIEW_PREFIX}${subject.slug}`,
      subjectSlug: subject.slug,
      subjectName: subject.name,
      status: "submitted",
      startedAt: parsed.startedAt,
      expiresAt: parsed.submittedAt,
      submittedAt: parsed.submittedAt,
      score: result.score,
      maxScore: result.maxScore,
      isLive: false,
      remainingMs: 0,
    });
  }
  return out;
}
