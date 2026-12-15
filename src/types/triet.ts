/**
 * Kiểu dữ liệu môn Triết học Mác – Lênin.
 *
 * Khớp 1:1 với:
 *  - `data/triet_essays.json`     → {@link TrietEssaysFile}
 *  - `data/triet_flashcards.json` → {@link TrietFlashcardsFile}
 *  - Schema chấm điểm trong `docs/specs/triet_grading_spec.md`
 *    → {@link TrietGradeRequest} (input) và {@link TrietGradeResult} (output).
 *
 * Tên trường giữ nguyên snake_case như file JSON / payload LLM để không phải
 * ánh xạ qua lại. `src/lib/triet-data.ts` kiểm tra dữ liệu bằng zod (strict) lúc
 * nạp module, nên một trường thừa / thiếu trong JSON sẽ báo lỗi ngay.
 */

// ===========================================================================
// Dùng chung
// ===========================================================================

/** Chương của giáo trình (1: Khái luận, 2: Tự nhiên, 3: Xã hội, 4: Nhận thức). */
export const TRIET_CHAPTERS = [1, 2, 3, 4] as const;
export type TrietChapter = (typeof TRIET_CHAPTERS)[number];

// ===========================================================================
// data/triet_essays.json — Phần 2: 9 vấn đề tự luận (8 điểm)
// ===========================================================================

export interface TrietExamFormat {
  /** 75 */
  duration_minutes: number;
  /** "Tự luận đề đóng (không sử dụng tài liệu)" */
  mode: string;
  /** 2 */
  part1_points: number;
  /** 8 */
  part2_points: number;
  /** Yêu cầu bắt buộc của một bài luận Phần 2. */
  part2_requirements: string[];
}

export interface TrietEssaysMeta {
  course: string;
  lecturer: string;
  exam_format: TrietExamFormat;
  /** Số vấn đề có trong file (9). */
  total_problems: number;
  /** Số thứ tự các vấn đề không thi (2, 7, 9, 12). */
  excluded_problems: number[];
}

/** Một luận điểm mẫu để sinh viên vận dụng lý luận đánh giá. */
export interface TrietSamplePrompt {
  /** Luận điểm / quan điểm nêu trong đề. */
  statement: string;
  /** Câu hỏi đầy đủ như trong đề thi. */
  question: string;
  /** Đáp án định hướng: luận điểm đúng / sai và vì sao. Chỉ dùng để chấm. */
  evaluation_hint: string;
}

/** Một mục trong thang chấm của một vấn đề. Tổng `weight` của một vấn đề = 100. */
export interface TrietRubricItem {
  /** Ví dụ "khai_niem_ket_cau", "y_nghia_ppl", "danh_gia_luan_diem". */
  id: string;
  name: string;
  /** Trọng số phần trăm của mục (0–100). */
  weight: number;
  required_points: string[];
  keywords: string[];
}

/** Id mục rubric luôn có ở cuối mọi vấn đề (vận dụng đánh giá luận điểm). */
export const TRIET_EVALUATION_RUBRIC_ID = "danh_gia_luan_diem";

export interface TrietEssayProblem {
  /** "vd-01", "vd-03", … */
  id: string;
  /** Số thứ tự vấn đề trong đề cương (1, 3, 4, 5, 6, 8, 10, 11, 13). */
  number: number;
  chapter: TrietChapter;
  /** "Chương 2: Triết học về tự nhiên" */
  chapter_name: string;
  title: string;
  sample_prompts: TrietSamplePrompt[];
  rubric: TrietRubricItem[];
  /** Dàn ý ngắn, mỗi dòng một ý lớn (phân tách bằng "\n"). */
  model_outline: string;
  /** Bài luận mẫu đầy đủ (đoạn văn phân tách bằng "\n\n"). */
  sample_essay: string;
}

export interface TrietEssaysFile {
  meta: TrietEssaysMeta;
  problems: TrietEssayProblem[];
}

// ===========================================================================
// data/triet_flashcards.json — thẻ ôn tập + ngân hàng điền từ
// ===========================================================================

export const TRIET_CARD_CATEGORIES = ["part1_concept", "part1_diagram", "part2_key_term"] as const;
export type TrietCardCategory = (typeof TRIET_CARD_CATEGORIES)[number];

export interface TrietFlashcardsCounts {
  part1_concept: number;
  part1_diagram: number;
  part2_key_term: number;
  total: number;
  cloze_bank_count: number;
}

export interface TrietFlashcardsMeta {
  course: string;
  lecturer: string;
  /** Lưu ý trình bày Phần 1 của giảng viên. */
  part1_notes: string[];
  counts: TrietFlashcardsCounts;
}

/**
 * Câu điền từ. `prompt` chứa chỗ trống dạng `[___1___]`, `[___2___]`, …;
 * `answers[i]` là đáp án của chỗ trống số `i + 1`.
 */
export interface TrietCloze {
  prompt: string;
  answers: string[];
}

interface TrietCardBase {
  /** "p1-kn-01", "p1-sd-01", "p2-kt-01", … */
  id: string;
  /** Thứ tự hiển thị trong cùng `category` (bắt đầu từ 1). */
  order: number;
  chapter: TrietChapter;
  front: string;
  /** Nội dung mặt sau; xuống dòng bằng "\n", gạch đầu dòng "•". */
  back: string;
  key_terms: string[];
}

/** Phần 1 — Khái niệm (13 thẻ): luôn có câu điền từ và mẹo làm bài. */
export interface TrietConceptCard extends TrietCardBase {
  category: "part1_concept";
  cloze: TrietCloze;
  exam_tip: string;
}

/** Phần 1 — Sơ đồ tổng quan (8 thẻ): `back` là cây ASCII, kèm mã Mermaid. */
export interface TrietDiagramCard extends TrietCardBase {
  category: "part1_diagram";
  exam_tip: string;
  /** Mã Mermaid (`flowchart LR …`). */
  mermaid_code: string;
}

/** Phần 2 — Thuật ngữ then chốt (14 thẻ) để viết bài luận. */
export interface TrietKeyTermCard extends TrietCardBase {
  category: "part2_key_term";
}

/** Thẻ ôn tập, phân biệt theo `category`. */
export type TrietCard = TrietConceptCard | TrietDiagramCard | TrietKeyTermCard;

export type TrietCardOf<C extends TrietCardCategory> = Extract<TrietCard, { category: C }>;

export const TRIET_CLOZE_DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type TrietClozeDifficulty = (typeof TRIET_CLOZE_DIFFICULTIES)[number];

/** Một câu trong ngân hàng điền từ (45 câu). */
export interface TrietClozeBankItem extends TrietCloze {
  /** "clz-01", … */
  id: string;
  /** Thẻ gốc (`TrietCard.id`) mà câu này trích từ. */
  source_card_id: string;
  chapter: TrietChapter;
  difficulty: TrietClozeDifficulty;
  /**
   * Cách viết khác được chấp nhận: `acceptable_variants[i]` ứng với
   * `answers[i]` (có thể là mảng rỗng).
   */
  acceptable_variants: string[][];
}

export interface TrietFlashcardsFile {
  meta: TrietFlashcardsMeta;
  cards: TrietCard[];
  cloze_bank: TrietClozeBankItem[];
}

// ===========================================================================
// docs/specs/triet_grading_spec.md — API /api/triet/grade
// ===========================================================================

/** Rubric gửi cho mô hình chấm: đúng 5 trường của {@link TrietRubricItem}. */
export type TrietGradeRubricItem = Pick<TrietRubricItem, "id" | "name" | "weight" | "required_points" | "keywords">;

/** Payload truyền vào user message (mục 1.1 của đặc tả). */
export interface TrietGradeRequest {
  problem_title: string;
  statement: string;
  rubric: TrietGradeRubricItem[];
  evaluation_hint: string;
  student_answer: string;
}

/** Cờ chống gian lận, theo thứ tự ưu tiên kiểm tra. */
export const TRIET_ANTI_CHEAT_FLAGS = ["none", "copied_prompt", "off_topic", "too_short"] as const;
export type TrietAntiCheatFlag = (typeof TRIET_ANTI_CHEAT_FLAGS)[number];

export interface TrietGradeBreakdownItem {
  /** Khớp chính xác `rubric[i].id`. */
  rubric_id: string;
  /** `0 <= earned_weight <= max_weight`, tối đa 1 chữ số thập phân. */
  earned_weight: number;
  /** Khớp chính xác `rubric[i].weight`. */
  max_weight: number;
  /** Chỉ gồm từ khóa có trong `rubric[i].keywords`. */
  matched_keywords: string[];
  /** Ý trong `required_points` bị bỏ sót / sai; `[]` nếu đạt trọn. */
  missing_points: string[];
  /** 1–2 câu giải thích mức điểm. */
  comment: string;
}

/** JSON mô hình chấm trả về (mục 1.2 của đặc tả). */
export interface TrietGradeResult {
  /** Bằng đúng tổng `breakdown[].earned_weight` (0–100). */
  total_percent: number;
  /** `Math.round((total_percent / 100) * 8 * 4) / 4`. */
  score_scale_8: number;
  anti_cheat_flag: TrietAntiCheatFlag;
  /** Cùng số phần tử và thứ tự với `rubric`. */
  breakdown: TrietGradeBreakdownItem[];
  /** 2–3 câu tổng kết. */
  overall_feedback: string;
  /** 1 gợi ý hành động cụ thể cho lần viết sau. */
  next_step_tip: string;
}

/** Hằng số của thang chấm (đặc tả mục 2 & 3). */
export const TRIET_GRADING = {
  /** Điểm tối đa Phần 2. */
  maxScore: 8,
  /** `score_scale_8` làm tròn tới bậc 0.25. */
  scoreStep: 0.25,
  /** Dưới số từ này → `too_short`. */
  minWords: 80,
  /** Trần `total_percent` khi `anti_cheat_flag !== "none"`. */
  flaggedMaxPercent: 10,
  /** Trần `score_scale_8` khi `anti_cheat_flag !== "none"`. */
  flaggedMaxScore: 0.75,
} as const;

// ===========================================================================
// Tiến độ ôn tập (localStorage)
// ===========================================================================

/** Khóa localStorage lưu tiến độ ôn Triết. */
export const TRIET_PROGRESS_STORAGE_KEY = "triet:progress:v1";

/** Một lần chấm bài Phần 2 (lưu gọn để hiện lịch sử). */
export interface TrietEssayAttempt {
  /** ISO 8601. */
  at: string;
  /** `total_percent` (0–100). */
  percent: number;
  /** `score_scale_8`. */
  score: number;
  anti_cheat_flag: TrietAntiCheatFlag;
  /** Vị trí luận điểm trong `sample_prompts` (bắt đầu từ 0). */
  prompt_index: number;
}

/** Ngưỡng `total_percent` để coi một vấn đề là đã "hoàn thành". */
export const TRIET_ESSAY_PASS_PERCENT = 70;

/** Số lần chấm gần nhất giữ lại cho mỗi vấn đề. */
export const TRIET_ESSAY_RECENT_LIMIT = 5;

/** Lần chấm tốt nhất của một vấn đề Phần 2. */
export interface TrietEssayProgress {
  attempts: number;
  /** Điểm cao nhất trên thang 8. */
  best_score: number;
  /**
   * `total_percent` cao nhất (0–100). Dữ liệu cũ thiếu trường này → suy ra từ
   * `best_score / 8`.
   */
  best_percent: number;
  /** ISO 8601. */
  last_attempt_at: string;
  /** Các lần chấm gần nhất, mới nhất trước (tối đa {@link TRIET_ESSAY_RECENT_LIMIT}). */
  recent: TrietEssayAttempt[];
}

/** Dữ liệu tiến độ lưu trong localStorage (phiên bản 1). */
export interface TrietProgress {
  version: 1;
  /** Id thẻ `part1_concept` đã thuộc. */
  concepts_mastered: string[];
  /** Id thẻ `part2_key_term` đã thuộc (thiếu trong dữ liệu cũ → `[]`). */
  key_terms_mastered: string[];
  /** Id câu `cloze_bank` đã điền đúng hết. */
  cloze_correct: string[];
  /** Id thẻ `part1_diagram` đã thuộc. */
  diagrams_mastered: string[];
  /** Theo `TrietEssayProblem.id`. */
  essays: Record<string, TrietEssayProgress>;
  /** ISO 8601, `null` nếu chưa ôn lần nào. */
  updated_at: string | null;
}
