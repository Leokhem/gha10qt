/**
 * Ráp đề Đại số tuyến tính hoàn chỉnh: 8 trắc nghiệm + 4 đúng/sai + 4 trả lời ngắn = 10 điểm.
 *
 * Mặc định chỉ dùng 4 chương lõi. Module Không gian Euclid (`./euclid`) không được import
 * tĩnh ở bất kỳ đâu và chỉ được nạp khi `includeEuclid === true` — vì vậy hàm là async.
 */
import { createRng, randomSeed, type Rng } from "../../generators/random";
import { PART1_TEMPLATES } from "./part1";
import { PART2_TEMPLATES } from "./part2";
import { PART3_TEMPLATES } from "./part3";
import {
  CORE_CHAPTERS,
  type Chapter,
  type Difficulty,
  type GeneratedItem,
  type McqItem,
  type QuestionTemplate,
  type ShortAnswerItem,
  type TemplateSet,
  type TrueFalseItem,
} from "./types";

export const CORE_TEMPLATES: TemplateSet = {
  part1: PART1_TEMPLATES,
  part2: PART2_TEMPLATES,
  part3: PART3_TEMPLATES,
};

/** Điểm mỗi câu: 8 × 0.5 + 4 × 1 + 4 × 0.5 = 10. */
export const POINTS_PER_QUESTION = { part1_mcq: 0.5, part2_tf: 1, part3_short: 0.5 } as const;

/** Số câu Euclid trong mỗi phần khi bật module mở rộng. */
const EUCLID_QUOTA = { part1: 2, part2: 1, part3: 1 } as const;

export interface LinearAlgebraExamOptions {
  difficulty: Difficulty;
  /** Thêm Không gian Euclid (2 câu Phần I, 1 câu Phần II, 1 câu Phần III). Mặc định: false. */
  includeEuclid?: boolean;
  /**
   * Cả 16 câu thuộc Không gian Euclid. Module chỉ có 4/2/2 template nên mỗi template
   * xuất hiện 2 lần với tham số khác nhau. Mặc định: false.
   */
  euclidOnly?: boolean;
  /** Số nguyên trong [0, 2³² − 1]; cùng seed → cùng đề. Bỏ trống → ngẫu nhiên. */
  seed?: number;
}

export interface LinearAlgebraExam {
  seed: number;
  difficulty: Difficulty;
  includeEuclid: boolean;
  part1_mcq: McqItem[];
  part2_tf: TrueFalseItem[];
  part3_short: ShortAnswerItem[];
  pointsPerQuestion: typeof POINTS_PER_QUESTION;
  totalPoints: number;
}

/**
 * Chọn `count` template khác nhau, rải đều các chương lõi (chênh nhau tối đa 1 câu),
 * cộng thêm `euclidQuota` câu Euclid nếu có. Xếp theo thứ tự chương.
 */
function pickTemplates<Q extends GeneratedItem>(
  rng: Rng,
  core: readonly QuestionTemplate<Q>[],
  euclid: readonly QuestionTemplate<Q>[],
  count: number,
  euclidQuota: number,
): QuestionTemplate<Q>[] {
  const extra = rng.shuffle(euclid).slice(0, euclidQuota);
  const queues = new Map<Chapter, QuestionTemplate<Q>[]>(
    CORE_CHAPTERS.map((chapter) => [chapter, rng.shuffle(core.filter((t) => t.chapter === chapter))]),
  );
  const picked: QuestionTemplate<Q>[] = [];
  while (picked.length < count - extra.length) {
    const before = picked.length;
    for (const chapter of rng.shuffle(CORE_CHAPTERS)) {
      const next = picked.length < count - extra.length ? queues.get(chapter)?.pop() : undefined;
      if (next) picked.push(next);
    }
    if (picked.length === before) throw new Error(`Không đủ template khác nhau cho ${count} câu.`);
  }
  return [...CORE_CHAPTERS.flatMap((chapter) => picked.filter((t) => t.chapter === chapter)), ...extra];
}

/** Chọn `count` template, dùng đều các template có sẵn (lặp lại khi `count` lớn hơn số template). */
function repeatTemplates<Q extends GeneratedItem>(
  rng: Rng,
  templates: readonly QuestionTemplate<Q>[],
  count: number,
): QuestionTemplate<Q>[] {
  const picked: QuestionTemplate<Q>[] = [];
  while (picked.length < count) picked.push(...rng.shuffle(templates).slice(0, count - picked.length));
  return picked;
}

export async function generateLinearAlgebraExam({
  difficulty,
  euclidOnly = false,
  includeEuclid = euclidOnly,
  seed = randomSeed(),
}: LinearAlgebraExamOptions): Promise<LinearAlgebraExam> {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError(`seed phải là số nguyên trong [0, 2^32 - 1] (nhận ${seed}).`);
  }
  if (euclidOnly && !includeEuclid) throw new RangeError("euclidOnly cần includeEuclid = true.");
  const euclid: TemplateSet | null = includeEuclid ? (await import("./euclid")).EUCLID_TEMPLATES : null;
  const rng = createRng(seed);
  const stems = new Set<string>();
  const build = <Q extends GeneratedItem>(templates: QuestionTemplate<Q>[]): Q[] =>
    templates.map((t) => {
      let item = t.generate(rng.int(0, 0xffffffff), difficulty);
      // Một template dùng 2 lần (euclidOnly) có thể ra trùng đề: rút seed khác.
      while (stems.has(item.stem)) item = t.generate(rng.int(0, 0xffffffff), difficulty);
      stems.add(item.stem);
      return item;
    });

  const pick = <Q extends GeneratedItem>(
    core: readonly QuestionTemplate<Q>[],
    extra: readonly QuestionTemplate<Q>[] = [],
    count: number,
    quota: number,
  ) => (euclidOnly ? repeatTemplates(rng, extra, count) : pickTemplates(rng, core, extra, count, quota));

  const part1_mcq = build(pick(CORE_TEMPLATES.part1, euclid?.part1, 8, EUCLID_QUOTA.part1));
  const part2_tf = build(pick(CORE_TEMPLATES.part2, euclid?.part2, 4, EUCLID_QUOTA.part2));
  const part3_short = build(pick(CORE_TEMPLATES.part3, euclid?.part3, 4, EUCLID_QUOTA.part3));

  return {
    seed,
    difficulty,
    includeEuclid,
    part1_mcq,
    part2_tf,
    part3_short,
    pointsPerQuestion: POINTS_PER_QUESTION,
    totalPoints:
      part1_mcq.length * POINTS_PER_QUESTION.part1_mcq +
      part2_tf.length * POINTS_PER_QUESTION.part2_tf +
      part3_short.length * POINTS_PER_QUESTION.part3_short,
  };
}
