import { randomBytes, randomInt } from "node:crypto";

/**
 * Bộ sinh số ngẫu nhiên có hạt giống (mulberry32) cho generator: cùng seed →
 * cùng đề. Nhờ vậy đề sinh ra có thể tái tạo (chế độ xem trước, kiểm thử).
 */
export interface Rng {
  /** Số thực trong [0, 1). */
  next(): number;
  /** Số nguyên trong [min, max] (bao gồm hai đầu). */
  int(min: number, max: number): number;
  /** Số nguyên khác 0 trong [min, max]. */
  nonZero(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
  bool(probability?: number): boolean;
  sign(): 1 | -1;
}

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError(`Khoảng số nguyên không hợp lệ [${min}, ${max}]`);
    }
    return min + Math.floor(next() * (max - min + 1));
  };
  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) throw new RangeError("Không thể chọn từ danh sách rỗng");
    return items[Math.floor(next() * items.length)];
  };
  return {
    next,
    int,
    nonZero(min, max) {
      const values: number[] = [];
      for (let v = min; v <= max; v++) if (v !== 0) values.push(v);
      return pick(values);
    },
    pick,
    shuffle<T>(items: readonly T[]): T[] {
      const a = items.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    bool(probability = 0.5) {
      return next() < probability;
    },
    sign() {
      return next() < 0.5 ? -1 : 1;
    },
  };
}

/**
 * Seed ngẫu nhiên 32-bit MỚI cho mỗi lần gọi, lấy từ CSPRNG của Node
 * (`crypto.randomBytes`) — không phụ thuộc thời gian, không dùng chung seed.
 */
export function randomSeed(): number {
  return randomBytes(4).readUInt32BE(0);
}

/** Số nguyên ngẫu nhiên an toàn trong [0, n) (CSPRNG). */
export function randomIndex(n: number): number {
  return randomInt(n);
}

/** UUID v4 hợp lệ sinh tất định từ rng (dùng cho chế độ xem trước / kiểm thử). */
export function uuidFromRng(rng: Rng): string {
  const bytes = Array.from({ length: 16 }, () => Math.floor(rng.next() * 256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
