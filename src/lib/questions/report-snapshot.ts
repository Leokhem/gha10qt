/**
 * Ảnh chụp câu hỏi đính kèm mỗi báo lỗi (cột question_reports.question_snapshot).
 *
 * Câu do generator sinh không nằm trong bảng `questions` (question_id = NULL), nên
 * nếu không chụp lại thì admin không thể biết sinh viên đã thấy đề gì. Snapshot
 * chứa: môn, chương, mã dạng generator, đề bài, các phương án, đáp án đúng của hệ
 * thống và đáp án sinh viên chọn — đủ để xử lý báo lỗi mà không cần tra thêm.
 *
 * Các trường `text` là chuỗi có thể chứa LaTeX trong `$...$`, render bằng MathText.
 * Code thuần, không I/O. CHỨA ĐÁP ÁN: chỉ ghi/đọc bằng service_role.
 */
import { examChaptersOf } from "../exam/chapters";
import { texForKey, texForResponse } from "../exam/format";
import { DSTT_ITEM_CHAPTERS } from "../generators/chapter-exam";
import { getGeneratorSuite } from "../generators";
import type { QuestionGenerator } from "../generators/types";
import type { ExamSection } from "../types/exam";
import {
  OPTION_KEYS,
  STATEMENT_KEYS,
  type QuestionResponse,
  type QuestionType,
  type UnifiedQuestion,
} from "../types/question";

export const REPORT_SNAPSHOT_VERSION = 1;

export interface ReportAnswer {
  /** Dạng đọc được (LaTeX trong `$...$`). */
  text: string;
  /** Dữ liệu gốc: answerKey của hệ thống hoặc QuestionResponse của sinh viên. */
  raw: unknown;
}

export interface ReportSnapshot {
  v: typeof REPORT_SNAPSHOT_VERSION;
  capturedAt: string;
  subject: { slug: string; name: string };
  /** Chương suy ra từ mã dạng generator (null với câu ngân hàng không rõ chương). */
  chapter: { keys: string[]; label: string } | null;
  /** Vị trí trong đề: "Phần I · Câu 3". */
  position: { sectionKey: string; sectionTitle: string; number: number } | null;
  source: "generator" | "bank";
  questionId: string;
  generatorId: string | null;
  generatorCode: string | null;
  generatorTitle: string | null;
  topic: string | null;
  difficulty: number | null;
  type: QuestionType;
  subtype: string | null;
  stem: string;
  /** A–D (trắc nghiệm) hoặc a–d (Đúng/Sai); rỗng với câu trả lời ngắn. */
  options: { key: string; text: string }[];
  correctAnswer: ReportAnswer;
  /** null: sinh viên chưa trả lời câu này. */
  studentAnswer: (ReportAnswer & { from: "saved" | "client" }) | null;
}

// ---------------------------------------------------------------------------
// Chương / mã dạng của generator
// ---------------------------------------------------------------------------

function findGenerator(subjectSlug: string, generatorId: string): QuestionGenerator | null {
  const suite = getGeneratorSuite(subjectSlug);
  if (!suite) return null;
  for (const items of Object.values(suite.plans)) {
    const hit = items?.find((item) => item.generator.id === generatorId);
    if (hit) return hit.generator;
  }
  return null;
}

/** Khóa chương của một dạng: Giải tích theo tiền tố mã ("3.2" → "3"), ĐSTT theo ma trận đề. */
export function chapterKeysOf(subjectSlug: string, generatorCode: string): string[] {
  if (subjectSlug === "giai-tich") return [generatorCode.split(".")[0]];
  if (subjectSlug === "dai-so-tuyen-tinh") return [...(DSTT_ITEM_CHAPTERS[generatorCode] ?? [])];
  return [];
}

function chapterOf(subjectSlug: string, keys: string[]): ReportSnapshot["chapter"] {
  if (keys.length === 0) return null;
  const chapters = examChaptersOf(subjectSlug) ?? [];
  const label = keys
    .map((k) => {
      const c = chapters.find((ch) => ch.key === k);
      return c ? `${c.label} – ${c.title}` : `Chương ${k}`;
    })
    .join("; ");
  return { keys, label };
}

// ---------------------------------------------------------------------------
// Đáp án → chuỗi đọc được
// ---------------------------------------------------------------------------

const tf = (v: boolean | undefined) => (v === undefined ? "—" : v ? "Đúng" : "Sai");

function correctText(q: UnifiedQuestion): string {
  switch (q.type) {
    case "mcq":
      return q.answerKey.correct;
    case "true_false":
      return STATEMENT_KEYS.map((k) => `${k}) ${tf(q.answerKey.correct[k])}`).join(" · ");
    case "short_answer": {
      const tex = texForKey(q.spec, q.answerKey);
      return tex ? `$${tex}$` : "";
    }
  }
}

/** Chuỗi bài làm; null nếu sinh viên chưa trả lời / bài làm không khớp loại câu. */
function responseText(q: UnifiedQuestion, r: QuestionResponse | undefined | null): string | null {
  if (!r || r.type !== q.type) return null;
  switch (q.type) {
    case "mcq":
      return r.type === "mcq" && r.choice ? r.choice : null;
    case "true_false": {
      if (r.type !== "true_false" || Object.keys(r.values).length === 0) return null;
      return STATEMENT_KEYS.map((k) => `${k}) ${tf(r.values[k])}`).join(" · ");
    }
    case "short_answer": {
      if (r.type !== "short_answer") return null;
      const tex = texForResponse(q.spec, r);
      return tex ? `$${tex}$` : null;
    }
  }
}

// ---------------------------------------------------------------------------
// Dựng snapshot
// ---------------------------------------------------------------------------

export interface BuildReportSnapshotInput {
  question: UnifiedQuestion;
  subject: { slug: string; name: string };
  /** Mã generator (null với câu ngân hàng). */
  generatorId: string | null;
  sections?: ExamSection[];
  response?: { value: QuestionResponse | null | undefined; from: "saved" | "client" };
  now?: Date;
}

export function buildReportSnapshot(input: BuildReportSnapshotInput): ReportSnapshot {
  const { question: q, subject, generatorId } = input;
  const generator = generatorId ? findGenerator(subject.slug, generatorId) : null;

  let position: ReportSnapshot["position"] = null;
  for (const s of input.sections ?? []) {
    const i = s.questionIds.indexOf(q.id);
    if (i >= 0) {
      position = { sectionKey: s.key, sectionTitle: s.title, number: i + 1 };
      break;
    }
  }

  const options =
    q.type === "mcq"
      ? OPTION_KEYS.map((key) => ({ key, text: q.options[key] }))
      : q.type === "true_false"
        ? STATEMENT_KEYS.map((key) => ({ key, text: q.statements[key] }))
        : [];

  const studentText = responseText(q, input.response?.value);

  return {
    v: REPORT_SNAPSHOT_VERSION,
    capturedAt: (input.now ?? new Date()).toISOString(),
    subject,
    chapter: generator ? chapterOf(subject.slug, chapterKeysOf(subject.slug, generator.code)) : null,
    position,
    source: generatorId ? "generator" : "bank",
    questionId: q.id,
    generatorId,
    generatorCode: generator?.code ?? null,
    generatorTitle: generator?.title ?? null,
    topic: q.topic ?? null,
    difficulty: q.difficulty ?? null,
    type: q.type,
    subtype: q.type === "short_answer" ? q.spec.subtype : null,
    stem: q.stem,
    options,
    correctAnswer: { text: correctText(q), raw: q.answerKey },
    studentAnswer:
      studentText !== null && input.response
        ? { text: studentText, raw: input.response.value, from: input.response.from }
        : null,
  };
}
