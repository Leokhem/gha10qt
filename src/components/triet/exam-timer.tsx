"use client";

import { useEffect, useState } from "react";
import { Icon, buttonClass } from "@/components/ui";

/** "75:00", "4:05". */
function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Đồng hồ đếm ngược thời gian làm bài. Tính theo mốc kết thúc (không cộng dồn
 * từng giây) nên không bị trôi khi tab chạy nền.
 */
export function ExamTimer({
  minutes,
  hidden,
  onHiddenChange,
}: {
  minutes: number;
  hidden: boolean;
  onHiddenChange: (hidden: boolean) => void;
}) {
  const durationMs = minutes * 60_000;
  /** Thời gian còn lại lúc dừng (khi không chạy). */
  const [pausedRemaining, setPausedRemaining] = useState(durationMs);
  /** Mốc kết thúc (epoch ms) khi đang chạy. */
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  const running = endAt !== null;
  const remaining = running ? Math.max(0, endAt - now) : pausedRemaining;
  const finished = remaining <= 0;

  useEffect(() => {
    if (endAt === null) return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= endAt) {
        setEndAt(null);
        setPausedRemaining(0);
      }
    };
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [endAt]);

  const start = () => {
    if (finished) return;
    const t = Date.now();
    setNow(t);
    setEndAt(t + pausedRemaining);
  };
  const pause = () => {
    if (endAt === null) return;
    setPausedRemaining(Math.max(0, endAt - Date.now()));
    setEndAt(null);
  };
  const reset = () => {
    setEndAt(null);
    setPausedRemaining(durationMs);
  };
  const hide = () => {
    pause();
    onHiddenChange(true);
  };

  if (hidden) {
    return (
      <button type="button" onClick={() => onHiddenChange(false)} className={buttonClass("ghost", "sm")}>
        <Icon name="clock" className="size-4" /> Hiện đồng hồ {minutes} phút
      </button>
    );
  }

  const ratio = remaining / durationMs;
  const tone = finished
    ? "text-rose-600"
    : remaining <= 5 * 60_000
      ? "text-rose-600"
      : remaining <= 15 * 60_000
        ? "text-amber-700"
        : "text-ink";
  const barTone = remaining <= 5 * 60_000 ? "bg-rose-500" : remaining <= 15 * 60_000 ? "bg-amber-500" : "bg-brand";

  return (
    <div className="rounded-xl border border-line bg-paper px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <Icon name="clock" className={`size-4 self-center ${tone}`} />
          <span
            className={`font-serif text-3xl font-semibold tabular-nums ${tone}`}
            role="timer"
            aria-label={`Thời gian còn lại ${formatClock(remaining)}`}
          >
            {formatClock(remaining)}
          </span>
          <span className="text-xs text-ink-soft">
            {finished ? "Hết giờ!" : running ? "đang chạy" : pausedRemaining === durationMs ? `/ ${minutes} phút` : "đã tạm dừng"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {running ? (
            <button type="button" onClick={pause} className={buttonClass("secondary", "sm")}>
              <Icon name="pause" className="size-4" /> Tạm dừng
            </button>
          ) : (
            <button type="button" onClick={start} disabled={finished} className={buttonClass("primary", "sm")}>
              <Icon name="play" className="size-4" /> {pausedRemaining === durationMs ? "Bắt đầu" : "Tiếp tục"}
            </button>
          )}
          <button type="button" onClick={reset} className={buttonClass("ghost", "sm")}>
            <Icon name="rotate" className="size-4" /> Đặt lại
          </button>
          <button type="button" onClick={hide} className={buttonClass("ghost", "sm")} title="Ẩn đồng hồ, chỉ luyện viết">
            <Icon name="eyeOff" className="size-4" /> Ẩn
          </button>
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep" aria-hidden>
        <div className={`h-full rounded-full transition-[width] duration-300 ${barTone}`} style={{ width: `${ratio * 100}%` }} />
      </div>
      {finished && (
        <p className="mt-2 text-xs font-semibold text-rose-600">
          Đã hết {minutes} phút. Bạn vẫn có thể nộp bài để chấm, nhưng hãy tập viết gọn trong thời gian thi.
        </p>
      )}
    </div>
  );
}
