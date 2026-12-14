/**
 * "Đề luyện theo chương" (Custom Chapter Exam) — dựng blueprint + ma trận generator
 * riêng cho một lượt thi chỉ gồm các chương người dùng chọn. Code thuần, không I/O;
 * kết quả đưa thẳng vào `assembleExam` nên đề theo chương dùng chung toàn bộ luồng
 * Phòng thi / tự lưu / chấm điểm / Xem lại lời giải.
 *
 *  - Giải tích: vẫn ĐỦ 40 câu (thời gian theo blueprint của môn — 60 phút). Số câu
 *    chia cho các dạng thuộc chương đã chọn theo đúng tỷ trọng của ma trận đề chuẩn
 *    (phương pháp phần dư lớn nhất), mỗi dạng ≥ 1 câu. Engine tự xoay vòng `slot`
 *    của từng generator để phủ mọi biến thể, chống trùng stem với giới hạn an toàn
 *    CHAPTER_EXAM_DUPLICATE_RETRIES rồi chấp nhận câu cuối (không bao giờ treo),
 *    và xếp Dễ → Khó, trộn ngẫu nhiên giữa các chương trong từng mức độ khó.
 *  - Đại số tuyến tính: lấy đúng các câu của ma trận đề chuẩn (8 – 4 – 4) thuộc
 *    chương đã chọn — tối đa 8 MCQ, 4 Đ/S, 4 TLN; Phần không còn câu nào bị bỏ.
 *    Thời gian tính theo tỷ lệ điểm tối đa của các câu được sinh so với đề chuẩn
 *    (làm tròn lên bội 5 phút, tối thiểu 10 phút); tổng điểm = tổng điểm các Phần.
 */
import { DSTT_SUITE } from "./dstt";
import { GIAI_TICH_SUITE } from "./giai-tich";
import { blueprintMaxScore } from "../exam/blueprint";
import { normalizeChapterKeys } from "../exam/chapters";
import type { ExamBlueprint } from "../types/exam";
import type { QuestionType } from "../types/question";
import { GeneratorError, type GeneratorSuite, type PlanItem } from "./types";

/** Số lần sinh lại tối đa khi trùng stem trong đề theo chương (rồi chấp nhận câu cuối). */
export const CHAPTER_EXAM_DUPLICATE_RETRIES = 25;

/** Thời gian tối thiểu của một đề theo chương (phút). */
export const CHAPTER_EXAM_MIN_MINUTES = 10;

export interface ChapterExamPlan {
  blueprint: ExamBlueprint;
  suite: GeneratorSuite;
  /** Chương đã chọn, đã chuẩn hóa (bỏ trùng, đúng thứ tự danh mục). */
  chapterKeys: string[];
}

/**
 * Chia `total` câu theo tỷ trọng `weights` (phần dư lớn nhất, hòa thì ưu tiên mục
 * đứng trước). Mỗi mục có trọng số dương nhận ít nhất 1 câu nếu `total` đủ lớn.
 */
export function apportion(weights: readonly number[], total: number): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0 || total <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (w * total) / sum);
  const out = exact.map((x) => Math.floor(x));
  let rest = total - out.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) out[order[k].i]++;
  // Bảo đảm mỗi dạng có ít nhất 1 câu: lấy bớt từ mục đang nhiều câu nhất.
  if (total >= weights.filter((w) => w > 0).length) {
    for (let i = 0; i < out.length; i++) {
      if (weights[i] > 0 && out[i] === 0) {
        const donor = out.reduce((best, v, j) => (v > out[best] ? j : best), 0);
        out[donor]--;
        out[i]++;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Giải tích
// ---------------------------------------------------------------------------

/** Chương của một dạng Giải tích = tiền tố mã dạng ("3.2" → "3"). */
const gtChapterOf = (item: PlanItem) => item.generator.code.split(".")[0];

function giaiTichPlan(base: ExamBlueprint, keys: string[]): ChapterExamPlan {
  const part = base.parts.find((p) => p.type === "mcq");
  if (!part) throw new GeneratorError("Blueprint Giải tích không có Phần trắc nghiệm.");
  const items = (GIAI_TICH_SUITE.plans.mcq ?? []).filter((item) => keys.includes(gtChapterOf(item)));
  if (items.length === 0) throw new GeneratorError("Các chương đã chọn chưa có dạng bài nào.");
  const counts = apportion(
    items.map((item) => item.count),
    part.count,
  );
  const plan = items.map((item, i) => ({ generator: item.generator, count: counts[i] })).filter((p) => p.count > 0);
  return {
    // Giữ nguyên thời gian, số câu và barem của đề chuẩn (40 câu × 0,25).
    blueprint: { ...base, parts: [{ ...part }] },
    suite: { subjectSlug: GIAI_TICH_SUITE.subjectSlug, plans: { mcq: plan } },
    chapterKeys: keys,
  };
}

// ---------------------------------------------------------------------------
// Đại số tuyến tính
// ---------------------------------------------------------------------------

/** Chương của từng câu trong ma trận đề chuẩn (mã dạng / mã câu Phần III → chương). */
export const DSTT_ITEM_CHAPTERS: Readonly<Record<string, readonly string[]>> = {
  "I.1": ["1"],
  "I.2": ["1"],
  "I.3": ["2"],
  "I.4": ["3"],
  "I.5": ["4"],
  "I.6": ["5"],
  "I.7": ["6"],
  "I.8": ["6"],
  "II.1": ["1", "2"],
  "II.2": ["3"],
  "II.3": ["4", "5"],
  "II.4": ["6"],
  C13: ["1", "2"],
  C14: ["3"],
  C15: ["4", "5"],
  C16: ["6"],
};

function dsttPlan(base: ExamBlueprint, keys: string[]): ChapterExamPlan {
  const plans: Partial<Record<QuestionType, PlanItem[]>> = {};
  const parts: ExamBlueprint["parts"] = [];
  for (const part of base.parts) {
    const source = DSTT_SUITE.plans[part.type] ?? [];
    const matched = source.filter((item) => {
      const chapters = DSTT_ITEM_CHAPTERS[item.generator.code];
      if (!chapters) throw new GeneratorError(`Chưa gán chương cho câu ${item.generator.code} (${item.generator.id}).`);
      return chapters.some((c) => keys.includes(c));
    });
    const count = Math.min(
      part.count,
      matched.reduce((sum, item) => sum + item.count, 0),
    );
    if (count === 0) continue;
    plans[part.type] = [...(plans[part.type] ?? []), ...matched];
    parts.push({ ...part, count });
  }
  if (parts.length === 0) throw new GeneratorError("Các chương đã chọn chưa có dạng bài nào.");

  const blueprint: ExamBlueprint = { ...base, parts };
  const ratio = blueprintMaxScore(blueprint) / blueprintMaxScore(base);
  const minutes = Math.ceil((base.durationMinutes * ratio) / 5) * 5;
  blueprint.durationMinutes = Math.min(base.durationMinutes, Math.max(CHAPTER_EXAM_MIN_MINUTES, minutes));
  return { blueprint, suite: { subjectSlug: DSTT_SUITE.subjectSlug, plans }, chapterKeys: keys };
}

// ---------------------------------------------------------------------------

const BUILDERS: Readonly<Record<string, (base: ExamBlueprint, keys: string[]) => ChapterExamPlan>> = {
  "giai-tich": giaiTichPlan,
  "dai-so-tuyen-tinh": dsttPlan,
};

/** Môn có hỗ trợ "Đề luyện theo chương" hay không. */
export function supportsChapterExam(subjectSlug: string): boolean {
  return subjectSlug in BUILDERS;
}

/**
 * Dựng blueprint + ma trận generator cho đề theo chương. `base` là blueprint chuẩn
 * của môn (subjects.exam_config). Ném GeneratorError nếu môn không hỗ trợ hoặc
 * danh sách chương không hợp lệ.
 */
export function buildChapterExamPlan(
  subjectSlug: string,
  base: ExamBlueprint,
  chapterKeys: readonly string[],
): ChapterExamPlan {
  const build = BUILDERS[subjectSlug];
  if (!build) throw new GeneratorError(`Môn "${subjectSlug}" chưa hỗ trợ đề luyện theo chương.`);
  const keys = normalizeChapterKeys(subjectSlug, chapterKeys);
  if (!keys) throw new GeneratorError("Danh sách chương không hợp lệ.");
  return build(base, keys);
}

// ---------------------------------------------------------------------------
// Tóm tắt cho giao diện chọn chương
// ---------------------------------------------------------------------------

export interface ChapterExamSummary {
  questions: number;
  minutes: number;
  maxScore: number;
  /** Số câu từng Phần, ví dụ [["I", 2], ["II", 1], ["III", 1]]. */
  parts: [string, number][];
}

/**
 * Tóm tắt (số câu, thời gian, điểm tối đa) cho MỌI tổ hợp chương của môn — khóa là
 * danh sách chương đã chuẩn hóa nối bằng dấu phẩy ("1,3"). Môn có ≤ 6 chương nên
 * tối đa 63 tổ hợp; tính ở server rồi gửi xuống client (không kèm generator).
 */
export function chapterExamSummaries(
  subjectSlug: string,
  base: ExamBlueprint,
  chapterKeys: readonly string[],
): Record<string, ChapterExamSummary> {
  const out: Record<string, ChapterExamSummary> = {};
  if (!supportsChapterExam(subjectSlug) || chapterKeys.length > 8) return out;
  for (let mask = 1; mask < 1 << chapterKeys.length; mask++) {
    const keys = chapterKeys.filter((_, i) => mask & (1 << i));
    try {
      const { blueprint, chapterKeys: normalized } = buildChapterExamPlan(subjectSlug, base, keys);
      out[normalized.join(",")] = {
        questions: blueprint.parts.reduce((n, p) => n + p.count, 0),
        minutes: blueprint.durationMinutes,
        maxScore: blueprintMaxScore(blueprint),
        parts: blueprint.parts.map((p) => [p.key, p.count]),
      };
    } catch {
      // Tổ hợp không sinh được đề: client sẽ không cho bắt đầu.
    }
  }
  return out;
}
