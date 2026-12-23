/**
 * Chế độ Luyện tập theo chương / dạng bài (Practice Mode) — phần lõi thuần, không I/O.
 *
 *  - Giải tích: 24 dạng nhóm theo Chương 1–4 (generator `giai-tich`).
 *  - Đại số tuyến tính: 16 dạng theo đề mẫu (đúng Câu 1–16 của đề thi), các dạng mở rộng của
 *    bộ sinh vô hạn (`math/linear-algebra`) theo 4 chủ đề — đều có hai mức độ khó — và 5 dạng
 *    trả lời ngắn nhập ma trận, vectơ, điều kiện, nghiệm tổng quát (`generators/dstt`).
 *    Không gian Euclid chỉ được nạp khi `euclid: true`.
 *  - Mỗi câu luyện tập được sinh TẤT ĐỊNH từ (dạng, seed, slot, độ khó): server trả cho client
 *    phần public + "vé" { generatorId, seed, slot, difficulty, fingerprint }; khi chấm, server
 *    sinh lại đúng câu đó từ vé rồi chấm bằng `gradeQuestion` — không cần lưu trạng thái,
 *    chạy được cả khi chưa có Supabase.
 *
 * Chỉ gọi ở server: câu sinh ra chứa đáp án và lời giải.
 */
import { LINALG_SLUG } from "../exam/linalg-options";
import { DSTT_GENERATORS } from "../generators/dstt";
import { generateQuestion, MAX_DUPLICATE_RETRIES } from "../generators/engine";
import { GIAI_TICH_GENERATORS } from "../generators/giai-tich";
import { LINALG_CHAPTER_TITLE, linalgQuestion } from "../generators/linalg-exam";
import { createRng, uuidFromRng } from "../generators/random";
import { GeneratorError, type QuestionGenerator } from "../generators/types";
import { normalizeStem } from "../generators/validate";
import { gradeQuestion } from "../grading/grade";
import { CORE_TEMPLATES, SAMPLE_TEMPLATES } from "../math/linear-algebra/exam-generator";
import {
  CORE_CHAPTERS,
  type Chapter,
  type Difficulty,
  type ExamPart,
  type QuestionTemplate,
  type TemplateSet,
} from "../math/linear-algebra/types";
import { toQuestionColumns } from "../questions/mapper";
import type { ExamBlueprint, QuestionResult, SectionScoring } from "../types/exam";
import type { QuestionResponse, QuestionType, UnifiedQuestion } from "../types/question";
import type { PracticeChapter, PracticeTopic } from "./types";

/**
 * Số "slot" để luân phiên biến thể của generator (generator rẽ nhánh theo slot % 2
 * hoặc slot % 3) — 6 = BCNN(2, 3) nên mọi nhánh đều có thể xuất hiện.
 */
export const PRACTICE_SLOTS = 6;

/** Số câu gần nhất mà câu luyện tập mới không được trùng stem. */
export const PRACTICE_RECENT_LIMIT = 5;

export interface PracticeGenerator extends PracticeTopic {
  /** Dạng có chia độ khó không; nếu không, `difficulty` bị bỏ qua khi sinh câu. */
  hasDifficulty: boolean;
  /**
   * Sinh câu tất định: cùng (seed, difficulty, slot) → cùng câu hỏi, cùng UUID, cùng đáp án.
   * `slot` chọn nhánh biến thể (mặc định suy từ seed); dạng của bộ sinh ĐSTT bỏ qua nó.
   * Ném GeneratorError nếu không sinh được câu hợp lệ.
   */
  build(seed: number, difficulty: Difficulty, slot?: number): UnifiedQuestion;
}

type ChapterInfo = Omit<PracticeChapter, "topics">;

export interface PracticeCatalog {
  /** Có dạng nào chia độ khó không (để hiện ô chọn độ khó). */
  hasDifficulty: boolean;
  chapters: (ChapterInfo & { generators: PracticeGenerator[] })[];
}

/** UUID của câu lấy từ luồng ngẫu nhiên riêng, không ảnh hưởng tham số câu hỏi. */
const idRngFor = (seed: number) => createRng((seed ^ 0x9e3779b9) >>> 0);

// ---------------------------------------------------------------------------
// Giải tích
// ---------------------------------------------------------------------------

export function fromQuestionGenerator(generator: QuestionGenerator, subjectSlug: string): PracticeGenerator {
  const { id, code, title, type } = generator;
  return {
    id,
    code,
    title,
    type,
    hasDifficulty: false,
    build: (seed, _difficulty, slot) => buildPracticeQuestion(subjectSlug, generator, seed, slot),
  };
}

const GIAI_TICH_CHAPTERS: ChapterInfo[] = [
  { key: "1", label: "Chương 1", title: "Hàm số một biến" },
  { key: "2", label: "Chương 2", title: "Hàm nhiều biến" },
  { key: "3", label: "Chương 3", title: "Phương trình vi phân" },
  { key: "4", label: "Chương 4", title: "Phương trình sai phân" },
];

const GIAI_TICH_CATALOG: PracticeCatalog = {
  hasDifficulty: false,
  chapters: GIAI_TICH_CHAPTERS.map((chapter) => ({
    ...chapter,
    generators: GIAI_TICH_GENERATORS.filter((g) => g.code.split(".")[0] === chapter.key).map((g) =>
      fromQuestionGenerator(g, "giai-tich"),
    ),
  })),
};

// ---------------------------------------------------------------------------
// Đại số tuyến tính
// ---------------------------------------------------------------------------

const PART_TYPE: Record<ExamPart, QuestionType> = {
  part1_mcq: "mcq",
  part2_tf: "true_false",
  part3_short: "short_answer",
};

function fromTemplate(template: QuestionTemplate, code: string): PracticeGenerator {
  return {
    id: template.templateId,
    code,
    title: template.title,
    type: PART_TYPE[template.part],
    hasDifficulty: true,
    build(seed, difficulty) {
      try {
        return linalgQuestion(template.generate(seed, difficulty), uuidFromRng(idRngFor(seed)), LINALG_SLUG);
      } catch (error) {
        if (error instanceof GeneratorError) throw error;
        throw new GeneratorError(error instanceof Error ? error.message : String(error));
      }
    },
  };
}

/** Các template của `set`, chỉ lấy một chương nếu có `chapter`. */
function linalgChapter(info: ChapterInfo, set: TemplateSet, chapter?: Chapter): PracticeCatalog["chapters"][number] {
  const templates: QuestionTemplate[] = [...set.part1, ...set.part2, ...set.part3];
  return {
    ...info,
    generators: templates
      .filter((t) => chapter === undefined || t.chapter === chapter)
      .map((t, i) => fromTemplate(t, `${info.key}.${i + 1}`)),
  };
}

// "Chủ đề" thay vì "Chương": giáo trình chia 6 chương, không khớp số thứ tự ở đây.
const LINALG_CORE = CORE_CHAPTERS.map((chapter, i) =>
  linalgChapter(
    { key: String(i + 1), label: `Chủ đề ${i + 1}`, title: LINALG_CHAPTER_TITLE[chapter] },
    CORE_TEMPLATES,
    chapter,
  ),
);

/** M.1–M.16 ứng với Câu 1–16 của đề thi. */
const LINALG_SAMPLE = linalgChapter({ key: "M", label: "Đề mẫu", title: "16 dạng câu của đề thi" }, SAMPLE_TEMPLATES);

/** Trả lời ngắn không phải một số; các generator này chỉ có một mức độ khó. */
const LINALG_SHORT: PracticeCatalog["chapters"][number] = {
  key: "N",
  label: "Trả lời ngắn",
  title: "Nhập số, ma trận, vectơ, điều kiện",
  generators: DSTT_GENERATORS.filter((g) => g.type === "short_answer").map((g, i) => ({
    ...fromQuestionGenerator(g, LINALG_SLUG),
    code: `N.${i + 1}`,
  })),
};

const LINALG_CHAPTERS = [LINALG_SAMPLE, ...LINALG_CORE, LINALG_SHORT];

/** Module Euclid không được import tĩnh ở bất kỳ đâu (xem `exam-generator.ts`). */
async function linalgCatalog(euclid: boolean): Promise<PracticeCatalog> {
  if (!euclid) return { hasDifficulty: true, chapters: LINALG_CHAPTERS };
  const { EUCLID_TEMPLATES } = await import("../math/linear-algebra/euclid");
  const info = { key: "E", label: "Chuyên đề", title: LINALG_CHAPTER_TITLE.euclid };
  return { hasDifficulty: true, chapters: [...LINALG_CHAPTERS, linalgChapter(info, EUCLID_TEMPLATES, "euclid")] };
}

// ---------------------------------------------------------------------------
// Danh mục
// ---------------------------------------------------------------------------

/**
 * Danh mục luyện tập của môn; null nếu môn chưa hỗ trợ luyện tập theo dạng.
 * `euclid` chỉ được bật khi tài khoản có quyền (người gọi kiểm tra).
 */
export async function loadPracticeCatalog(
  subjectSlug: string,
  { euclid = false }: { euclid?: boolean } = {},
): Promise<PracticeCatalog | null> {
  if (subjectSlug === "giai-tich") return GIAI_TICH_CATALOG;
  if (subjectSlug === LINALG_SLUG) return linalgCatalog(euclid);
  return null;
}

/** Phần danh mục gửi được xuống client (bỏ hàm sinh câu). */
export function publicChapters(catalog: PracticeCatalog): PracticeChapter[] {
  return catalog.chapters.map(({ generators, ...chapter }) => ({
    ...chapter,
    topics: generators.map(({ id, code, title, type }) => ({ id, code, title, type })),
  }));
}

/** Tìm một dạng trong danh mục đã nạp; dạng ngoài danh mục (môn khác, thiếu quyền) → null. */
export function findPracticeTopic(
  catalog: PracticeCatalog,
  generatorId: string,
): { generator: PracticeGenerator; chapter: ChapterInfo } | null {
  for (const { generators, ...chapter } of catalog.chapters) {
    const generator = generators.find((g) => g.id === generatorId);
    if (generator) return { generator, chapter };
  }
  return null;
}

/** Chọn dạng cho câu tiếp theo: ngẫu nhiên đều, tránh lặp lại ngay dạng vừa làm nếu chọn ≥ 2 dạng. */
export function pickPracticeTopic(topicIds: readonly string[], previous: string | null, random: () => number): string {
  if (topicIds.length === 0) throw new RangeError("Chưa chọn dạng bài nào");
  const candidates = topicIds.length > 1 && previous ? topicIds.filter((id) => id !== previous) : topicIds;
  const pool = candidates.length > 0 ? candidates : topicIds;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

/**
 * Sinh câu luyện tập tất định: cùng (môn, generator, seed, slot) → cùng câu hỏi,
 * cùng UUID, cùng đáp án. `slot` mặc định suy từ seed (vé cũ chưa có slot).
 * Ném GeneratorError nếu generator không sinh được câu hợp lệ.
 */
export function buildPracticeQuestion(
  subjectSlug: string,
  generator: QuestionGenerator,
  seed: number,
  slot: number = seed % PRACTICE_SLOTS,
): UnifiedQuestion {
  const idRng = idRngFor(seed);
  return generateQuestion(generator, slot, {
    rng: createRng(seed),
    newId: () => uuidFromRng(idRng),
    subjectSlug,
  });
}

/** Băm FNV-1a 32 bit (hex). */
function fnv1a(source: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < source.length; i++) {
    h ^= source.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** Khóa của stem đã chuẩn hóa — client giữ khóa của các câu gần nhất để server tránh lặp. */
export function stemKey(question: Pick<UnifiedQuestion, "stem">): string {
  return fnv1a(normalizeStem(question.stem));
}

export interface PracticeDraw {
  question: UnifiedQuestion;
  seed: number;
  slot: number;
}

/**
 * Sinh câu luyện tập mới không trùng stem với các câu gần nhất (`recentStemKeys`):
 * mỗi lần trùng thì lấy seed mới và xoay vòng slot, tối đa `maxRetries` lần.
 * `nextSeed` / `firstSlot` do tầng dữ liệu cấp (CSPRNG) — ở đây vẫn là code thuần.
 */
export function drawPracticeQuestion(
  generator: PracticeGenerator,
  difficulty: Difficulty,
  recentStemKeys: readonly string[],
  nextSeed: () => number,
  firstSlot: number,
  maxRetries = MAX_DUPLICATE_RETRIES,
): PracticeDraw {
  const recent = new Set(recentStemKeys);
  let draw: PracticeDraw | null = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const seed = nextSeed();
    const slot = (firstSlot + attempt) % PRACTICE_SLOTS;
    draw = { question: generator.build(seed, difficulty, slot), seed, slot };
    if (!recent.has(stemKey(draw.question))) return draw;
  }
  return draw!;
}

/** Băm FNV-1a 32 bit (hex) phần public của câu hỏi. */
export function questionFingerprint(question: UnifiedQuestion): string {
  const { id, type, content } = toQuestionColumns(question);
  return fnv1a(JSON.stringify([id, type, content]));
}

/** Cách tính điểm của loại câu này trong đề thi của môn (để chấm Đúng / Đúng một phần như khi thi). */
export function practiceScoring(blueprint: ExamBlueprint | null, type: QuestionType): SectionScoring {
  return blueprint?.parts.find((p) => p.type === type)?.scoring ?? { kind: "per_question", points: 1 };
}

/** Chấm một câu luyện tập bằng đúng bộ chấm của phòng thi. */
export function gradePracticeAnswer(
  question: UnifiedQuestion,
  response: QuestionResponse | undefined,
  scoring: SectionScoring,
): QuestionResult {
  return gradeQuestion(question, response, scoring);
}
