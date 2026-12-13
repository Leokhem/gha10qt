/**
 * Danh mục môn học mặc định — nguồn để sinh `supabase/seed.sql` và dữ liệu cho
 * chế độ xem trước (khi chưa cấu hình Supabase). Khi đã chạy thật, bảng
 * `subjects` trong database là nguồn sự thật duy nhất.
 *
 * Dữ liệu đọc thẳng từ `docs/specs/subjects_seed.json` (CTĐT Logistics & QLCCƯ,
 * 54 học phần HK1–HK7) và được kiểm tra bằng zod lúc nạp module, nên danh mục
 * không thể lệch khỏi đặc tả. Muốn thêm / sửa môn: sửa file JSON rồi chạy
 * `npm run db:seed:generate`.
 *
 * Riêng môn đang mở: `exam_config` được thay bằng blueprint trong
 * `src/lib/exam/blueprint.ts` (định dạng engine dùng) và `engine_type` được ghi
 * đè bằng ENGINE_OVERRIDES; test `subjects.test.ts` bảo đảm blueprint tương
 * đương exam_config của đặc tả về cấu trúc và barem.
 */
import { z } from "zod";
import spec from "../../docs/specs/subjects_seed.json";
import { DAI_SO_TUYEN_TINH_BLUEPRINT, GIAI_TICH_BLUEPRINT } from "@/lib/exam/blueprint";
import { ENGINE_TYPES, SUBJECT_LANGUAGES, type EngineType, type ExamBlueprint, type Subject } from "@/lib/types/exam";
import { QUESTION_TYPES } from "@/lib/types/question";

type CatalogEntry = Omit<Subject, "id">;

// ---------------------------------------------------------------------------
// Schema của file đặc tả
// ---------------------------------------------------------------------------

const specSectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  type: z.enum(QUESTION_TYPES),
  count: z.number().int().min(1),
  points_each: z.number().nonnegative().optional(),
  max_points_each: z.number().nonnegative().optional(),
  scoring_mode: z.enum(["progressive"]).optional(),
  progressive_map: z.record(z.enum(["0", "1", "2", "3", "4"]), z.number().nonnegative()).optional(),
});

export const specExamConfigSchema = z.object({
  duration_minutes: z.number().int().min(1),
  max_score: z.number().positive(),
  note: z.string().optional(),
  sections: z.array(specSectionSchema).min(1),
});
export type SpecExamConfig = z.infer<typeof specExamConfigSchema>;

const specSubjectSchema = z.object({
  code: z.string().regex(/^[A-Z]{2}[0-9]{1,2}\.[0-9]{3}\.[0-9]{1,2}$/),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name_vi: z.string().min(1).max(200),
  name_en: z.string().min(1).max(200),
  semester: z.number().int().min(1).max(7),
  credits: z.number().int().min(0).max(20),
  block: z.string().regex(/^[A-Z]{1,8}$/),
  language: z.enum(SUBJECT_LANGUAGES),
  is_elective: z.boolean(),
  elective_group: z.string().regex(/^[A-Z0-9_]{1,32}$/).nullable(),
  prerequisite_code: z.string().nullable(),
  engine_type: z.enum(ENGINE_TYPES),
  features: z.object({ has_latex: z.boolean(), has_code_block: z.boolean(), has_flashcards: z.boolean() }),
  exam_config: specExamConfigSchema.nullable(),
  status: z.enum(["active", "coming_soon"]),
});
export type SpecSubject = z.infer<typeof specSubjectSchema>;

const specSchema = z.object({
  program: z.object({
    name_vi: z.string(),
    name_en: z.string(),
    program_code: z.string(),
    total_credits: z.number(),
    excluded_note: z.string(),
  }),
  subjects: z.array(specSubjectSchema).min(1),
});

const parsed = specSchema.parse(spec);

/** Thông tin chương trình đào tạo (hiển thị trên Dashboard). */
export const PROGRAM = {
  name: parsed.program.name_vi,
  nameEn: parsed.program.name_en,
  code: parsed.program.program_code,
  totalCredits: parsed.program.total_credits,
  excludedNote: parsed.program.excluded_note,
} as const;

/** Bản ghi gốc trong đặc tả (dùng cho kiểm thử đối chiếu). */
export const SUBJECT_SPEC: readonly SpecSubject[] = parsed.subjects;

// ---------------------------------------------------------------------------
// Bổ sung cho các môn đang mở
// ---------------------------------------------------------------------------

/** Blueprint (định dạng engine) của các môn đã có đề — môn `active` bắt buộc có. */
const BLUEPRINTS: Readonly<Record<string, ExamBlueprint>> = {
  // Mỗi lượt thi là một đề mới 40 câu do bộ generator 24 dạng sinh ra.
  "giai-tich": GIAI_TICH_BLUEPRINT,
  // Mỗi lượt thi là một đề mới 16 câu (8 – 4 – 4) do bộ generator 17 dạng sinh ra.
  "dai-so-tuyen-tinh": DAI_SO_TUYEN_TINH_BLUEPRINT,
};

/**
 * Ghi đè `engine_type` của đặc tả. Đặc tả ghi "hybrid" cho 2 môn đang mở, nhưng
 * ma trận generator của chúng phủ 100% blueprint nên dùng "generator": mỗi lượt
 * thi là một đề sinh mới hoàn toàn, và nếu ma trận thiếu câu thì báo lỗi cấu hình
 * ngay thay vì lặng lẽ bù câu mẫu từ ngân hàng (hành vi của "hybrid").
 */
export const ENGINE_OVERRIDES: Readonly<Record<string, EngineType>> = {
  "giai-tich": "generator",
  "dai-so-tuyen-tinh": "generator",
};

/** Mô tả ngắn nội dung môn (đặc tả không có trường này). */
const DESCRIPTIONS: Readonly<Record<string, string>> = {
  "giai-tich": "Giới hạn, đạo hàm, tích phân, hàm nhiều biến, phương trình vi phân và sai phân.",
  "dai-so-tuyen-tinh": "Ma trận, định thức, hệ phương trình tuyến tính, không gian vectơ, trị riêng.",
};

function toEntry(s: SpecSubject): CatalogEntry {
  const examConfig = s.status === "active" ? (BLUEPRINTS[s.slug] ?? null) : null;
  if (s.status === "active" && !examConfig) {
    throw new Error(`Môn đang mở "${s.slug}" chưa có blueprint trong src/data/subjects.ts`);
  }
  return {
    slug: s.slug,
    name: s.name_vi,
    semester: s.semester,
    credits: s.credits,
    description: DESCRIPTIONS[s.slug] ?? "",
    status: s.status,
    engineType: ENGINE_OVERRIDES[s.slug] ?? s.engine_type,
    examConfig,
    code: s.code,
    nameEn: s.name_en,
    block: s.block,
    language: s.language,
    isElective: s.is_elective,
    electiveGroup: s.elective_group,
    prerequisiteCode: s.prerequisite_code,
    features: {
      hasLatex: s.features.has_latex,
      hasCodeBlock: s.features.has_code_block,
      hasFlashcards: s.features.has_flashcards,
    },
  };
}

/** 54 học phần theo đúng thứ tự trong đặc tả (thứ tự này thành `sort_order`). */
export const SUBJECT_CATALOG: readonly CatalogEntry[] = parsed.subjects.map(toEntry);

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7] as const;
