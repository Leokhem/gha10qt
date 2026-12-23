/** Tìm kiếm bài lý thuyết ngay trên trình duyệt: không cần gõ dấu, có dấu thì ưu tiên khớp đúng dấu. */
import type { TheoryChapter } from "./types";

/** Chữ thường, bỏ ký hiệu LaTeX và dấu câu, các từ cách nhau đúng một dấu cách (có đệm hai đầu). */
function words(source: string): string {
  const cleaned = source
    .normalize("NFC")
    .toLowerCase()
    .replace(/\\(begin|end)\{[^}]*\}/g, " ")
    .replace(/\\(operatorname|text|mathbb|frac|quad|cdot|dots)\b/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  return ` ${cleaned} `;
}

const unaccent = (s: string) => s.normalize("NFD").replace(/\p{M}+/gu, "").replaceAll("đ", "d");

interface Entry {
  id: string;
  /** Tên bài, tên chương, tên công thức, tên các bước giải. */
  keywords: string;
  /** Toàn bộ phần chữ của bài. */
  content: string;
}

export type TheorySearchIndex = { accented: Entry[]; plain: Entry[] };

export function buildTheoryIndex(chapters: readonly TheoryChapter[]): TheorySearchIndex {
  const accented = chapters.flatMap((chapter) =>
    chapter.topics.map((t) => ({
      id: t.id,
      keywords: words(
        [t.title, chapter.label, chapter.title, ...t.formulas.map((f) => f.label), ...t.steps.map((s) => s.action)].join(" | "),
      ),
      content: words(
        [t.intuition, ...t.formulas.map((f) => f.note), ...t.steps.map((s) => s.detail), ...t.traps, t.example?.problem ?? ""].join(
          " | ",
        ),
      ),
    })),
  );
  const plain = accented.map((e) => ({ id: e.id, keywords: unaccent(e.keywords), content: unaccent(e.content) }));
  return { accented, plain };
}

/** Khớp theo đầu từ: cả cụm trong từ khóa → đủ các từ trong từ khóa → cả cụm trong nội dung bài. */
function match(entries: readonly Entry[], query: string): string[] {
  const phrase = query.trimEnd();
  const tokens = query.trim().split(" ");
  const tiers: ((e: Entry) => boolean)[] = [
    (e) => e.keywords.includes(phrase),
    (e) => tokens.every((t) => e.keywords.includes(` ${t}`)),
    (e) => e.content.includes(phrase),
  ];
  for (const tier of tiers) {
    const found = entries.filter(tier);
    if (found.length > 0) return found.map((e) => e.id);
  }
  return [];
}

/** Tập id bài khớp; null nếu ô tìm kiếm trống. */
export function searchTheory(index: TheorySearchIndex, rawQuery: string): ReadonlySet<string> | null {
  const query = words(rawQuery);
  if (query.trim() === "") return null;
  const plainQuery = unaccent(query);
  if (plainQuery !== query) {
    const exact = match(index.accented, query);
    if (exact.length > 0) return new Set(exact);
  }
  return new Set(match(index.plain, plainQuery));
}
