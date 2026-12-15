/**
 * Giới hạn tần suất đơn giản trong bộ nhớ: tối đa N lượt/ngày (theo giờ Việt
 * Nam) + thời gian chờ giữa 2 lượt.
 *
 * Lưu ý: trạng thái nằm trong RAM của từng tiến trình server. Đủ cho `next dev`
 * / một máy chủ Node; nếu deploy serverless nhiều instance, mỗi instance đếm
 * riêng → chuyển sang bảng Supabase/Redis khi cần giới hạn tuyệt đối.
 */

export interface RateLimitOptions {
  dailyLimit: number;
  cooldownMs: number;
  /** Lệch múi giờ (phút) để tính "ngày". Mặc định +420 (UTC+7, không có giờ mùa hè). */
  utcOffsetMinutes?: number;
  now?: () => number;
}

export type RateLimitDecision =
  | { ok: true; remaining: number; release: () => void }
  | { ok: false; reason: "cooldown" | "daily"; retryAfterSec: number };

interface Entry {
  day: number;
  count: number;
  lastAt: number;
}

const DAY_MS = 86_400_000;
const MAX_ENTRIES = 10_000;

export function createRateLimiter(options: RateLimitOptions) {
  const now = options.now ?? Date.now;
  const offsetMs = (options.utcOffsetMinutes ?? 420) * 60_000;
  const entries = new Map<string, Entry>();
  const dayOf = (t: number) => Math.floor((t + offsetMs) / DAY_MS);

  function prune(today: number) {
    if (entries.size < MAX_ENTRIES) return;
    for (const [key, e] of entries) if (e.day !== today) entries.delete(key);
  }

  return {
    /**
     * Kiểm tra và giữ chỗ một lượt (đồng bộ nên không bị đua giữa 2 request).
     * Gọi `release()` nếu lượt đó thất bại phía AI để hoàn lại lượt trong ngày
     * (cooldown vẫn giữ).
     */
    reserve(key: string): RateLimitDecision {
      const t = now();
      const today = dayOf(t);
      const entry = entries.get(key);
      const current = entry && entry.day === today ? entry : { day: today, count: 0, lastAt: entry?.lastAt ?? 0 };

      const waitMs = current.lastAt + options.cooldownMs - t;
      if (waitMs > 0) return { ok: false, reason: "cooldown", retryAfterSec: Math.ceil(waitMs / 1000) };
      if (current.count >= options.dailyLimit) {
        const nextDayAt = (today + 1) * DAY_MS - offsetMs;
        return { ok: false, reason: "daily", retryAfterSec: Math.ceil((nextDayAt - t) / 1000) };
      }

      prune(today);
      const updated = { day: today, count: current.count + 1, lastAt: t };
      entries.set(key, updated);
      let released = false;
      return {
        ok: true,
        remaining: options.dailyLimit - updated.count,
        release() {
          if (released) return;
          released = true;
          const e = entries.get(key);
          if (e && e.day === today && e.count > 0) e.count -= 1;
        },
      };
    },
  };
}

export type RateLimiter = ReturnType<typeof createRateLimiter>;
