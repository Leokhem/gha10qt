/**
 * Thứ tự câu trong đề: "Dễ → Khó, trộn ngẫu nhiên mọi chương".
 *
 *  1. Chia các câu của MỘT Phần thành 3 nhóm theo `difficulty`
 *     (1 Nhận biết → 2 Thông hiểu → 3 Vận dụng; thiếu độ khó coi như 2).
 *  2. Trong từng nhóm, xáo Fisher–Yates mọi câu (của mọi chương / dạng).
 *  3. Rải lại để hai câu cùng mã dạng không đứng liền nhau nếu có thể (kể cả
 *     ở ranh giới giữa hai nhóm), vẫn giữ tính ngẫu nhiên của bước 2.
 *  4. Nối Nhóm 1 → Nhóm 2 → Nhóm 3: độ khó trong Phần luôn không giảm.
 *
 * Code thuần; nguồn ngẫu nhiên truyền vào nên kết quả tất định theo seed.
 */

export type Difficulty = 1 | 2 | 3;

export const DIFFICULTY_LEVELS: readonly Difficulty[] = [1, 2, 3];

/** Độ khó dùng để xếp đề: giá trị ngoài 1/2/3 (thiếu, null) được coi là Thông hiểu (2). */
export function difficultyOf(value: number | null | undefined): Difficulty {
  return value === 1 || value === 2 || value === 3 ? value : 2;
}

/** Xáo Fisher–Yates (không sửa mảng gốc). */
export function fisherYates<T>(items: readonly T[], random: () => number): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Còn xếp được `counts` (số câu còn lại theo mã dạng) thành dãy không có hai mã
 * giống nhau liền kề, khi phần tử đứng ngay trước mang mã `last` hay không.
 */
function canSpread(counts: Map<string, number>, last: string | null): boolean {
  let total = 0;
  for (const c of counts.values()) total += c;
  for (const [key, c] of counts) {
    const room = total - c + (key === last ? 0 : 1);
    if (c > room) return false;
  }
  return true;
}

/**
 * Giữ thứ tự (đã xáo) càng nhiều càng tốt nhưng tránh hai mã giống nhau liền kề:
 * mỗi bước lấy phần tử ĐẦU TIÊN khác mã vừa đặt mà phần còn lại vẫn rải được.
 */
export function spreadByKey<T>(items: readonly T[], keyOf: (item: T) => string, previous: string | null = null): T[] {
  const rest = items.slice();
  const counts = new Map<string, number>();
  for (const item of rest) counts.set(keyOf(item), (counts.get(keyOf(item)) ?? 0) + 1);
  const out: T[] = [];
  let last = previous;
  while (rest.length > 0) {
    let index = -1;
    let fallback = -1;
    for (let i = 0; i < rest.length; i++) {
      const key = keyOf(rest[i]);
      if (key === last) continue;
      if (fallback < 0) fallback = i;
      counts.set(key, counts.get(key)! - 1);
      const ok = canSpread(counts, key);
      counts.set(key, counts.get(key)! + 1);
      if (ok) {
        index = i;
        break;
      }
    }
    if (index < 0) index = fallback >= 0 ? fallback : 0;
    const [item] = rest.splice(index, 1);
    const key = keyOf(item);
    counts.set(key, counts.get(key)! - 1);
    out.push(item);
    last = key;
  }
  return out;
}

/**
 * Xếp câu của một Phần theo nguyên tắc Dễ → Khó, trộn ngẫu nhiên mọi chương
 * trong từng mức độ khó, tránh hai câu cùng mã dạng đứng liền nhau.
 */
export function orderByDifficulty<T>(
  items: readonly T[],
  info: (item: T) => { key: string; difficulty: number | null | undefined },
  random: () => number,
): T[] {
  const out: T[] = [];
  let last: string | null = null;
  for (const level of DIFFICULTY_LEVELS) {
    const group = items.filter((item) => difficultyOf(info(item).difficulty) === level);
    if (group.length === 0) continue;
    const spread: T[] = spreadByKey(fisherYates(group, random), (item: T) => info(item).key, last);
    out.push(...spread);
    last = info(spread[spread.length - 1]).key;
  }
  return out;
}
