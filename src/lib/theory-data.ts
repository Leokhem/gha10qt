/**
 * Nạp phần Lý thuyết từ `data/theory/theory_*.json`.
 *
 * Thả thêm file vào thư mục là web tự nhận, không phải sửa code:
 *  - trường `subject` của file quyết định môn (mã trong SUBJECT_ALIASES hoặc chính slug của môn);
 *  - chương được gộp từ mọi file rồi xếp theo `chapterNumber`; hai file cùng khai báo một chương
 *    thì các bài được nối lại;
 *  - file hỏng bị bỏ qua và ghi log, không làm sập trang (`npm test` sẽ báo lỗi).
 *
 * Chỉ dùng ở server. Hàm ở đây KHÔNG kiểm tra quyền: trang web phải gọi `getTheory`
 * trong `src/lib/data/theory.ts`.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { LINALG_SLUG } from "./exam/linalg-options";
import type { TheoryChapter, TheoryTopic } from "./theory/types";

export const THEORY_DIR = path.join(process.cwd(), "data", "theory");

const FILE_PATTERN = /^theory_.+\.json$/i;

/** Giá trị `subject` trong file → slug môn. Giá trị khác được hiểu là chính slug. */
const SUBJECT_ALIASES: Readonly<Record<string, string>> = {
  "linear-algebra": LINALG_SLUG,
  linalg: LINALG_SLUG,
  calculus: "giai-tich",
};

// ---------------------------------------------------------------------------
// Schema của file (trường lạ như `casio_tip` bị zod loại bỏ nên không xuống client)
// ---------------------------------------------------------------------------

const text = z.string().trim();
const required = text.min(1);

const topicSchema = z
  .object({
    id: required,
    title: required,
    intuition: text.default(""),
    core_formulas: z.array(z.object({ label: required, latex: required, note: text.default("") })).default([]),
    how_to_solve: z.array(z.object({ step: z.number(), action: required, detail: text.default("") })).default([]),
    common_traps: z.array(required).default([]),
    worked_example: z
      .object({ problem: required, solution_steps: z.array(required).min(1), final_answer: required })
      .nullish(),
  })
  .transform(
    (t): TheoryTopic => ({
      id: t.id,
      title: t.title,
      intuition: t.intuition,
      formulas: t.core_formulas.map((f) => ({ ...f, latex: f.latex.includes("$") ? f.latex : `$$${f.latex}$$` })),
      steps: t.how_to_solve
        .toSorted((a, b) => a.step - b.step)
        .map(({ action, detail }) => ({ action, detail })),
      traps: t.common_traps,
      example: t.worked_example
        ? {
            problem: t.worked_example.problem,
            // Giao diện tự đánh số nên bỏ tiền tố "Bước 1:" có sẵn trong file.
            solutionSteps: t.worked_example.solution_steps.map((s) => s.replace(/^Bước\s+\d+\s*[:.]\s*/i, "")),
            finalAnswer: t.worked_example.final_answer,
          }
        : null,
    }),
  );

const chapterSchema = z
  .object({
    chapterNumber: z.number(),
    title: required,
    isEuclid: z.boolean().default(false),
    topics: z.array(topicSchema).min(1),
  })
  .transform((c): TheoryChapter => {
    const named = /^(Chương\s+[\dIVX]+)\s*[:.–-]\s*(.+)$/i.exec(c.title);
    return {
      key: c.isEuclid ? `${c.chapterNumber}-euclid` : String(c.chapterNumber),
      chapterNumber: c.chapterNumber,
      label: named?.[1] ?? `Chương ${c.chapterNumber}`,
      title: named?.[2] ?? c.title,
      isEuclid: c.isEuclid,
      topics: c.topics,
    };
  });

const fileSchema = z.object({ subject: required, chapters: z.array(chapterSchema).min(1) });

// ---------------------------------------------------------------------------
// Đọc & gộp
// ---------------------------------------------------------------------------

export interface TheoryLibrary {
  /** slug môn → các chương theo thứ tự `chapterNumber` (gồm cả chương Euclid). */
  bySubject: ReadonlyMap<string, TheoryChapter[]>;
  /** Lỗi dữ liệu, mỗi dòng kèm tên file. */
  issues: string[];
}

export function subjectSlugOf(subject: string): string {
  const key = subject.toLowerCase().replaceAll("_", "-");
  return SUBJECT_ALIASES[key] ?? key;
}

/**
 * Đọc mọi file lý thuyết trong `dir`. Không ném lỗi: vấn đề nằm trong `issues`.
 *
 * `turbopackIgnore`: không để Turbopack đoán đường dẫn (nó sẽ gói cả dự án vào bản build);
 * các file cần dùng được khai báo ở `outputFileTracingIncludes` trong next.config.ts.
 */
export async function readTheoryLibrary(dir: string = THEORY_DIR): Promise<TheoryLibrary> {
  const issues: string[] = [];
  const bySubject = new Map<string, TheoryChapter[]>();
  const seenTopics = new Set<string>();

  let files: string[];
  try {
    files = (await readdir(/* turbopackIgnore: true */ dir)).filter((f) => FILE_PATTERN.test(f));
  } catch (error) {
    return { bySubject, issues: [`${dir}: ${error instanceof Error ? error.message : String(error)}`] };
  }
  files.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

  for (const file of files) {
    let parsed;
    try {
      const filePath = `${dir}/${file}`;
      const raw = await readFile(/* turbopackIgnore: true */ filePath, "utf8");
      parsed = fileSchema.safeParse(JSON.parse(raw.replace(/^\uFEFF/, "")));
    } catch (error) {
      issues.push(`${file}: ${error instanceof Error ? error.message : String(error)}`);
      continue;
    }
    if (!parsed.success) {
      issues.push(...parsed.error.issues.map((i) => `${file}: ${i.path.join(".")}: ${i.message}`));
      continue;
    }

    const slug = subjectSlugOf(parsed.data.subject);
    const chapters = bySubject.get(slug) ?? [];
    bySubject.set(slug, chapters);
    for (const chapter of parsed.data.chapters) {
      const topics = chapter.topics.filter((topic) => {
        const id = `${slug}/${topic.id}`;
        if (seenTopics.has(id)) {
          issues.push(`${file}: trùng id bài học "${topic.id}"`);
          return false;
        }
        seenTopics.add(id);
        return true;
      });
      const existing = chapters.find((c) => c.key === chapter.key);
      if (existing) existing.topics.push(...topics);
      else if (topics.length > 0) chapters.push({ ...chapter, topics });
    }
  }

  for (const chapters of bySubject.values()) {
    chapters.sort((a, b) => a.chapterNumber - b.chapterNumber || Number(a.isEuclid) - Number(b.isEuclid));
  }
  return { bySubject, issues };
}

let cached: Promise<TheoryLibrary> | undefined;

/** Production đọc đĩa một lần; khi phát triển đọc lại mỗi request để thấy ngay file vừa thêm. */
async function library(): Promise<TheoryLibrary> {
  if (cached) return cached;
  const loading = readTheoryLibrary().then((result) => {
    for (const issue of result.issues) console.error("[theory]", issue);
    return result;
  });
  if (process.env.NODE_ENV === "production") cached = loading;
  return loading;
}

/** Mọi chương lý thuyết của môn, CHƯA lọc theo quyền; [] nếu môn chưa có lý thuyết. */
export async function loadTheoryChapters(subjectSlug: string): Promise<TheoryChapter[]> {
  return (await library()).bySubject.get(subjectSlug) ?? [];
}

/** Bỏ chương `isEuclid` nếu tài khoản không có quyền (`include_euclid`). */
export function visibleChapters(chapters: readonly TheoryChapter[], euclidAllowed: boolean): TheoryChapter[] {
  return chapters.filter((c) => euclidAllowed || !c.isEuclid);
}
