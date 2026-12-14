/**
 * Chế độ Luyện tập theo chương / dạng bài (Practice Mode) — phần lõi thuần, không I/O.
 *
 *  - Danh mục chương/dạng suy ra từ bộ generator của môn: Giải tích nhóm theo
 *    Chương 1–4 (Dạng 1.1 … 4.5), Đại số tuyến tính theo Phần I–III (Dạng I.1 … III.5).
 *  - Mỗi câu luyện tập được sinh TẤT ĐỊNH từ (generator, seed): server trả cho
 *    client phần public + "vé" { generatorId, seed, fingerprint }; khi chấm,
 *    server sinh lại đúng câu đó từ vé rồi chấm bằng `gradeQuestion` — không cần
 *    lưu trạng thái, chạy được cả khi chưa có Supabase.
 *
 * Chỉ gọi ở server: câu sinh ra chứa đáp án và lời giải.
 */
import { DSTT_GENERATORS } from "../generators/dstt";
import { generateQuestion, MAX_DUPLICATE_RETRIES } from "../generators/engine";
import { GIAI_TICH_GENERATORS } from "../generators/giai-tich";
import { createRng, uuidFromRng } from "../generators/random";
import type { QuestionGenerator } from "../generators/types";
import { normalizeStem } from "../generators/validate";
import { gradeQuestion } from "../grading/grade";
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

interface ChapterDef extends Omit<PracticeChapter, "topics"> {
  generators: QuestionGenerator[];
}

/** Gom generator theo tiền tố mã dạng ("3.2" → "3", "III.2" → "III"), giữ thứ tự xuất hiện. */
function groupByPrefix(
  generators: readonly QuestionGenerator[],
  chapters: Record<string, { label: string; title: string }>,
): ChapterDef[] {
  const out = new Map<string, ChapterDef>();
  for (const generator of generators) {
    const key = generator.code.split(".")[0];
    const info = chapters[key];
    if (!info) throw new Error(`Chưa đặt tên chương cho dạng ${generator.code} (${generator.id})`);
    const chapter = out.get(key) ?? { key, ...info, generators: [] };
    chapter.generators.push(generator);
    out.set(key, chapter);
  }
  return [...out.values()];
}

const DEFINITIONS: Readonly<Record<string, ChapterDef[]>> = {
  "giai-tich": groupByPrefix(GIAI_TICH_GENERATORS, {
    "1": { label: "Chương 1", title: "Hàm số một biến" },
    "2": { label: "Chương 2", title: "Hàm nhiều biến" },
    "3": { label: "Chương 3", title: "Phương trình vi phân" },
    "4": { label: "Chương 4", title: "Phương trình sai phân" },
  }),
  "dai-so-tuyen-tinh": groupByPrefix(DSTT_GENERATORS, {
    I: { label: "Phần I", title: "Trắc nghiệm nhiều lựa chọn" },
    II: { label: "Phần II", title: "Trắc nghiệm đúng / sai" },
    III: { label: "Phần III", title: "Trả lời ngắn" },
  }),
};

const toTopic = (g: QuestionGenerator): PracticeTopic => ({ id: g.id, code: g.code, title: g.title, type: g.type });

/** Danh mục chương / dạng bài của môn; null nếu môn chưa hỗ trợ luyện tập theo dạng. */
export function practiceChapters(subjectSlug: string): PracticeChapter[] | null {
  const defs = DEFINITIONS[subjectSlug];
  if (!defs) return null;
  return defs.map(({ generators, ...chapter }) => ({ ...chapter, topics: generators.map(toTopic) }));
}

/** Generator của một dạng (chỉ trong danh mục luyện tập của đúng môn đó). */
export function findPracticeTopic(
  subjectSlug: string,
  generatorId: string,
): { generator: QuestionGenerator; chapter: Omit<PracticeChapter, "topics"> } | null {
  for (const { generators, ...chapter } of DEFINITIONS[subjectSlug] ?? []) {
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
  const rng = createRng(seed);
  const idRng = createRng((seed ^ 0x9e3779b9) >>> 0);
  return generateQuestion(generator, slot, {
    rng,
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
  subjectSlug: string,
  generator: QuestionGenerator,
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
    draw = { question: buildPracticeQuestion(subjectSlug, generator, seed, slot), seed, slot };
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
