/**
 * Chế độ Luyện tập theo chương / dạng bài: danh mục chương/dạng, sinh câu tất
 * định theo vé (generator + seed), và chấm bằng bộ chấm của phòng thi — đáp án
 * của chính câu sinh ra phải được chấm "correct" ở mọi dạng.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DAI_SO_TUYEN_TINH_BLUEPRINT, GIAI_TICH_BLUEPRINT } from "../exam/blueprint";
import type { QuestionGenerator } from "../generators/types";
import { assertValidQuestion } from "../generators/validate";
import { stripAnswer } from "../questions/mapper";
import type { QuestionResponse, ShortAnswerResponse, UnifiedQuestion } from "../types/question";
import {
  PRACTICE_SLOTS,
  buildPracticeQuestion,
  findPracticeTopic,
  gradePracticeAnswer,
  pickPracticeTopic,
  practiceChapters,
  practiceScoring,
  questionFingerprint,
} from "./practice";

const SUBJECTS = [
  { slug: "giai-tich", blueprint: GIAI_TICH_BLUEPRINT },
  { slug: "dai-so-tuyen-tinh", blueprint: DAI_SO_TUYEN_TINH_BLUEPRINT },
] as const;

const SEEDS_PER_TOPIC = 24;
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
  it("Giải tích: 4 chương, 24 dạng (8 – 5 – 6 – 5)", () => {
    const chapters = practiceChapters("giai-tich");
    assert.ok(chapters);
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

  it("Đại số tuyến tính: Phần I – II – III với 8 – 4 – 5 dạng, đúng loại câu", () => {
    const chapters = practiceChapters("dai-so-tuyen-tinh");
    assert.ok(chapters);
    assert.deepEqual(
      chapters.map((c) => [c.label, c.topics.length, [...new Set(c.topics.map((t) => t.type))]]),
      [
        ["Phần I", 8, ["mcq"]],
        ["Phần II", 4, ["true_false"]],
        ["Phần III", 5, ["short_answer"]],
      ],
    );
  });

  it("môn chưa có generator không có chế độ luyện tập; dạng của môn khác bị từ chối", () => {
    assert.equal(practiceChapters("triet-hoc-mac-lenin"), null);
    assert.equal(findPracticeTopic("dai-so-tuyen-tinh", "gt-1.1"), null);
    assert.equal(findPracticeTopic("giai-tich", "dstt-I.1"), null);
    assert.equal(findPracticeTopic("giai-tich", "gt-3.2")?.chapter.label, "Chương 3");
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
    const chapters = practiceChapters(slug) ?? [];
    for (const topic of chapters.flatMap((c) => c.topics)) {
      it(`${slug} · Dạng ${topic.code}: ${SEEDS_PER_TOPIC} câu hợp lệ, sinh lại y hệt, đáp án được chấm đúng`, () => {
        const found = findPracticeTopic(slug, topic.id);
        assert.ok(found);
        const scoring = practiceScoring(blueprint, topic.type);
        const fingerprints = new Set<string>();
        for (let round = 0; round < SEEDS_PER_TOPIC; round++) {
          const seed = seedFor(topic.id, round);
          const where = `${topic.id} seed=${seed}`;
          const q = buildPracticeQuestion(slug, found.generator, seed);
          assertValidQuestion(q);
          assert.equal(q.type, topic.type, where);
          assert.equal(q.subjectSlug, slug, where);
          assert.ok(q.solution && q.solution.trim().length > 0, `${where}: thiếu lời giải`);

          // Vé (generator + seed) → sinh lại đúng câu đó khi chấm.
          const again = buildPracticeQuestion(slug, found.generator, seed);
          assert.deepEqual(again, q, `${where}: sinh lại không giống`);
          assert.equal(questionFingerprint(again), questionFingerprint(q));
          fingerprints.add(questionFingerprint(q));

          // Phần gửi xuống client không có đáp án / lời giải.
          const pub = stripAnswer(q) as Record<string, unknown>;
          assert.ok(!("answerKey" in pub) && !("solution" in pub), `${where}: lộ đáp án`);

          const right = gradePracticeAnswer(q, correctResponse(q), scoring);
          assert.equal(right.status, "correct", `${where}: đáp án đúng bị chấm ${right.status}`);
          assert.equal(right.points, right.maxPoints, where);

          const blank = gradePracticeAnswer(q, undefined, scoring);
          assert.equal(blank.status, "unanswered", where);
        }
        assert.ok(fingerprints.size > SEEDS_PER_TOPIC / 2, `${topic.id}: các seed khác nhau cho quá ít câu khác nhau`);
      });
    }
  }

  it("chấm sai / đúng một phần như phòng thi", () => {
    const gt = findPracticeTopic("giai-tich", "gt-3.1");
    assert.ok(gt);
    const mcq = buildPracticeQuestion("giai-tich", gt.generator, 123);
    assert.equal(mcq.type, "mcq");
    if (mcq.type === "mcq") {
      const wrong = (["A", "B", "C", "D"] as const).find((k) => k !== mcq.answerKey.correct) ?? "A";
      const r = gradePracticeAnswer(mcq, { type: "mcq", choice: wrong }, practiceScoring(GIAI_TICH_BLUEPRINT, "mcq"));
      assert.equal(r.status, "incorrect");
    }

    const tf = findPracticeTopic("dai-so-tuyen-tinh", "dstt-II.1");
    assert.ok(tf);
    const q = buildPracticeQuestion("dai-so-tuyen-tinh", tf.generator, 456);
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
    for (let seed = 0; seed < PRACTICE_SLOTS * 2; seed++) buildPracticeQuestion("giai-tich", fake, seed);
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
