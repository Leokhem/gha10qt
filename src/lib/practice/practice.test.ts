/**
 * Chế độ Luyện tập theo chương / dạng bài: danh mục chương/dạng, sinh câu tất
 * định theo vé (dạng + seed + độ khó), và chấm bằng bộ chấm của phòng thi — đáp án
 * của chính câu sinh ra phải được chấm "correct" ở mọi dạng.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DAI_SO_TUYEN_TINH_BLUEPRINT, GIAI_TICH_BLUEPRINT } from "../exam/blueprint";
import type { QuestionGenerator } from "../generators/types";
import { assertValidQuestion } from "../generators/validate";
import { DIFFICULTIES } from "../math/linear-algebra/types";
import { stripAnswer } from "../questions/mapper";
import { practiceTopicIdsSchema } from "../schemas";
import type { QuestionResponse, ShortAnswerResponse, UnifiedQuestion } from "../types/question";
import {
  PRACTICE_SLOTS,
  findPracticeTopic,
  fromQuestionGenerator,
  gradePracticeAnswer,
  loadPracticeCatalog,
  pickPracticeTopic,
  practiceScoring,
  publicChapters,
  questionFingerprint,
} from "./practice";

const SUBJECTS = [
  { slug: "giai-tich", blueprint: GIAI_TICH_BLUEPRINT },
  { slug: "dai-so-tuyen-tinh", blueprint: DAI_SO_TUYEN_TINH_BLUEPRINT },
] as const;

const SEEDS_PER_TOPIC = 24;

async function catalogOf(slug: string, euclid = false) {
  const catalog = await loadPracticeCatalog(slug, { euclid });
  assert.ok(catalog);
  return catalog;
}
const seedFor = (topic: string, round: number) => {
  let h = 2166136261;
  for (const ch of topic) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) + round * 0x9e3779b1) >>> 0;
};

/** Câu trả lời đúng dựng từ chính đáp án của câu hỏi (như sinh viên gõ vào). */
function correctResponse(q: UnifiedQuestion): QuestionResponse {
  switch (q.type) {
    case "mcq":
      return { type: "mcq", choice: q.answerKey.correct };
    case "true_false":
      return { type: "true_false", values: { ...q.answerKey.correct } };
    case "short_answer": {
      const key = q.answerKey;
      let r: ShortAnswerResponse;
      switch (key.subtype) {
        case "scalar":
          r = { type: "short_answer", subtype: "scalar", value: String(key.value) };
          break;
        case "matrix":
          r = { type: "short_answer", subtype: "matrix", cells: key.value.map((row) => row.map(String)) };
          break;
        case "vector":
          r = { type: "short_answer", subtype: "vector", components: key.value.map(String) };
          break;
        case "condition":
          r = {
            type: "short_answer",
            subtype: "condition",
            clauses: key.clauses.map((c) => ({ op: c.op, value: String(c.value) })),
            combinator: key.combinator,
          };
          break;
        case "parametric":
          r = {
            type: "short_answer",
            subtype: "parametric",
            rows: key.point.map((p, i) => [String(p), ...key.directions.map((d) => String(d[i]))]),
          };
          break;
      }
      return r;
    }
  }
}

describe("practice — danh mục chương / dạng bài", () => {
  it("Giải tích: 4 chương, 24 dạng (8 – 5 – 6 – 5)", async () => {
    const chapters = publicChapters(await catalogOf("giai-tich"));
    assert.deepEqual(
      chapters.map((c) => [c.label, c.topics.length]),
      [
        ["Chương 1", 8],
        ["Chương 2", 5],
        ["Chương 3", 6],
        ["Chương 4", 5],
      ],
    );
    const ch3 = chapters.find((c) => c.key === "3");
    assert.equal(ch3?.title, "Phương trình vi phân");
    assert.deepEqual(ch3?.topics.map((t) => t.code), ["3.1", "3.2", "3.3", "3.4", "3.5", "3.6"]);
    assert.ok(chapters.every((c) => c.topics.every((t) => t.type === "mcq")));
  });

  it("Đại số tuyến tính: 16 dạng đề mẫu, 4 chủ đề mở rộng (9 – 8 – 7 – 8), 5 dạng trả lời ngắn", async () => {
    const chapters = publicChapters(await catalogOf("dai-so-tuyen-tinh"));
    assert.deepEqual(
      chapters.map((c) => [c.label, c.title, c.topics.length]),
      [
        ["Đề mẫu", "16 dạng câu của đề thi", 16],
        ["Chủ đề 1", "Ma trận và định thức", 9],
        ["Chủ đề 2", "Hệ phương trình tuyến tính", 8],
        ["Chủ đề 3", "Không gian vectơ", 7],
        ["Chủ đề 4", "Ánh xạ tuyến tính và trị riêng", 8],
        ["Trả lời ngắn", "Nhập số, ma trận, vectơ, điều kiện", 5],
      ],
    );
    for (const c of chapters) {
      const types = c.key === "N" ? ["short_answer"] : ["mcq", "true_false", "short_answer"];
      assert.deepEqual(new Set(c.topics.map((t) => t.type)), new Set(types), c.label);
      assert.deepEqual(c.topics.map((t) => t.code), c.topics.map((_, i) => `${c.key}.${i + 1}`));
    }
    // M.n đúng là Câu n của đề thi 8 – 4 – 4.
    assert.deepEqual(
      chapters[0].topics.map((t) => t.type),
      [...Array(8).fill("mcq"), ...Array(4).fill("true_false"), ...Array(4).fill("short_answer")],
    );
  });

  it("Không gian Euclid chỉ có trong danh mục khi được phép; mặc định không lộ dạng nào", async () => {
    const core = await catalogOf("dai-so-tuyen-tinh");
    assert.doesNotMatch(JSON.stringify(publicChapters(core)), /euclid|eu_p/i);
    assert.equal(findPracticeTopic(core, "eu_p1_projection"), null);

    const full = await catalogOf("dai-so-tuyen-tinh", true);
    assert.equal(full.chapters.length, core.chapters.length + 1);
    const euclid = full.chapters.at(-1);
    assert.deepEqual([euclid?.title, euclid?.generators.length], ["Không gian Euclid", 8]);
    assert.equal(findPracticeTopic(full, "eu_p1_projection")?.generator.code, "E.3");
    // Cờ Euclid không ảnh hưởng môn khác.
    assert.equal(await loadPracticeCatalog("giai-tich", { euclid: true }), await loadPracticeCatalog("giai-tich"));
  });

  it("mã dạng không trùng và đi qua được schema của vé", async () => {
    for (const slug of ["giai-tich", "dai-so-tuyen-tinh"]) {
      const ids = publicChapters(await catalogOf(slug, true)).flatMap((c) => c.topics.map((t) => t.id));
      assert.equal(new Set(ids).size, ids.length);
      assert.deepEqual(practiceTopicIdsSchema.parse(ids), ids);
    }
    assert.equal(practiceTopicIdsSchema.safeParse(["p1_det_scaling; drop"]).success, false);
  });

  it("môn chưa có generator không có chế độ luyện tập; dạng của môn khác bị từ chối", async () => {
    assert.equal(await loadPracticeCatalog("triet-hoc-mac-lenin"), null);
    const giaiTich = await catalogOf("giai-tich");
    assert.equal(findPracticeTopic(await catalogOf("dai-so-tuyen-tinh"), "gt-1.1"), null);
    assert.equal(findPracticeTopic(giaiTich, "p1_det_scaling"), null);
    assert.equal(findPracticeTopic(giaiTich, "gt-3.2")?.chapter.label, "Chương 3");
  });
});

describe("practice — chọn dạng cho câu tiếp theo", () => {
  it("không lặp lại ngay dạng vừa làm khi đã chọn ≥ 2 dạng", () => {
    const ids = ["gt-3.1", "gt-3.2"];
    for (const r of [0, 0.3, 0.7, 0.999]) assert.equal(pickPracticeTopic(ids, "gt-3.1", () => r), "gt-3.2");
    assert.equal(pickPracticeTopic(["gt-3.1"], "gt-3.1", () => 0.5), "gt-3.1");
    assert.equal(pickPracticeTopic(ids, null, () => 0.99), "gt-3.2");
    assert.throws(() => pickPracticeTopic([], null, Math.random), RangeError);
  });
});

describe("practice — sinh câu tất định và chấm bằng bộ chấm hiện có", () => {
  for (const { slug, blueprint } of SUBJECTS) {
    it(`${slug}: mọi dạng × ${SEEDS_PER_TOPIC} câu hợp lệ, sinh lại y hệt, đáp án được chấm đúng`, async () => {
      const catalog = await catalogOf(slug, true);
      for (const topic of catalog.chapters.flatMap((c) => c.generators)) {
        const scoring = practiceScoring(blueprint, topic.type);
        const difficulties = topic.hasDifficulty ? DIFFICULTIES : DIFFICULTIES.slice(0, 1);
        for (const difficulty of difficulties) {
          const fingerprints = new Set<string>();
          for (let round = 0; round < SEEDS_PER_TOPIC; round++) {
            const seed = seedFor(topic.id, round);
            const where = `${topic.id} ${difficulty} seed=${seed}`;
            const q = topic.build(seed, difficulty);
            assertValidQuestion(q);
            assert.equal(q.type, topic.type, where);
            assert.equal(q.subjectSlug, slug, where);
            assert.ok(q.solution && q.solution.trim().length > 0, `${where}: thiếu lời giải`);

            // Vé (dạng + seed + độ khó) → sinh lại đúng câu đó khi chấm.
            const again = topic.build(seed, difficulty);
            assert.deepEqual(again, q, `${where}: sinh lại không giống`);
            fingerprints.add(questionFingerprint(q));

            // Phần gửi xuống client không có đáp án / lời giải.
            const pub = stripAnswer(q) as Record<string, unknown>;
            assert.ok(!("answerKey" in pub) && !("solution" in pub), `${where}: lộ đáp án`);

            const right = gradePracticeAnswer(q, correctResponse(q), scoring);
            assert.equal(right.status, "correct", `${where}: đáp án đúng bị chấm ${right.status}`);
            assert.equal(right.points, right.maxPoints, where);
            assert.equal(gradePracticeAnswer(q, undefined, scoring).status, "unanswered", where);
          }
          assert.ok(fingerprints.size > SEEDS_PER_TOPIC / 2, `${topic.id} ${difficulty}: quá ít câu khác nhau`);
        }
      }
    });
  }

  it("đổi độ khó trong vé → câu sinh lại khác vân tay nên bị từ chối khi chấm", async () => {
    const topic = findPracticeTopic(await catalogOf("dai-so-tuyen-tinh"), "p1_det_scaling")?.generator;
    assert.ok(topic);
    assert.notEqual(questionFingerprint(topic.build(7, "hard")), questionFingerprint(topic.build(7, "standard_plus")));
  });

  it("chấm sai / đúng một phần như phòng thi", async () => {
    const gt = findPracticeTopic(await catalogOf("giai-tich"), "gt-3.1");
    assert.ok(gt);
    const mcq = gt.generator.build(123, "standard_plus");
    assert.equal(mcq.type, "mcq");
    if (mcq.type === "mcq") {
      const wrong = (["A", "B", "C", "D"] as const).find((k) => k !== mcq.answerKey.correct) ?? "A";
      const r = gradePracticeAnswer(mcq, { type: "mcq", choice: wrong }, practiceScoring(GIAI_TICH_BLUEPRINT, "mcq"));
      assert.equal(r.status, "incorrect");
    }

    const tf = findPracticeTopic(await catalogOf("dai-so-tuyen-tinh"), "p2_det_properties");
    assert.ok(tf);
    const q = tf.generator.build(456, "standard_plus");
    assert.equal(q.type, "true_false");
    if (q.type === "true_false") {
      const values = { ...q.answerKey.correct, a: !q.answerKey.correct.a };
      const scoring = practiceScoring(DAI_SO_TUYEN_TINH_BLUEPRINT, "true_false");
      const r = gradePracticeAnswer(q, { type: "true_false", values }, scoring);
      assert.equal(r.status, "partial");
      assert.equal(r.points, 0.5, "3/4 ý đúng → 0,5 điểm theo barem lũy tiến");
      assert.equal(r.statements?.a, false);
    }
  });

  it("slot = seed mod PRACTICE_SLOTS: phủ mọi biến thể của dạng luân phiên (slot % 2, slot % 3)", () => {
    const slots: number[] = [];
    const fake: QuestionGenerator = {
      id: "gt-9.9",
      code: "9.9",
      title: "giả lập",
      type: "mcq",
      topic: "giả lập",
      generate: ({ id, slot, subjectSlug }) => {
        slots.push(slot);
        const n = slot + 1;
        return {
          id,
          subjectSlug,
          type: "mcq",
          stem: `Câu slot ${slot}: tính $1 + ${slot}$.`,
          options: { A: `$${n}$`, B: `$${n + 1}$`, C: `$${n + 2}$`, D: `$${n + 3}$` },
          answerKey: { correct: "A" },
          solution: `Kết quả: $${n}$.`,
          difficulty: 1,
        };
      },
    };
    const generator = fromQuestionGenerator(fake, "giai-tich");
    for (let seed = 0; seed < PRACTICE_SLOTS * 2; seed++) generator.build(seed, "standard_plus");
    assert.deepEqual(slots, Array.from({ length: PRACTICE_SLOTS * 2 }, (_, i) => i % PRACTICE_SLOTS));
    assert.equal(PRACTICE_SLOTS % 2, 0);
    assert.equal(PRACTICE_SLOTS % 3, 0);
  });

  it("cách tính điểm lấy theo loại câu trong đề của môn", () => {
    assert.deepEqual(practiceScoring(GIAI_TICH_BLUEPRINT, "mcq"), { kind: "per_question", points: 0.25 });
    assert.deepEqual(practiceScoring(DAI_SO_TUYEN_TINH_BLUEPRINT, "true_false"), {
      kind: "true_false_scale",
      scale: [0, 0.1, 0.25, 0.5, 1],
    });
    assert.deepEqual(practiceScoring(GIAI_TICH_BLUEPRINT, "short_answer"), { kind: "per_question", points: 1 });
  });
});
