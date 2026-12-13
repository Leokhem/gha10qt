"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import { formatDuration } from "@/lib/exam/format";

/**
 * Thời gian còn lại (ms), có bù lệch đồng hồ giữa máy sinh viên và server.
 * `initialMs` được tính ở server để lần render đầu khớp nhau (không nhấp nháy).
 */
export function useRemainingMs(expiresAt: string, serverNow: string, initialMs: number): number {
  const [remaining, setRemaining] = useState(initialMs);
  useEffect(() => {
    const offset = new Date(serverNow).getTime() - Date.now();
    const end = new Date(expiresAt).getTime();
    const id = window.setInterval(() => {
      setRemaining(Math.max(0, end - (Date.now() + offset)));
    }, 250);
    return () => window.clearInterval(id);
  }, [expiresAt, serverNow]);
  return remaining;
}

export function Countdown({ remainingMs, totalMs }: { remainingMs: number; totalMs: number }) {
  const minutes = remainingMs / 60_000;
  const tone =
    minutes <= 1
      ? "bg-rose-600 text-white animate-pulse-soft"
      : minutes <= 5
        ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300"
        : "bg-paper text-ink ring-1 ring-line";
  const progress = totalMs > 0 ? Math.min(1, Math.max(0, remainingMs / totalMs)) : 0;

  return (
    <div
      role="timer"
      aria-label={`Thời gian còn lại ${formatDuration(remainingMs)}`}
      className={`relative flex items-center gap-2 overflow-hidden rounded-xl px-3.5 py-2 ${tone}`}
    >
      <Icon name="clock" className="size-[18px] shrink-0" />
      <span className="font-mono text-xl font-semibold tabular-nums">{formatDuration(remainingMs)}</span>
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-0.5 bg-current opacity-40 transition-[width] duration-1000 ease-linear"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}
