/**
 * Tiến độ ôn Triết lưu trong localStorage (chỉ trên trình duyệt).
 *
 * File này không import dữ liệu JSON nên dùng được trong Client Component.
 * Phần tính toán (`parseTrietProgress`, `summarizeTrietProgress`) là hàm thuần,
 * kiểm thử được ngoài trình duyệt.
 */
import {
  TRIET_ANTI_CHEAT_FLAGS,
  TRIET_ESSAY_PASS_PERCENT,
  TRIET_ESSAY_RECENT_LIMIT,
  TRIET_GRADING,
  TRIET_PROGRESS_STORAGE_KEY,
  type TrietAntiCheatFlag,
  type TrietCardCategory,
  type TrietEssayAttempt,
  type TrietEssayProgress,
  type TrietGradeResult,
  type TrietProgress,
} from "@/types/triet";

/** Mẫu số từng phần (lấy từ `TRIET_TOTALS` ở server rồi truyền xuống). */
export interface TrietProgressTotals {
  concepts: number;
  keyTerms: number;
  cloze: number;
  diagrams: number;
  essays: number;
}

export const EMPTY_TRIET_PROGRESS: TrietProgress = Object.freeze({
  version: 1,
  concepts_mastered: [],
  key_terms_mastered: [],
  cloze_correct: [],
  diagrams_mastered: [],
  essays: {},
  updated_at: null,
}) as TrietProgress;

const stringArray = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))] : [];

const isFiniteNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function essayAttempt(v: unknown): TrietEssayAttempt | null {
  if (!v || typeof v !== "object") return null;
  const a = v as Record<string, unknown>;
  if (typeof a.at !== "string" || !isFiniteNumber(a.percent) || !isFiniteNumber(a.score)) return null;
  const flag = TRIET_ANTI_CHEAT_FLAGS.includes(a.anti_cheat_flag as TrietAntiCheatFlag)
    ? (a.anti_cheat_flag as TrietAntiCheatFlag)
    : "none";
  const promptIndex = isFiniteNumber(a.prompt_index) && a.prompt_index >= 0 ? Math.floor(a.prompt_index) : 0;
  return { at: a.at, percent: a.percent, score: a.score, anti_cheat_flag: flag, prompt_index: promptIndex };
}

/** `best_score` thang 8 → phần trăm (cho dữ liệu cũ chưa có `best_percent`). */
const scoreToPercent = (score: number) => (score / TRIET_GRADING.maxScore) * 100;

function essayEntry(v: unknown): TrietEssayProgress | null {
  if (!v || typeof v !== "object") return null;
  const e = v as Record<string, unknown>;
  if (typeof e.attempts !== "number" || typeof e.best_score !== "number" || typeof e.last_attempt_at !== "string") {
    return null;
  }
  const recent = Array.isArray(e.recent)
    ? e.recent
        .map(essayAttempt)
        .filter((a): a is TrietEssayAttempt => a !== null)
        .slice(0, TRIET_ESSAY_RECENT_LIMIT)
    : [];
  return {
    attempts: e.attempts,
    best_score: e.best_score,
    best_percent: isFiniteNumber(e.best_percent) ? e.best_percent : scoreToPercent(e.best_score),
    last_attempt_at: e.last_attempt_at,
    recent,
  };
}

/** Vấn đề đã "hoàn thành" khi lần chấm tốt nhất đạt ≥ 70%. */
export function isEssayPassed(entry: TrietEssayProgress | undefined): boolean {
  return !!entry && entry.attempts > 0 && entry.best_percent >= TRIET_ESSAY_PASS_PERCENT;
}

/** Đọc chuỗi JSON đã lưu; dữ liệu hỏng / sai phiên bản → tiến độ rỗng. */
export function parseTrietProgress(raw: string | null): TrietProgress {
  if (!raw) return EMPTY_TRIET_PROGRESS;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_TRIET_PROGRESS;
  }
  if (!data || typeof data !== "object" || (data as { version?: unknown }).version !== 1) return EMPTY_TRIET_PROGRESS;
  const d = data as Record<string, unknown>;
  const essays: Record<string, TrietEssayProgress> = {};
  if (d.essays && typeof d.essays === "object") {
    for (const [id, v] of Object.entries(d.essays)) {
      const entry = essayEntry(v);
      if (entry) essays[id] = entry;
    }
  }
  return {
    version: 1,
    concepts_mastered: stringArray(d.concepts_mastered),
    key_terms_mastered: stringArray(d.key_terms_mastered),
    cloze_correct: stringArray(d.cloze_correct),
    diagrams_mastered: stringArray(d.diagrams_mastered),
    essays,
    updated_at: typeof d.updated_at === "string" ? d.updated_at : null,
  };
}

export interface TrietSectionProgress {
  done: number;
  total: number;
  /** 0–1 */
  ratio: number;
}

export interface TrietProgressSummary {
  /** Tab 1: thẻ khái niệm + thuật ngữ đã thuộc + câu điền từ đã đúng. */
  concepts: TrietSectionProgress;
  /** Tab 2: sơ đồ đã thuộc. */
  diagrams: TrietSectionProgress;
  /** Tab 3: vấn đề đã đạt ≥ 70% ở lần chấm tốt nhất (sẵn sàng đi thi). */
  essays: TrietSectionProgress;
  /** Số vấn đề đã viết và được chấm ít nhất 1 lần. */
  essaysAttempted: number;
  /** Trung bình 3 tab (mỗi tab nặng như nhau), 0–1. */
  overall: number;
  /** Điểm Phần 2 cao nhất trung bình trên các vấn đề đã viết (thang 8), `null` nếu chưa viết. */
  averageBestScore: number | null;
  updatedAt: string | null;
}

function section(done: number, total: number): TrietSectionProgress {
  const clamped = Math.min(done, total);
  return { done: clamped, total, ratio: total > 0 ? clamped / total : 0 };
}

export function summarizeTrietProgress(p: TrietProgress, totals: TrietProgressTotals): TrietProgressSummary {
  const concepts = section(
    p.concepts_mastered.length + p.key_terms_mastered.length + p.cloze_correct.length,
    totals.concepts + totals.keyTerms + totals.cloze,
  );
  const diagrams = section(p.diagrams_mastered.length, totals.diagrams);
  const essayEntries = Object.values(p.essays).filter((e) => e.attempts > 0);
  const essays = section(essayEntries.filter(isEssayPassed).length, totals.essays);
  const averageBestScore = essayEntries.length
    ? essayEntries.reduce((n, e) => n + e.best_score, 0) / essayEntries.length
    : null;
  return {
    concepts,
    diagrams,
    essays,
    essaysAttempted: essayEntries.length,
    overall: (concepts.ratio + diagrams.ratio + essays.ratio) / 3,
    averageBestScore,
    updatedAt: p.updated_at,
  };
}

// ---------------------------------------------------------------------------
// Truy cập localStorage (dùng với useSyncExternalStore)
// ---------------------------------------------------------------------------

/** Sự kiện báo thay đổi trong cùng tab (sự kiện `storage` chỉ bắn ở tab khác). */
const CHANGE_EVENT = "triet-progress-change";

let cachedRaw: string | null | undefined;
let cachedValue: TrietProgress = EMPTY_TRIET_PROGRESS;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(TRIET_PROGRESS_STORAGE_KEY);
  } catch {
    return null; // Safari private mode, storage bị chặn…
  }
}

/** Snapshot ổn định: chỉ tạo object mới khi chuỗi lưu trữ đổi. */
export function getTrietProgressSnapshot(): TrietProgress {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parseTrietProgress(raw);
  }
  return cachedValue;
}

/** Server không có localStorage: trả `null` để UI hiện trạng thái đang tải. */
export function getTrietProgressServerSnapshot(): null {
  return null;
}

export function subscribeTrietProgress(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === TRIET_PROGRESS_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** Cập nhật tiến độ và báo cho mọi component đang theo dõi. */
export function updateTrietProgress(update: (current: TrietProgress) => TrietProgress): void {
  const next = { ...update(getTrietProgressSnapshot()), version: 1 as const, updated_at: new Date().toISOString() };
  try {
    window.localStorage.setItem(TRIET_PROGRESS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

// ---------------------------------------------------------------------------
// Danh sách "đã thuộc / đã đúng"
// ---------------------------------------------------------------------------

export type TrietProgressList = "concepts_mastered" | "key_terms_mastered" | "diagrams_mastered" | "cloze_correct";

/** Danh sách lưu trạng thái "Đã thuộc" của một loại thẻ. */
export const MASTERY_LIST: Readonly<Record<TrietCardCategory, TrietProgressList>> = {
  part1_concept: "concepts_mastered",
  part2_key_term: "key_terms_mastered",
  part1_diagram: "diagrams_mastered",
};

/** Thêm / bỏ `id` khỏi một danh sách tiến độ (không đổi gì nếu đã đúng trạng thái). */
export function setTrietProgressMember(list: TrietProgressList, id: string, member: boolean): void {
  const current = getTrietProgressSnapshot()[list];
  if (current.includes(id) === member) return;
  updateTrietProgress((p) => ({
    ...p,
    [list]: member ? [...p[list], id] : p[list].filter((x) => x !== id),
  }));
}

// ---------------------------------------------------------------------------
// Lịch sử chấm Phần 2
// ---------------------------------------------------------------------------

/** Ghi một lần chấm: tăng số lần, giữ điểm cao nhất và {@link TRIET_ESSAY_RECENT_LIMIT} lần gần nhất. */
export function recordTrietEssayAttempt(
  problemId: string,
  result: Pick<TrietGradeResult, "total_percent" | "score_scale_8" | "anti_cheat_flag">,
  promptIndex: number,
  at: string = new Date().toISOString(),
): void {
  const attempt: TrietEssayAttempt = {
    at,
    percent: result.total_percent,
    score: result.score_scale_8,
    anti_cheat_flag: result.anti_cheat_flag,
    prompt_index: promptIndex,
  };
  updateTrietProgress((p) => {
    const prev = p.essays[problemId];
    const entry: TrietEssayProgress = {
      attempts: (prev?.attempts ?? 0) + 1,
      best_score: Math.max(prev?.best_score ?? 0, attempt.score),
      best_percent: Math.max(prev?.best_percent ?? 0, attempt.percent),
      last_attempt_at: at,
      recent: [attempt, ...(prev?.recent ?? [])].slice(0, TRIET_ESSAY_RECENT_LIMIT),
    };
    return { ...p, essays: { ...p.essays, [problemId]: entry } };
  });
}

/** Một lần chấm kèm id vấn đề, để gộp lịch sử của mọi vấn đề. */
export interface TrietEssayHistoryItem extends TrietEssayAttempt {
  problemId: string;
}

/** Các lần chấm gần nhất của mọi vấn đề, mới nhất trước. */
export function recentEssayAttempts(p: TrietProgress, limit = 8): TrietEssayHistoryItem[] {
  return Object.entries(p.essays)
    .flatMap(([problemId, e]) => e.recent.map((a) => ({ ...a, problemId })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit);
}
