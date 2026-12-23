/**
 * Khung dựng template: mỗi template chỉ viết phần toán (bản nháp), khung lo rng theo
 * seed, sinh lại khi tham số xấu, xáo phương án, chọn mẫu Đúng/Sai và gắn metadata.
 */
import { createRng, type Rng } from "../../generators/random";
import { OPTION_KEYS, STATEMENT_KEYS, type OptionKey, type StatementKey } from "../../types/question";
import { num } from "./matrix-utils";
import { Rational, type RationalLike } from "./rational";
import type {
  Chapter,
  Difficulty,
  McqItem,
  QuestionMetadata,
  QuestionTemplate,
  ShortAnswerItem,
  TrueFalseItem,
} from "./types";

export type { Rng };

/** Công thức trong dòng / đứng riêng dòng. */
export const m = (tex: string): string => `$${tex}$`;
export const dm = (tex: string): string => `$$${tex}$$`;

interface TemplateInfo {
  templateId: string;
  title: string;
  chapter: Chapter;
}

/** Trả về null khi bộ tham số không đạt yêu cầu: khung sẽ sinh lại bằng cùng rng. */
type Draft<T> = (rng: Rng, hard: boolean) => T | null;

const MAX_ATTEMPTS = 3000;

function hashText(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

function assertSeed(seed: number): void {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError(`seed phải là số nguyên trong [0, 2^32 - 1] (nhận ${seed}).`);
  }
}

function runDraft<T>(info: TemplateInfo, seed: number, difficulty: Difficulty, draft: Draft<T>): { rng: Rng; value: T } {
  assertSeed(seed);
  const rng = createRng(hashText(`${info.templateId}:${difficulty}`) ^ seed);
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const value = draft(rng, difficulty === "hard");
    if (value !== null) return { rng, value };
  }
  throw new Error(`${info.templateId}: không sinh được câu hợp lệ (seed ${seed}, ${difficulty}).`);
}

function metadataOf(
  info: TemplateInfo,
  part: QuestionMetadata["part"],
  seed: number,
  difficulty: Difficulty,
): QuestionMetadata {
  return {
    templateId: info.templateId,
    seed,
    difficulty,
    part,
    chapter: info.chapter,
    isEuclid: info.chapter === "euclid",
  };
}

const paragraphs = (parts: readonly string[]): string => parts.filter((p) => p !== "").join("\n\n");

// =============================================================================
// Phần I
// =============================================================================

export interface McqDraft {
  stem: string;
  correct: string;
  /**
   * Phương án nhiễu từ các lỗi sai hay gặp, ưu tiên từ trên xuống. Giá trị phải viết ở
   * dạng chính tắc (phân số tối giản, tập hợp sắp thứ tự) để khác chuỗi ⇔ khác giá trị.
   */
  distractors: string[];
  /** Phương án luôn đứng cuối (D), ví dụ "Tất cả các đáp án còn lại"; phải là `correct` hoặc nằm trong 3 nhiễu đầu. */
  pinned?: string;
  solution: string[];
}

export function defineMcq(info: TemplateInfo, draft: Draft<McqDraft>): QuestionTemplate<McqItem> {
  return {
    ...info,
    part: "part1_mcq",
    isEuclid: info.chapter === "euclid",
    generate(seed, difficulty) {
      const { rng, value } = runDraft(info, seed, difficulty, (r, hard) => {
        const d = draft(r, hard);
        if (d === null) return null;
        const wrong = [...new Set(d.distractors)].filter((x) => x !== d.correct).slice(0, 3);
        return wrong.length === 3 ? { ...d, wrong } : null;
      });
      const free = rng.shuffle([value.correct, ...value.wrong].filter((x) => x !== value.pinned));
      const ordered = value.pinned === undefined ? free : [...free, value.pinned];
      if (ordered.length !== OPTION_KEYS.length) throw new Error(`${info.templateId}: phương án cố định không nằm trong 4 phương án.`);
      return {
        part: "part1_mcq",
        stem: value.stem,
        options: Object.fromEntries(OPTION_KEYS.map((k, i) => [k, ordered[i]])) as Record<OptionKey, string>,
        correct: OPTION_KEYS[ordered.indexOf(value.correct)],
        solution: paragraphs(value.solution),
        metadata: metadataOf(info, "part1_mcq", seed, difficulty),
      };
    },
  };
}

// =============================================================================
// Phần II
// =============================================================================

export interface Statement {
  text: string;
  /** Giá trị chân lý TÍNH ĐƯỢC từ dữ kiện (không phải giá trị mong muốn). */
  truth: boolean;
  explain: string;
}

/** Dựng mệnh đề hướng tới giá trị `want`; khung đối chiếu lại với `truth` tính được. */
export type StatementMaker = (want: boolean) => Statement;

export interface TrueFalseDraft {
  stem: string;
  /** Phần tính toán chung trước khi xét từng ý. */
  intro: string[];
  /** Kho mệnh đề (≥ 4); mỗi câu bốc ngẫu nhiên 4 ý. */
  pool: StatementMaker[];
  /** Kho có đúng 4 ý và giữ nguyên thứ tự a, b, c, d (ý sau dựa vào ý trước). */
  ordered?: boolean;
}

/** 14 mẫu có cả ý Đúng lẫn ý Sai. */
const TRUTH_PATTERNS = Array.from({ length: 14 }, (_, i) => STATEMENT_KEYS.map((_, k) => (((i + 1) >> k) & 1) === 1));

export function defineTrueFalse(info: TemplateInfo, draft: Draft<TrueFalseDraft>): QuestionTemplate<TrueFalseItem> {
  return {
    ...info,
    part: "part2_tf",
    isEuclid: info.chapter === "euclid",
    generate(seed, difficulty) {
      const { rng, value } = runDraft(info, seed, difficulty, draft);
      const pattern = rng.pick(TRUTH_PATTERNS);
      const makers = value.ordered ? value.pool : rng.shuffle(value.pool).slice(0, STATEMENT_KEYS.length);
      const built = STATEMENT_KEYS.map((key, i) => {
        const s = makers[i](pattern[i]);
        if (s.truth !== pattern[i]) throw new Error(`${info.templateId}: ý ${key} có giá trị chân lý không nhất quán.`);
        return s;
      });
      const explained = built.map((s) => `**${s.truth ? "Đúng" : "Sai"}.** ${s.explain}`);
      const record = (values: string[]) =>
        Object.fromEntries(STATEMENT_KEYS.map((k, i) => [k, values[i]])) as Record<StatementKey, string>;
      return {
        part: "part2_tf",
        stem: value.stem,
        statements: record(built.map((s) => s.text)),
        answers: built.map((s) => s.truth) as TrueFalseItem["answers"],
        statementSolutions: record(explained),
        solution: paragraphs([...value.intro, ...STATEMENT_KEYS.map((k, i) => `**${k})** ${explained[i]}`)]),
        metadata: metadataOf(info, "part2_tf", seed, difficulty),
      };
    },
  };
}

/** Mệnh đề nêu một GIÁ TRỊ (viết ở dạng chính tắc): đúng ⇔ giá trị nêu ra trùng giá trị thật. */
export function claimText(
  actual: string,
  wrong: readonly string[],
  text: (shown: string) => string,
  explain: string,
): StatementMaker {
  return (want) => {
    const alternative = wrong.find((w) => w !== actual);
    if (alternative === undefined) throw new Error("Mệnh đề không có giá trị sai để thay thế.");
    const shown = want ? actual : alternative;
    const truth = shown === actual;
    return { text: text(shown), truth, explain: truth ? explain : `${explain} Mệnh đề nêu ${m(shown)} nên sai.` };
  };
}

export function claimNumber(
  actual: RationalLike,
  wrong: readonly RationalLike[],
  text: (shown: string) => string,
  explain: string,
): StatementMaker {
  // Luôn có phương án dự phòng khác giá trị thật.
  return claimText(num(actual), [...wrong, Rational.from(actual).add(1)].map(num), text, explain);
}

/** Mệnh đề có/không: hai cách phát biểu trái ngược nhau của cùng một tính chất. */
export function claimFact(holds: boolean, positive: string, negative: string, explain: string): StatementMaker {
  return (want) => {
    const sayPositive = want === holds;
    return { text: sayPositive ? positive : negative, truth: sayPositive === holds, explain };
  };
}

// =============================================================================
// Phần III
// =============================================================================

export interface ShortDraft {
  stem: string;
  answer: RationalLike;
  solution: string[];
}

export function defineShort(info: TemplateInfo, draft: Draft<ShortDraft>): QuestionTemplate<ShortAnswerItem> {
  return {
    ...info,
    part: "part3_short",
    isEuclid: info.chapter === "euclid",
    generate(seed, difficulty) {
      const { value } = runDraft(info, seed, difficulty, draft);
      const answer = Rational.from(value.answer);
      return {
        part: "part3_short",
        stem: value.stem,
        answerType: "SCALAR",
        answer: answer.toString(),
        answerLatex: answer.toLatex(),
        solution: paragraphs([...value.solution, `**Đáp án:** ${m(answer.toLatex())}.`]),
        metadata: metadataOf(info, "part3_short", seed, difficulty),
      };
    },
  };
}
