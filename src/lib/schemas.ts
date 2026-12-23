/**
 * Schema zod để kiểm tra dữ liệu ở biên: JSON từ database (content, answer_key,
 * exam_config, sections, result) và payload client gửi lên Server Action / API.
 */
import { z } from "zod";
import { difficultySchema } from "./exam/linalg-options";
import {
  ENGINE_TYPES,
  SUBJECT_LANGUAGES,
  type AttemptResult,
  type ExamBlueprint,
  type ExamSection,
  type SectionScoring,
  type SubjectFeatures,
} from "./types/exam";
import {
  COMPARISON_OPS,
  OPTION_KEYS,
  QUESTION_TYPES,
  STATEMENT_KEYS,
  type AnswerSheet,
  type QuestionResponse,
  type ShortAnswerKey,
  type ShortAnswerSpec,
} from "./types/question";

const optionKey = z.enum(OPTION_KEYS);
const statementKey = z.enum(STATEMENT_KEYS);
const comparisonOp = z.enum(COMPARISON_OPS);
const questionType = z.enum(QUESTION_TYPES);
const finite = z.number().finite();
const size = z.number().int().min(1).max(8);

const tolerance = z
  .object({ abs: z.number().nonnegative().optional(), rel: z.number().nonnegative().optional() })
  .optional();

const hint = z.string().max(300).optional();

// ---------------------------------------------------------------------------
// Nội dung câu hỏi (cột questions.content) — public
// ---------------------------------------------------------------------------

export const shortAnswerSpecSchema: z.ZodType<ShortAnswerSpec> = z.discriminatedUnion("subtype", [
  z.object({ subtype: z.literal("scalar"), unit: z.string().max(30).optional(), hint }),
  z.object({ subtype: z.literal("matrix"), rows: size, cols: size, diagonal: z.boolean().optional(), hint }),
  z.object({
    subtype: z.literal("vector"),
    dimension: size,
    orientation: z.enum(["row", "column"]).optional(),
    labels: z.array(z.string().max(12)).optional(),
    hint,
  }),
  z.object({
    subtype: z.literal("condition"),
    variable: z.string().min(1).max(12),
    maxClauses: z.number().int().min(1).max(4),
    hint,
  }),
  z.object({
    subtype: z.literal("parametric"),
    variables: z.array(z.string().min(1).max(12)).min(1).max(6),
    parameters: z.array(z.string().min(1).max(12)).min(1).max(3),
    hint,
  }),
]);

const stem = z.string().min(1);

export const mcqContentSchema = z.object({
  stem,
  options: z.record(optionKey, z.string()),
});

export const trueFalseContentSchema = z.object({
  stem,
  statements: z.record(statementKey, z.string()),
});

export const shortAnswerContentSchema = z.object({
  stem,
  spec: shortAnswerSpecSchema,
});

// ---------------------------------------------------------------------------
// Đáp án (cột questions.answer_key) — server-only
// ---------------------------------------------------------------------------

export const mcqKeySchema = z.object({ correct: optionKey });

export const trueFalseKeySchema = z.object({ correct: z.record(statementKey, z.boolean()) });

export const shortAnswerKeySchema: z.ZodType<ShortAnswerKey> = z.discriminatedUnion("subtype", [
  z.object({ subtype: z.literal("scalar"), value: finite, tolerance }),
  z.object({
    subtype: z.literal("matrix"),
    value: z.array(z.array(finite)).min(1),
    tolerance,
    unorderedDiagonal: z.boolean().optional(),
  }),
  z.object({
    subtype: z.literal("vector"),
    value: z.array(finite).min(1),
    tolerance,
    acceptScalarMultiple: z.boolean().optional(),
  }),
  z.object({
    subtype: z.literal("condition"),
    clauses: z.array(z.object({ op: comparisonOp, value: finite })).min(1),
    combinator: z.enum(["and", "or"]),
    tolerance,
  }),
  z.object({
    subtype: z.literal("parametric"),
    point: z.array(finite).min(1),
    directions: z.array(z.array(finite)),
    mode: z.enum(["affine", "exact"]).optional(),
    tolerance,
  }),
]);

// ---------------------------------------------------------------------------
// Bài làm (payload từ client) — giới hạn kích thước để chống payload rác
// ---------------------------------------------------------------------------

const cell = z.string().max(32);

export const questionResponseSchema: z.ZodType<QuestionResponse> = z.union([
  z.object({ type: z.literal("mcq"), choice: optionKey.nullable() }),
  z.object({ type: z.literal("true_false"), values: z.partialRecord(statementKey, z.boolean()) }),
  z.discriminatedUnion("subtype", [
    z.object({ type: z.literal("short_answer"), subtype: z.literal("scalar"), value: cell }),
    z.object({
      type: z.literal("short_answer"),
      subtype: z.literal("matrix"),
      cells: z.array(z.array(cell).max(8)).max(8),
    }),
    z.object({
      type: z.literal("short_answer"),
      subtype: z.literal("vector"),
      components: z.array(cell).max(8),
    }),
    z.object({
      type: z.literal("short_answer"),
      subtype: z.literal("condition"),
      clauses: z.array(z.object({ op: comparisonOp, value: cell })).max(4),
      combinator: z.enum(["and", "or"]),
    }),
    z.object({
      type: z.literal("short_answer"),
      subtype: z.literal("parametric"),
      rows: z.array(z.array(cell).max(4)).max(6),
    }),
  ]),
]);

export const answerSheetSchema: z.ZodType<AnswerSheet> = z
  .record(z.uuid(), questionResponseSchema)
  .refine((sheet) => Object.keys(sheet).length <= 200, "Quá nhiều câu trả lời");

// ---------------------------------------------------------------------------
// Cấu trúc đề, các Phần, kết quả chấm
// ---------------------------------------------------------------------------

const sectionScoringSchema: z.ZodType<SectionScoring> = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("per_question"), points: z.number().nonnegative() }),
  z.object({
    kind: z.literal("true_false_scale"),
    scale: z.tuple([finite, finite, finite, finite, finite]),
  }),
]);

export const examBlueprintSchema: z.ZodType<ExamBlueprint> = z.object({
  durationMinutes: z.number().int().min(1).max(600),
  parts: z
    .array(
      z.object({
        key: z.string().min(1).max(8),
        title: z.string().min(1).max(120),
        type: questionType,
        count: z.number().int().min(1).max(100),
        scoring: sectionScoringSchema,
      }),
    )
    .min(1),
  scoringNote: z.string().trim().min(1).max(120).optional(),
});

export const engineTypeSchema = z.enum(ENGINE_TYPES);

export const subjectLanguageSchema = z.enum(SUBJECT_LANGUAGES);

/** Cột subjects.features (jsonb, snake_case) → SubjectFeatures; thiếu khóa = false. */
export const subjectFeaturesSchema: z.ZodType<SubjectFeatures, unknown> = z
  .object({
    has_latex: z.boolean().catch(false).default(false),
    has_code_block: z.boolean().catch(false).default(false),
    has_flashcards: z.boolean().catch(false).default(false),
  })
  .catch({ has_latex: false, has_code_block: false, has_flashcards: false })
  .transform((f) => ({ hasLatex: f.has_latex, hasCodeBlock: f.has_code_block, hasFlashcards: f.has_flashcards }));

export const examSectionsSchema: z.ZodType<ExamSection[]> = z.array(
  z.object({
    key: z.string(),
    title: z.string(),
    type: questionType,
    scoring: sectionScoringSchema,
    questionIds: z.array(z.string()),
  }),
);

// ---------------------------------------------------------------------------
// Snapshot đề do generator sinh (cột exam_attempts.question_snapshot / answer_snapshot)
// ---------------------------------------------------------------------------

/** Phần public của câu sinh tự động — client theo phiên được phép đọc. */
export const questionSnapshotSchema = z
  .array(
    z.object({
      id: z.uuid(),
      type: questionType,
      content: z.json(),
      topic: z.string().max(200).nullable(),
      difficulty: z.number().int().min(1).max(3).nullable(),
      tags: z.array(z.string().max(60)).max(20),
      generator: z.string().max(40).nullable(),
    }),
  )
  .max(200);

/** Nguồn gốc của một câu sinh tự động: cùng (templateId, seed, difficulty) sinh lại đúng câu đó. */
export const generatedMetadataSchema = z.object({
  templateId: z.string().max(40),
  seed: z.number().int().min(0).max(0xffffffff),
  difficulty: z.enum(["standard_plus", "hard"]),
  part: z.enum(["part1_mcq", "part2_tf", "part3_short"]),
  isEuclid: z.boolean(),
});
export type GeneratedMetadata = z.infer<typeof generatedMetadataSchema>;

/** Đáp án + lời giải của câu sinh tự động — chỉ service_role đọc được. */
export const answerSnapshotSchema = z
  .record(
    z.uuid(),
    z.object({ answer_key: z.json(), solution: z.string(), metadata: generatedMetadataSchema.optional() }),
  )
  .refine((map) => Object.keys(map).length <= 200, "Quá nhiều câu trong snapshot");

const resultStatus = z.enum(["correct", "partial", "incorrect", "unanswered"]);

export const attemptResultSchema: z.ZodType<AttemptResult> = z.object({
  score: z.number(),
  maxScore: z.number(),
  sections: z.array(z.object({ key: z.string(), score: z.number(), maxScore: z.number() })),
  questions: z.record(
    z.string(),
    z.object({
      questionId: z.string(),
      status: resultStatus,
      points: z.number(),
      maxPoints: z.number(),
      statements: z.partialRecord(statementKey, z.boolean().nullable()).optional(),
    }),
  ),
});

// ---------------------------------------------------------------------------
// Luyện tập theo chương / dạng bài (payload từ client)
// ---------------------------------------------------------------------------

/** "gt-1.3" (Giải tích) hoặc "p1_det_scaling" (Đại số tuyến tính). */
const generatorId = z.string().regex(/^[a-z][a-z0-9]*[-_][A-Za-z0-9._]+$/).max(40);

const hash32 = z.string().regex(/^[0-9a-f]{8}$/);

export const practiceTicketSchema = z.object({
  generatorId,
  seed: z.number().int().min(0).max(0xffffffff),
  difficulty: difficultySchema.nullable(),
  slot: z.number().int().min(0).max(5),
  fingerprint: hash32,
});

/** Khóa stem của các câu luyện tập gần nhất (tối đa 5, câu mới nhất đứng cuối). */
export const practiceRecentStemsSchema = z.array(hash32).max(20).transform((keys) => keys.slice(-5));

/** Danh sách dạng đã chọn (bỏ trùng); giới hạn kích thước để chống payload rác. */
export const practiceTopicIdsSchema = z
  .array(generatorId)
  .min(1, "Chọn ít nhất một dạng bài")
  .max(64)
  .transform((ids) => [...new Set(ids)]);

// ---------------------------------------------------------------------------
// Form đầu vào
// ---------------------------------------------------------------------------

export const REPORT_REASONS = [
  "wrong_answer",
  "wrong_statement",
  "typo",
  "latex",
  "unclear",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABEL: Record<ReportReason, string> = {
  wrong_answer: "Đáp án / đáp số có vẻ sai",
  wrong_statement: "Đề bài sai hoặc thiếu dữ kiện",
  typo: "Lỗi chính tả, câu chữ",
  latex: "Công thức hiển thị lỗi",
  unclear: "Đề mơ hồ, khó hiểu",
  other: "Lý do khác",
};

export const questionReportSchema = z.object({
  questionId: z.uuid(),
  attemptId: z.string().max(64).nullable(),
  reason: z.enum(REPORT_REASONS),
  message: z.string().trim().max(2000),
  /**
   * Đáp án sinh viên đang chọn trên màn hình (có thể chưa kịp lưu). Chỉ dùng để
   * chụp vào snapshot báo lỗi khi bài chưa nộp; bài đã nộp thì lấy bản đã lưu.
   */
  response: questionResponseSchema.nullish(),
});
export type QuestionReportInput = z.infer<typeof questionReportSchema>;

export const REPORT_STATUSES = ["pending", "reviewing", "resolved", "rejected"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Admin đổi trạng thái báo lỗi. */
export const reportStatusUpdateSchema = z.object({
  reportId: z.uuid(),
  status: z.enum(REPORT_STATUSES),
});

export const activationSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Email không hợp lệ").max(254)),
  studentId: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{4,20}$/, "MSSV chỉ gồm chữ và số (4–20 ký tự)"),
  password: z
    .string()
    .min(8, "Mật khẩu tối thiểu 8 ký tự")
    .max(72, "Mật khẩu tối đa 72 ký tự"),
});
export type ActivationInput = z.infer<typeof activationSchema>;
