"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  getTrietProgressServerSnapshot,
  getTrietProgressSnapshot,
  subscribeTrietProgress,
  summarizeTrietProgress,
  type TrietProgressSummary,
  type TrietProgressTotals,
} from "@/lib/triet-progress";
import type { TrietProgress } from "@/types/triet";

/**
 * Dữ liệu tiến độ thô trong localStorage, tự cập nhật khi tab này hoặc tab
 * khác ghi. `null` khi render ở server / trước khi hydrate.
 */
export function useTrietProgressState(): TrietProgress | null {
  return useSyncExternalStore(subscribeTrietProgress, getTrietProgressSnapshot, getTrietProgressServerSnapshot);
}

/** Tóm tắt tiến độ theo tab; `null` trước khi hydrate. */
export function useTrietProgress(totals: TrietProgressTotals): TrietProgressSummary | null {
  const progress = useTrietProgressState();
  return useMemo(() => (progress ? summarizeTrietProgress(progress, totals) : null), [progress, totals]);
}
