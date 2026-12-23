/**
 * Tiện ích phía trình duyệt cho Tab 3 (luyện viết Phần 2): đếm từ, bản nháp và
 * kết quả chấm gần nhất trong localStorage.
 *
 * File này không import dữ liệu JSON hay mã gọi AI nên dùng được trong Client
 * Component. `countWords` dùng chung với route chấm để số từ trên giao diện
 * khớp đúng với số từ server dùng khi quyết định `too_short`.
 */
import type { TrietGradeResult } from "@/types/triet";

/** Số từ, tách theo khoảng trắng (đặc tả chấm mục 2). */
export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Ngưỡng độ dài bài luận hiển thị cho sinh viên. */
export const ESSAY_WORDS = {
  /** Dưới mức này server gắn cờ `too_short`. */
  min: 80,
  recommendedMin: 500,
  recommendedMax: 850,
} as const;

export type EssayLengthLevel = "too_short" | "short" | "good" | "long";

export function essayLengthLevel(words: number): EssayLengthLevel {
  if (words < ESSAY_WORDS.min) return "too_short";
  if (words < ESSAY_WORDS.recommendedMin) return "short";
  if (words <= ESSAY_WORDS.recommendedMax) return "good";
  return "long";
}

// ---------------------------------------------------------------------------
// localStorage
// ---------------------------------------------------------------------------

const DRAFT_PREFIX = "triet:essay-draft:v1:";
const RESULT_PREFIX = "triet:essay-result:v1:";
export const ESSAY_LAST_PROBLEM_KEY = "triet:essay-last-problem:v1";
export const ESSAY_TIMER_HIDDEN_KEY = "triet:essay-timer-hidden:v1";

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Hết dung lượng / bị chặn: bỏ qua, bài vẫn còn trên màn hình.
  }
}

function readJson(key: string): Record<string, unknown> | null {
  const raw = readStorage(key);
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    return data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const promptIndexOf = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0);

/** Bản nháp của một vấn đề (mỗi `problemId` một bản). */
export interface EssayDraft {
  text: string;
  promptIndex: number;
  /** ISO 8601. */
  savedAt: string;
}

export function loadEssayDraft(problemId: string): EssayDraft | null {
  const d = readJson(DRAFT_PREFIX + problemId);
  if (!d || typeof d.text !== "string") return null;
  return {
    text: d.text,
    promptIndex: promptIndexOf(d.promptIndex),
    savedAt: typeof d.savedAt === "string" ? d.savedAt : "",
  };
}

/** Lưu bản nháp; văn bản rỗng vẫn lưu để nhớ luận điểm đang chọn. */
export function saveEssayDraft(problemId: string, draft: EssayDraft): void {
  writeStorage(DRAFT_PREFIX + problemId, JSON.stringify(draft));
}

export function clearEssayDraft(problemId: string): void {
  writeStorage(DRAFT_PREFIX + problemId, null);
}

/** Kết quả chấm gần nhất của một vấn đề, để F5 vẫn xem lại được. */
export interface StoredEssayResult {
  result: TrietGradeResult;
  promptIndex: number;
  words: number;
  /** ISO 8601. */
  gradedAt: string;
}

export function loadEssayResult(problemId: string): StoredEssayResult | null {
  const d = readJson(RESULT_PREFIX + problemId);
  if (!d || !d.result || typeof d.result !== "object") return null;
  const r = d.result as Partial<TrietGradeResult>;
  if (typeof r.total_percent !== "number" || typeof r.score_scale_8 !== "number" || !Array.isArray(r.breakdown)) {
    return null;
  }
  return {
    result: d.result as TrietGradeResult,
    promptIndex: promptIndexOf(d.promptIndex),
    words: typeof d.words === "number" ? d.words : 0,
    gradedAt: typeof d.gradedAt === "string" ? d.gradedAt : "",
  };
}

export function saveEssayResult(problemId: string, stored: StoredEssayResult): void {
  writeStorage(RESULT_PREFIX + problemId, JSON.stringify(stored));
}
