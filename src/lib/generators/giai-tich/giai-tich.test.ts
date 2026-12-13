/**
 * Kiểm thử 24 dạng generator môn Giải tích: mỗi dạng chạy 100 vòng (2.400 câu).
 * Mỗi câu phải: không chứa NaN / Infinity / undefined, có 4 phương án đôi một khác
 * nhau, answer_key hợp lệ theo schema zod, và mọi công thức render được bằng KaTeX
 * (throwOnError: true).
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import katex from "katex";
import { splitMath } from "../../math/segments";
import { toQuestionColumns } from "../../questions/mapper";
import { mcqContentSchema, mcqKeySchema } from "../../schemas";
import { OPTION_KEYS, type UnifiedQuestion } from "../../types/question";
import { createRng, uuidFromRng } from "../random";
import { assertValidQuestion, normalizeOption, questionTexts } from "../validate";
import { GIAI_TICH_GENERATORS, GIAI_TICH_PLAN, GIAI_TICH_SUITE } from "./index";

const ROUNDS = 100;
const BAD_TOKEN = /NaN|Infinity|undefined|\[object /;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Seed ổn định theo mã dạng + vòng → lỗi luôn tái hiện được. */
function seedFor(id: string, round: number): number {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) + round * 0x9e3779b1) >>> 0;
}

function assertRenders(text: string, where: string) {
  for (const seg of splitMath(text)) {
    if (seg.kind === "math") {
      assert.doesNotThrow(
        () => katex.renderToString(seg.value, { throwOnError: true, strict: "error", displayMode: seg.display }),
        `${where}: KaTeX lỗi ở «${seg.value}»`,
      );
    } else {
      // Lệnh LaTeX lọt ra ngoài $...$ sẽ hiện nguyên văn trên màn hình.
      assert.doesNotMatch(seg.value, /[\\$]/, `${where}: đoạn chữ chứa \\ hoặc $ «${seg.value.slice(0, 80)}»`);
    }
  }
}

function checkQuestion(q: UnifiedQuestion, where: string) {
  assert.equal(q.type, "mcq", where);
  if (q.type !== "mcq") return;
  assert.match(q.id, UUID_V4, `${where}: id không phải UUID v4`);
  assert.equal(q.subjectSlug, "giai-tich");
  assert.ok(q.difficulty === 1 || q.difficulty === 2 || q.difficulty === 3, `${where}: độ khó ${q.difficulty}`);

  for (const text of questionTexts(q)) {
    assert.doesNotMatch(text, BAD_TOKEN, `${where}: chứa giá trị lỗi «${text.slice(0, 120)}»`);
    assertRenders(text, where);
  }

  // 4 phương án A/B/C/D đôi một khác nhau (so sau khi chuẩn hóa khoảng trắng, \dfrac/\frac…).
  const normalized = OPTION_KEYS.map((k) => normalizeOption(q.options[k]));
  assert.equal(new Set(normalized).size, 4, `${where}: phương án trùng nhau ${JSON.stringify(q.options)}`);
  for (const k of OPTION_KEYS) assert.ok(q.options[k].trim().length > 0, `${where}: phương án ${k} rỗng`);

  // answer_key hợp lệ theo schema zod và trỏ tới một phương án có thật.
  const cols = toQuestionColumns(q);
  const key = mcqKeySchema.parse(cols.answer_key);
  assert.ok(OPTION_KEYS.includes(key.correct), `${where}: đáp án ${key.correct}`);
  mcqContentSchema.parse(cols.content);

  // Lời giải từng bước bằng LaTeX.
  assert.ok((q.solution ?? "").trim().length >= 20, `${where}: lời giải quá ngắn`);
  assert.match(q.solution ?? "", /\$/, `${where}: lời giải không có công thức`);

  // Kiểm tra tổng hợp (UUID, NaN, trùng phương án, vòng zod) dùng chung với engine.
  assertValidQuestion(q);
}

describe("Ma trận đề Giải tích", () => {
  it("đủ 24 dạng, 40 câu, chia 14 – 10 – 8 – 8 theo chương", () => {
    assert.equal(GIAI_TICH_GENERATORS.length, 24);
    assert.equal(new Set(GIAI_TICH_GENERATORS.map((g) => g.id)).size, 24, "mã dạng bị trùng");
    const total = GIAI_TICH_PLAN.reduce((n, p) => n + p.count, 0);
    assert.equal(total, 40);
    const byChapter = [1, 2, 3, 4].map((c) =>
      GIAI_TICH_PLAN.filter((p) => p.generator.code.startsWith(`${c}.`)).reduce((n, p) => n + p.count, 0),
    );
    assert.deepEqual(byChapter, [14, 10, 8, 8]);
    assert.deepEqual(GIAI_TICH_SUITE.plans.mcq, GIAI_TICH_PLAN);
  });

  it("đã bỏ Dạng 1.9 và Dạng 1.8 có đúng 2 câu", () => {
    assert.equal(GIAI_TICH_GENERATORS.some((g) => g.code === "1.9"), false);
    const d18 = GIAI_TICH_PLAN.find((p) => p.generator.code === "1.8");
    assert.equal(d18?.count, 2);
  });

  it("Dạng 1.8 sinh 1 câu đổi biến và 1 câu tích phân từng phần", () => {
    const d18 = GIAI_TICH_PLAN.find((p) => p.generator.code === "1.8")!.generator;
    const rng = createRng(18);
    const [a, b] = [0, 1].map((slot) => d18.generate({ rng, slot, id: uuidFromRng(rng), subjectSlug: "giai-tich" }));
    assert.match(a.solution ?? "", /Đặt/);
    assert.match(b.solution ?? "", /từng phần/);
  });
});

describe(`24 dạng Giải tích × ${ROUNDS} vòng`, () => {
  for (const generator of GIAI_TICH_GENERATORS) {
    it(`${generator.id} — ${generator.title}`, () => {
      for (let round = 0; round < ROUNDS; round++) {
        const seed = seedFor(generator.id, round);
        const rng = createRng(seed);
        // Luân phiên slot 0/1/2 để phủ mọi biến thể của dạng.
        const slot = round % 3;
        const where = `${generator.id} seed=${seed} slot=${slot}`;
        const question = generator.generate({ rng, slot, id: uuidFromRng(rng), subjectSlug: "giai-tich" });
        checkQuestion(question, where);
      }
    });
  }
});
