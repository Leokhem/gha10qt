import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import katex from "katex";
import { SUBJECT_CATALOG } from "../../data/subjects";
import { splitMath } from "../math/segments";
import { loadPracticeCatalog } from "../practice/practice";
import { readTheoryLibrary, visibleChapters } from "../theory-data";
import { buildTheoryIndex, searchTheory } from "./search";
import type { TheoryChapter } from "./types";

const LINALG = "dai-so-tuyen-tinh";

const topic = (id: string, title = id) => ({
  id,
  title,
  intuition: "Trực giác",
  core_formulas: [{ label: "Công thức", latex: "a^2", note: "" }],
  how_to_solve: [
    { step: 2, action: "Sau", detail: "" },
    { step: 1, action: "Trước", detail: "" },
  ],
  casio_tip: "MẸO CASIO",
  common_traps: ["Bẫy"],
  worked_example: { problem: "Đề", solution_steps: ["Bước 1: Làm."], final_answer: "Xong" },
});

async function withFiles(files: Record<string, unknown>, run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(path.join(tmpdir(), "theory-"));
  try {
    for (const [name, body] of Object.entries(files)) {
      await writeFile(path.join(dir, name), typeof body === "string" ? body : JSON.stringify(body));
    }
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function* strings(value: unknown, at = ""): Generator<[string, string]> {
  if (typeof value === "string") yield [at, value];
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) yield* strings(v, `${at}.${k}`);
}

describe("data/theory", () => {
  it("mọi file hợp lệ và thuộc môn có trong danh mục", async () => {
    const { bySubject, issues } = await readTheoryLibrary();
    assert.deepEqual(issues, []);
    const slugs = new Set(SUBJECT_CATALOG.map((s) => s.slug));
    for (const slug of bySubject.keys()) assert.ok(slugs.has(slug), `môn lạ: ${slug}`);
    const numbers = bySubject.get(LINALG)?.map((c) => c.chapterNumber) ?? [];
    assert.deepEqual(numbers.slice(0, 4), [1, 2, 3, 4]);
  });

  it("LaTeX: không có ký tự do escape sai, dấu $ đủ cặp, mọi công thức render được", async () => {
    const { bySubject } = await readTheoryLibrary();
    for (const [at, value] of strings(Object.fromEntries(bySubject))) {
      // "\times" viết thiếu một dấu \ trong JSON sẽ thành TAB + "imes".
      assert.doesNotMatch(value, /[\u0000-\u0009\u000b-\u001f]/, `${at}: ký tự điều khiển`);
      for (const seg of splitMath(value)) {
        if (seg.kind === "text") assert.doesNotMatch(seg.value, /[\\$]/, `${at}: LaTeX nằm ngoài $…$`);
        else
          assert.doesNotThrow(
            () => katex.renderToString(seg.value, { displayMode: seg.display, throwOnError: true, strict: "ignore" }),
            `${at}: ${seg.value}`,
          );
      }
    }
  });

  it("chương 1–4 của ĐSTT trỏ đúng Chủ đề 1–4 của phần luyện tập", async () => {
    const theory = (await readTheoryLibrary()).bySubject.get(LINALG) ?? [];
    const practice = await loadPracticeCatalog(LINALG);
    const firstWord = (s = "") => s.split(" ")[0];
    for (const c of theory.filter((x) => !x.isEuclid)) {
      assert.equal(firstWord(practice?.chapters.find((p) => p.key === c.key)?.title), firstWord(c.title), c.title);
    }
  });
});

describe("readTheoryLibrary", () => {
  it("gộp nhiều file theo chapterNumber, tự nhận môn mới, bỏ mẹo Casio", () =>
    withFiles(
      {
        "theory_linalg_a.json": { subject: "linear-algebra", chapters: [{ chapterNumber: 10, title: "Chương 10: Mười", topics: [topic("t10")] }] },
        "theory_linalg_b.json": { subject: "linear-algebra", chapters: [{ chapterNumber: 2, title: "Hai", isEuclid: false, topics: [topic("t2")] }] },
        "theory_linalg_c.json": { subject: "linear-algebra", chapters: [{ chapterNumber: 2, title: "Hai", topics: [topic("t2b")] }] },
        "theory_calculus.json": { subject: "calculus", chapters: [{ chapterNumber: 1, title: "Một", topics: [topic("t1")] }] },
        "ghi-chu.json": "không phải file lý thuyết",
      },
      async (dir) => {
        const { bySubject, issues } = await readTheoryLibrary(dir);
        assert.deepEqual(issues, []);
        assert.deepEqual([...bySubject.keys()].sort(), [LINALG, "giai-tich"].sort());
        const linalg = bySubject.get(LINALG) ?? [];
        assert.deepEqual(
          linalg.map((c) => [c.label, c.title, c.topics.map((t) => t.id)]),
          [
            ["Chương 2", "Hai", ["t2", "t2b"]],
            ["Chương 10", "Mười", ["t10"]],
          ],
        );
        const [first] = linalg[0].topics;
        assert.equal(first.formulas[0].latex, "$$a^2$$");
        assert.deepEqual(first.steps.map((s) => s.action), ["Trước", "Sau"]);
        assert.deepEqual(first.example?.solutionSteps, ["Làm."]);
        assert.doesNotMatch(JSON.stringify(linalg), /casio/i);
      },
    ));

  it("file hỏng hoặc isEuclid sai kiểu bị bỏ qua và báo lỗi, file khác vẫn dùng được", () =>
    withFiles(
      {
        "theory_1.json": "{ hỏng",
        "theory_2.json": { subject: "linear-algebra", chapters: [{ chapterNumber: 5, title: "Euclid", isEuclid: "true", topics: [topic("e")] }] },
        "theory_3.json": { subject: "linear-algebra", chapters: [{ chapterNumber: 1, title: "Một", topics: [topic("t"), topic("t")] }] },
      },
      async (dir) => {
        const { bySubject, issues } = await readTheoryLibrary(dir);
        assert.deepEqual(bySubject.get(LINALG)?.map((c) => c.topics.length), [1]);
        assert.deepEqual(issues.map((i) => i.split(":")[0]), ["theory_1.json", "theory_2.json", "theory_3.json"]);
      },
    ));

  it("chương Euclid chỉ hiện với tài khoản có quyền", () =>
    withFiles(
      {
        "theory_linalg.json": {
          subject: "linear-algebra",
          chapters: [
            { chapterNumber: 5, title: "Chương 5: Không gian Euclid", isEuclid: true, topics: [topic("eu", "Gram – Schmidt")] },
            { chapterNumber: 1, title: "Một", isEuclid: false, topics: [topic("t1")] },
          ],
        },
      },
      async (dir) => {
        const all = (await readTheoryLibrary(dir)).bySubject.get(LINALG) ?? [];
        assert.deepEqual(visibleChapters(all, true).map((c) => c.key), ["1", "5-euclid"]);
        const hidden = visibleChapters(all, false);
        assert.deepEqual(hidden.map((c) => c.key), ["1"]);
        assert.equal(searchTheory(buildTheoryIndex(hidden), "gram")?.size, 0);
        assert.equal(searchTheory(buildTheoryIndex(visibleChapters(all, true)), "gram")?.size, 1);
      },
    ));
});

describe("searchTheory", () => {
  const load = async () => buildTheoryIndex(((await readTheoryLibrary()).bySubject.get(LINALG) ?? []) as TheoryChapter[]);

  it("ô trống → null; không khớp → tập rỗng", async () => {
    const index = await load();
    assert.equal(searchTheory(index, "  "), null);
    assert.equal(searchTheory(index, "zzz")?.size, 0);
  });

  it("tìm được khi gõ không dấu, có dấu, khác thứ tự từ", async () => {
    const index = await load();
    for (const q of ["Cramer", "phuong phap cramer", "Phương pháp CRAMER", "cramer phương pháp"]) {
      assert.ok(searchTheory(index, q)?.has("la-c2-t2"), q);
    }
    assert.ok(searchTheory(index, "cheo hoa")?.has("la-c4-t5"));
    assert.ok(searchTheory(index, "hạng của ma trận")?.has("la-c1-t6"));
  });

  it("ưu tiên bài khớp cả cụm từ", async () => {
    assert.deepEqual([...(searchTheory(await load(), "gia tri rieng") ?? [])], ["la-c4-t4", "la-c4-t5"]);
  });

  it("từ chỉ có trong nội dung vẫn tìm được", async () => {
    assert.ok(searchTheory(await load(), "excel")?.has("la-c1-t1"));
  });
});
