/**
 * Dữ liệu môn Triết học Mác – Lênin, đã kiểm tra và gõ kiểu.
 *
 * Nguồn: `data/triet_essays.json` và `data/triet_flashcards.json`. Cả hai được
 * parse bằng zod (strict: trường thừa cũng là lỗi) ngay khi nạp module, kèm các
 * ràng buộc chéo (đếm số thẻ khớp `meta.counts`, tổng trọng số rubric = 100, số
 * chỗ trống `[___n___]` khớp số đáp án…). Dữ liệu sai sẽ làm build thất bại thay
 * vì hỏng âm thầm trên giao diện.
 *
 * Chỉ import file này từ Server Component / server code: hai file JSON nặng
 * ~240 KB, không nên lọt vào bundle client. Truyền xuống client đúng phần dữ
 * liệu cần dùng.
 */
import { z } from "zod";
import essaysJson from "../../data/triet_essays.json";
import flashcardsJson from "../../data/triet_flashcards.json";
import {
  TRIET_ANTI_CHEAT_FLAGS,
  TRIET_CARD_CATEGORIES,
  TRIET_CHAPTERS,
  TRIET_CLOZE_DIFFICULTIES,
  TRIET_EVALUATION_RUBRIC_ID,
  type TrietCard,
  type TrietCardCategory,
  type TrietCardOf,
  type TrietClozeBankItem,
  type TrietConceptCard,
  type TrietDiagramCard,
  type TrietEssayProblem,
  type TrietEssaysFile,
  type TrietFlashcardsFile,
  type TrietGradeRequest,
  type TrietGradeResult,
  type TrietKeyTermCard,
  type TrietSamplePrompt,
} from "@/types/triet";

// ===========================================================================
// Tiện ích
// ===========================================================================

/** Các số thứ tự chỗ trống `[___n___]` xuất hiện trong prompt (không trùng, theo thứ tự gặp). */
export function clozeBlankNumbers(prompt: string): number[] {
  const seen = new Set<number>();
  for (const m of prompt.matchAll(/\[___(\d+)___\]/g)) seen.add(Number(m[1]));
  return [...seen];
}

function duplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const v of values) (seen.has(v) ? dup : seen).add(v);
  return [...dup];
}

/** Chỗ trống phải đánh số liên tục 1..n và n = số đáp án. */
function checkCloze(ctx: z.RefinementCtx, path: PropertyKey[], prompt: string, answers: readonly string[]) {
  const nums = clozeBlankNumbers(prompt);
  const expected = answers.map((_, i) => i + 1);
  if (nums.length !== expected.length || nums.some((n, i) => n !== expected[i])) {
    ctx.addIssue({
      code: "custom",
      path,
      message: `Chỗ trống [${nums.join(", ")}] không khớp ${answers.length} đáp án`,
    });
  }
}

// ===========================================================================
// Schema — data/triet_essays.json
// ===========================================================================

const text = z.string().trim().min(1);
const chapterSchema = z.literal(TRIET_CHAPTERS);

const samplePromptSchema = z.strictObject({
  statement: text,
  question: text,
  evaluation_hint: text,
}) satisfies z.ZodType<TrietSamplePrompt>;

const rubricItemSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9_]+$/),
  name: text,
  weight: z.number().positive().max(100),
  required_points: z.array(text).min(1),
  keywords: z.array(text).min(1),
});

const problemSchema = z
  .strictObject({
    id: z.string().regex(/^vd-\d{2}$/),
    number: z.number().int().positive(),
    chapter: chapterSchema,
    chapter_name: text,
    title: text,
    sample_prompts: z.array(samplePromptSchema).min(1),
    rubric: z.array(rubricItemSchema).min(1),
    model_outline: text,
    sample_essay: text,
  })
  .superRefine((p, ctx) => {
    const total = p.rubric.reduce((n, r) => n + r.weight, 0);
    if (total !== 100) ctx.addIssue({ code: "custom", path: ["rubric"], message: `Tổng weight = ${total}, phải = 100` });
    const dup = duplicates(p.rubric.map((r) => r.id));
    if (dup.length) ctx.addIssue({ code: "custom", path: ["rubric"], message: `Trùng id rubric: ${dup.join(", ")}` });
    if (!p.rubric.some((r) => r.id === TRIET_EVALUATION_RUBRIC_ID)) {
      ctx.addIssue({ code: "custom", path: ["rubric"], message: `Thiếu mục "${TRIET_EVALUATION_RUBRIC_ID}"` });
    }
    if (p.id !== `vd-${String(p.number).padStart(2, "0")}`) {
      ctx.addIssue({ code: "custom", path: ["id"], message: `id "${p.id}" không khớp number ${p.number}` });
    }
  }) satisfies z.ZodType<TrietEssayProblem>;

export const trietEssaysFileSchema = z
  .strictObject({
    meta: z.strictObject({
      course: text,
      lecturer: text,
      exam_format: z.strictObject({
        duration_minutes: z.number().int().positive(),
        mode: text,
        part1_points: z.number().nonnegative(),
        part2_points: z.number().nonnegative(),
        part2_requirements: z.array(text).min(1),
      }),
      total_problems: z.number().int().nonnegative(),
      excluded_problems: z.array(z.number().int().positive()),
    }),
    problems: z.array(problemSchema).min(1),
  })
  .superRefine((file, ctx) => {
    if (file.problems.length !== file.meta.total_problems) {
      ctx.addIssue({
        code: "custom",
        path: ["problems"],
        message: `Có ${file.problems.length} vấn đề, meta.total_problems = ${file.meta.total_problems}`,
      });
    }
    const dup = duplicates(file.problems.map((p) => p.id));
    if (dup.length) ctx.addIssue({ code: "custom", path: ["problems"], message: `Trùng id vấn đề: ${dup.join(", ")}` });
    file.problems.forEach((p, i) => {
      if (file.meta.excluded_problems.includes(p.number)) {
        ctx.addIssue({ code: "custom", path: ["problems", i], message: `Vấn đề ${p.number} nằm trong excluded_problems` });
      }
    });
  }) satisfies z.ZodType<TrietEssaysFile>;

// ===========================================================================
// Schema — data/triet_flashcards.json
// ===========================================================================

const cardBase = {
  id: z.string().regex(/^p[12]-[a-z]{2}-\d{2}$/),
  order: z.number().int().positive(),
  chapter: chapterSchema,
  front: text,
  back: text,
  key_terms: z.array(text).min(1),
};

const clozeSchema = z
  .strictObject({ prompt: text, answers: z.array(text).min(1) })
  .superRefine((c, ctx) => checkCloze(ctx, ["prompt"], c.prompt, c.answers));

const conceptCardSchema = z.strictObject({
  ...cardBase,
  category: z.literal("part1_concept"),
  cloze: clozeSchema,
  exam_tip: text,
}) satisfies z.ZodType<TrietConceptCard>;

const diagramCardSchema = z.strictObject({
  ...cardBase,
  category: z.literal("part1_diagram"),
  exam_tip: text,
  mermaid_code: text,
}) satisfies z.ZodType<TrietDiagramCard>;

const keyTermCardSchema = z.strictObject({
  ...cardBase,
  category: z.literal("part2_key_term"),
}) satisfies z.ZodType<TrietKeyTermCard>;

const cardSchema = z.discriminatedUnion("category", [
  conceptCardSchema,
  diagramCardSchema,
  keyTermCardSchema,
]) satisfies z.ZodType<TrietCard>;

const clozeBankItemSchema = z
  .strictObject({
    id: z.string().regex(/^clz-\d{2}$/),
    source_card_id: text,
    chapter: chapterSchema,
    difficulty: z.enum(TRIET_CLOZE_DIFFICULTIES),
    prompt: text,
    answers: z.array(text).min(1),
    acceptable_variants: z.array(z.array(text)),
  })
  .superRefine((c, ctx) => {
    checkCloze(ctx, ["prompt"], c.prompt, c.answers);
    if (c.acceptable_variants.length !== c.answers.length) {
      ctx.addIssue({
        code: "custom",
        path: ["acceptable_variants"],
        message: `Có ${c.acceptable_variants.length} nhóm biến thể, cần ${c.answers.length} (1 nhóm / đáp án)`,
      });
    }
  }) satisfies z.ZodType<TrietClozeBankItem>;

const countSchema = z.number().int().nonnegative();

export const trietFlashcardsFileSchema = z
  .strictObject({
    meta: z.strictObject({
      course: text,
      lecturer: text,
      part1_notes: z.array(text),
      counts: z.strictObject({
        part1_concept: countSchema,
        part1_diagram: countSchema,
        part2_key_term: countSchema,
        total: countSchema,
        cloze_bank_count: countSchema,
      }),
    }),
    cards: z.array(cardSchema).min(1),
    cloze_bank: z.array(clozeBankItemSchema),
  })
  .superRefine((file, ctx) => {
    const { counts } = file.meta;
    for (const category of TRIET_CARD_CATEGORIES) {
      const n = file.cards.filter((c) => c.category === category).length;
      if (n !== counts[category]) {
        ctx.addIssue({ code: "custom", path: ["cards"], message: `${category}: có ${n} thẻ, meta.counts = ${counts[category]}` });
      }
    }
    if (file.cards.length !== counts.total) {
      ctx.addIssue({ code: "custom", path: ["cards"], message: `Có ${file.cards.length} thẻ, meta.counts.total = ${counts.total}` });
    }
    if (file.cloze_bank.length !== counts.cloze_bank_count) {
      ctx.addIssue({
        code: "custom",
        path: ["cloze_bank"],
        message: `Có ${file.cloze_bank.length} câu, meta.counts.cloze_bank_count = ${counts.cloze_bank_count}`,
      });
    }
    const dupCards = duplicates(file.cards.map((c) => c.id));
    if (dupCards.length) ctx.addIssue({ code: "custom", path: ["cards"], message: `Trùng id thẻ: ${dupCards.join(", ")}` });
    const dupCloze = duplicates(file.cloze_bank.map((c) => c.id));
    if (dupCloze.length) ctx.addIssue({ code: "custom", path: ["cloze_bank"], message: `Trùng id câu: ${dupCloze.join(", ")}` });
    const cardIds = new Set(file.cards.map((c) => c.id));
    file.cloze_bank.forEach((c, i) => {
      if (!cardIds.has(c.source_card_id)) {
        ctx.addIssue({ code: "custom", path: ["cloze_bank", i, "source_card_id"], message: `Không có thẻ "${c.source_card_id}"` });
      }
    });
  }) satisfies z.ZodType<TrietFlashcardsFile>;

// ===========================================================================
// Schema — kết quả chấm (docs/specs/triet_grading_spec.md, mục 1.2)
// ===========================================================================

/**
 * Kiểm tra JSON mô hình chấm trả về. Chỉ kiểm tra cấu trúc; các ràng buộc số
 * học (tổng điểm, làm tròn, trần khi gắn cờ) được server tính lại sau đó.
 */
export const trietGradeResultSchema = z.strictObject({
  total_percent: z.number().min(0).max(100),
  score_scale_8: z.number().min(0).max(8),
  anti_cheat_flag: z.enum(TRIET_ANTI_CHEAT_FLAGS),
  breakdown: z.array(
    z.strictObject({
      rubric_id: z.string(),
      earned_weight: z.number().min(0),
      max_weight: z.number().min(0),
      matched_keywords: z.array(z.string()),
      missing_points: z.array(z.string()),
      comment: z.string(),
    }),
  ),
  overall_feedback: z.string(),
  next_step_tip: z.string(),
}) satisfies z.ZodType<TrietGradeResult>;

// ===========================================================================
// Dữ liệu đã kiểm tra
// ===========================================================================

const essays: TrietEssaysFile = trietEssaysFileSchema.parse(essaysJson);
const flashcards: TrietFlashcardsFile = trietFlashcardsFileSchema.parse(flashcardsJson);

/** Tên môn hiển thị trên giao diện (dùng gạch nối dài như giáo trình). */
export const TRIET_COURSE_NAME = "Triết học Mác – Lênin";

/** Thông tin học phần gộp từ `meta` của 2 file. */
export const TRIET_META = {
  course: essays.meta.course,
  lecturer: essays.meta.lecturer,
  examFormat: essays.meta.exam_format,
  excludedProblems: essays.meta.excluded_problems,
  part1Notes: flashcards.meta.part1_notes,
  counts: flashcards.meta.counts,
} as const;

/** 9 vấn đề Phần 2, theo số thứ tự tăng dần. */
export const TRIET_PROBLEMS: readonly TrietEssayProblem[] = essays.problems.slice().sort((a, b) => a.number - b.number);

/** Toàn bộ 35 thẻ, giữ thứ tự trong file. */
export const TRIET_CARDS: readonly TrietCard[] = flashcards.cards;

/** Thẻ của một nhóm, theo `order`. */
export function getCardsByCategory<C extends TrietCardCategory>(category: C): TrietCardOf<C>[] {
  return TRIET_CARDS.filter((c): c is TrietCardOf<C> => c.category === category).sort((a, b) => a.order - b.order);
}

export const TRIET_CONCEPT_CARDS = getCardsByCategory("part1_concept");
export const TRIET_DIAGRAM_CARDS = getCardsByCategory("part1_diagram");
export const TRIET_KEY_TERM_CARDS = getCardsByCategory("part2_key_term");

/** 45 câu điền từ. */
export const TRIET_CLOZE_BANK: readonly TrietClozeBankItem[] = flashcards.cloze_bank;

/** Mẫu số để tính tiến độ ôn tập của từng tab. */
export const TRIET_TOTALS = {
  concepts: TRIET_CONCEPT_CARDS.length,
  keyTerms: TRIET_KEY_TERM_CARDS.length,
  cloze: TRIET_CLOZE_BANK.length,
  diagrams: TRIET_DIAGRAM_CARDS.length,
  essays: TRIET_PROBLEMS.length,
} as const;
export type TrietTotals = typeof TRIET_TOTALS;

const problemById = new Map(TRIET_PROBLEMS.map((p) => [p.id, p]));
const cardById = new Map(TRIET_CARDS.map((c) => [c.id, c]));

export function getProblemById(id: string): TrietEssayProblem | undefined {
  return problemById.get(id);
}

export function getCardById(id: string): TrietCard | undefined {
  return cardById.get(id);
}

/** Câu điền từ trích từ một thẻ. */
export function getClozeBySourceCard(cardId: string): TrietClozeBankItem[] {
  return TRIET_CLOZE_BANK.filter((c) => c.source_card_id === cardId);
}

/** Payload gửi cho `/api/triet/grade` (đặc tả mục 1.1). */
export function buildGradeRequest(
  problem: TrietEssayProblem,
  prompt: TrietSamplePrompt,
  studentAnswer: string,
): TrietGradeRequest {
  return {
    problem_title: problem.title,
    statement: prompt.statement,
    rubric: problem.rubric.map(({ id, name, weight, required_points, keywords }) => ({
      id,
      name,
      weight,
      required_points,
      keywords,
    })),
    evaluation_hint: prompt.evaluation_hint,
    student_answer: studentAnswer,
  };
}
