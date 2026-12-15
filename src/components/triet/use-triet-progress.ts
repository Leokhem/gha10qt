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

/**
 * Tiến độ ôn Triết đọc từ localStorage, tự cập nhật khi tab này hoặc tab khác
 * ghi dữ liệu. Trả `null` khi render ở server / trước khi hydrate.
 */
export function useTrietProgress(totals: TrietProgressTotals): TrietProgressSummary | null {
  const progress = useSyncExternalStore(
    subscribeTrietProgress,
    getTrietProgressSnapshot,
    getTrietProgressServerSnapshot,
  );
  return useMemo(() => (progress ? summarizeTrietProgress(progress, totals) : null), [progress, totals]);
}
