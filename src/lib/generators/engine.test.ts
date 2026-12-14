import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSections, GIAI_TICH_BLUEPRINT } from "../exam/blueprint";
import { fullFromSnapshot, parseAnswerSnapshot, parseQuestionSnapshot, publicFromSnapshot, toSnapshot } from "../questions/snapshot";
import type { ExamBlueprint } from "../types/exam";
import type { McqQuestion } from "../types/question";
import { DSTT_SUITE } from "./dstt";
import { assembleExam, suiteCapacity, type AssembleOptions } from "./engine";
import { GIAI_TICH_SUITE } from "./giai-tich";
import { getGeneratorSuite } from "./index";
import { createRng, uuidFromRng } from "./random";
import { GeneratorError, type GeneratorSuite, type QuestionGenerator } from "./types";

function options(seed: number, overrides: Partial<AssembleOptions> = {}): AssembleOptions {
  const idRng = createRng(seed ^ 0x5bd1e995);
  return {
    subjectSlug: "giai-tich",
    blueprint: GIAI_TICH_BLUEPRINT,
    engine: "generator",
    suite: GIAI_TICH_SUITE,
    bankPool: [],
    rng: createRng(seed),
    newId: () => uuidFromRng(idRng),
    bankRandom: null,
    ...overrides,
  };
}

/** Generator giả lập: sinh câu trắc nghiệm hợp lệ, ghi lại các slot được gọi. */
function fakeGenerator(id: string, behaviour: { failTimes?: number; slots?: number[] } = {}): QuestionGenerator {
  let failures = 0;
  return {
    id,
    code: id,
    title: id,
    type: "mcq",
    topic: id,
    generate: ({ rng, slot, id: qid, subjectSlug }): McqQuestion => {
      behaviour.slots?.push(slot);
      if (failures < (behaviour.failTimes ?? 0)) {
        failures++;
        throw new GeneratorError("lỗi giả lập");
      }
      const n = rng.int(1, 1000);
      return {
        id: qid,
        subjectSlug,
        type: "mcq",
        topic: id,
        difficulty: 1,
        stem: `Câu ${id} slot ${slot}: tính $${n} + 1$.`,
        options: { A: `$${n + 1}$`, B: `$${n + 2}$`, C: `$${n + 3}$`, D: `$${n + 4}$` },
        answerKey: { correct: "A" },
        solution: `$${n} + 1 = ${n + 1}$.`,
      };
    },
  };
}

const suiteOf = (...items: [QuestionGenerator, number][]): GeneratorSuite => ({
  subjectSlug: "giai-tich",
  plans: { mcq: items.map(([generator, count]) => ({ generator, count })) },
});

describe("assembleExam — engine generator (Giải tích)", () => {
  it("sinh mới đủ 40 câu trắc nghiệm, 1 Phần, id không trùng", () => {
    const { sections, generated } = assembleExam(options(42));
    assert.equal(sections.length, 1);
    assert.equal(sections[0].key, "I");
    assert.equal(sections[0].type, "mcq");
    assert.equal(sections[0].questionIds.length, 40);
    assert.equal(generated.length, 40);
    assert.equal(new Set(sections[0].questionIds).size, 40);
    assert.deepEqual(
      generated.map((g) => g.question.id),
      sections[0].questionIds,
    );
    // Đủ đúng ma trận đề (Chương 1 → 4), nhưng thứ tự là Dễ → Khó, trộn chương.
    const expected = GIAI_TICH_SUITE.plans.mcq!.flatMap((p) => Array(p.count).fill(p.generator.id));
    assert.deepEqual(generated.map((g) => g.generatorId).sort(), expected.sort());
    const levels = generated.map((g) => g.question.difficulty ?? 2);
    assert.deepEqual(levels, [...levels].sort((a, b) => a - b), "độ khó phải không giảm");
  });

  it('ordering "plan" giữ đúng thứ tự ma trận (gỡ lỗi)', () => {
    const { generated } = assembleExam(options(42, { ordering: "plan" }));
    const expectedOrder = GIAI_TICH_SUITE.plans.mcq!.flatMap((p) => Array(p.count).fill(p.generator.id));
    assert.deepEqual(
      generated.map((g) => g.generatorId),
      expectedOrder,
    );
  });

  it("tất định theo seed: cùng seed → cùng đề, khác seed → đề khác", () => {
    const a = assembleExam(options(7));
    const b = assembleExam(options(7));
    const c = assembleExam(options(8));
    assert.deepEqual(a, b);
    const stems = (x: typeof a) => x.generated.map((g) => g.question.stem);
    assert.notDeepEqual(stems(a), stems(c));
  });

  it("50 đề ngẫu nhiên liên tiếp đều lắp được", () => {
    for (let seed = 1000; seed < 1050; seed++) {
      const { generated } = assembleExam(options(seed));
      assert.equal(generated.length, 40, `seed ${seed}`);
    }
  });

  it("sổ đăng ký trả về đúng bộ generator", () => {
    assert.equal(getGeneratorSuite("giai-tich"), GIAI_TICH_SUITE);
    assert.equal(getGeneratorSuite("dai-so-tuyen-tinh"), DSTT_SUITE);
    assert.equal(getGeneratorSuite("triet-hoc-mac-lenin"), null);
    assert.deepEqual(suiteCapacity(GIAI_TICH_SUITE), { mcq: 40 });
    assert.deepEqual(suiteCapacity(DSTT_SUITE), { mcq: 8, true_false: 4, short_answer: 4 });
  });

  it("môn chưa có generator hoặc ma trận thiếu câu → GeneratorError", () => {
    assert.throws(() => assembleExam(options(1, { suite: null })), GeneratorError);
    const bigger: ExamBlueprint = {
      durationMinutes: 50,
      parts: [{ key: "I", title: "TN", type: "mcq", count: 41, scoring: { kind: "per_question", points: 0.25 } }],
    };
    assert.throws(() => assembleExam(options(1, { blueprint: bigger })), /thiếu 1 câu/);
  });
});

describe("assembleExam — thử lại, slot, hybrid, bank", () => {
  it("thử lại khi generator lỗi ngẫu nhiên, bỏ cuộc sau maxAttempts", () => {
    const flaky = fakeGenerator("flaky", { failTimes: 2 });
    const blueprint: ExamBlueprint = {
      durationMinutes: 10,
      parts: [{ key: "I", title: "TN", type: "mcq", count: 1, scoring: { kind: "per_question", points: 1 } }],
    };
    const ok = assembleExam(options(3, { blueprint, suite: suiteOf([flaky, 1]) }));
    assert.equal(ok.generated.length, 1);

    const broken = fakeGenerator("broken", { failTimes: 100 });
    assert.throws(
      () => assembleExam(options(3, { blueprint, suite: suiteOf([broken, 1]), maxAttempts: 3 })),
      /không sinh được câu hợp lệ sau 3 lần thử/,
    );
  });

  it("mỗi generator nhận slot 0, 1, 2… theo thứ tự câu của nó trong đề", () => {
    const slots: number[] = [];
    const g = fakeGenerator("g", { slots });
    const blueprint: ExamBlueprint = {
      durationMinutes: 10,
      parts: [{ key: "I", title: "TN", type: "mcq", count: 3, scoring: { kind: "per_question", points: 1 } }],
    };
    assembleExam(options(5, { blueprint, suite: suiteOf([g, 3]) }));
    // Có thể có lần gọi lại (trùng stem) — slot của mỗi câu vẫn là 0, 1, 2 theo thứ tự.
    assert.deepEqual([...new Set(slots)], [0, 1, 2]);
  });

  it("hybrid: sinh theo ma trận rồi bù phần thiếu từ ngân hàng", () => {
    const blueprint: ExamBlueprint = {
      durationMinutes: 30,
      parts: [
        { key: "I", title: "TN", type: "mcq", count: 4, scoring: { kind: "per_question", points: 0.25 } },
        { key: "II", title: "ĐS", type: "true_false", count: 1, scoring: { kind: "true_false_scale", scale: [0, 0.1, 0.25, 0.5, 1] } },
      ],
    };
    const bankPool = [
      { id: "00000000-0000-4000-8000-000000000001", type: "mcq" as const },
      { id: "00000000-0000-4000-8000-000000000002", type: "mcq" as const },
      { id: "00000000-0000-4000-8000-000000000003", type: "true_false" as const },
    ];
    const { sections, generated } = assembleExam(
      options(9, { engine: "hybrid", blueprint, bankPool, suite: suiteOf([fakeGenerator("g"), 3]) }),
    );
    assert.equal(generated.length, 3);
    assert.equal(sections[0].questionIds.length, 4);
    assert.deepEqual(sections[0].questionIds.slice(0, 3), generated.map((g) => g.question.id));
    assert.deepEqual(new Set(sections[0].questionIds.slice(0, 3)).size, 3);
    assert.equal(sections[0].questionIds[3], bankPool[0].id);
    assert.deepEqual(sections[1].questionIds, [bankPool[2].id]);
  });

  it("bank: giữ nguyên hành vi bốc đề từ ngân hàng", () => {
    const pool = [
      { id: "00000000-0000-4000-8000-000000000011", type: "mcq" as const },
      { id: "00000000-0000-4000-8000-000000000012", type: "mcq" as const },
    ];
    const blueprint: ExamBlueprint = {
      durationMinutes: 10,
      parts: [{ key: "I", title: "TN", type: "mcq", count: 2, scoring: { kind: "per_question", points: 1 } }],
    };
    const assembled = assembleExam(options(1, { engine: "bank", blueprint, bankPool: pool }));
    assert.deepEqual(assembled.generated, []);
    assert.deepEqual(assembled.sections, buildSections(blueprint, pool, null));
  });
});

describe("Snapshot đề sinh tự động", () => {
  const { generated } = assembleExam(options(2026));
  const snapshot = toSnapshot(generated);

  it("phần public KHÔNG chứa đáp án hay lời giải", () => {
    const publicJson = JSON.stringify(snapshot.questions);
    assert.doesNotMatch(publicJson, /answer_key|answerKey|solution|"correct"/);
    for (const g of generated) {
      // Lời giải (đủ dài để không trùng ngẫu nhiên với đề) không được lọt vào phần public.
      assert.equal(publicJson.includes(JSON.stringify(g.question.solution).slice(1, -1)), false, g.generatorId);
    }
    for (const q of publicFromSnapshot(parseQuestionSnapshot(snapshot.questions), "giai-tich")) {
      assert.equal("answerKey" in q, false);
      assert.equal("solution" in q, false);
    }
  });

  it("phần đáp án chứa đủ answer_key + solution cho mọi câu", () => {
    const answers = parseAnswerSnapshot(snapshot.answers);
    assert.equal(Object.keys(answers).length, 40);
    for (const g of generated) {
      assert.deepEqual(answers[g.question.id].answer_key, g.question.answerKey);
      assert.equal(answers[g.question.id].solution, g.question.solution);
    }
  });

  it("đọc ngược snapshot (qua JSON như lưu DB) ra đúng câu hỏi ban đầu", () => {
    const stored = JSON.parse(JSON.stringify(snapshot));
    const full = fullFromSnapshot(parseQuestionSnapshot(stored.questions), parseAnswerSnapshot(stored.answers), "giai-tich");
    const byId = new Map(full.map((q) => [q.id, q]));
    for (const g of generated) {
      const q = byId.get(g.question.id)!;
      assert.deepEqual({ ...q, tags: q.tags ?? [] }, { ...g.question, tags: g.question.tags ?? [] });
    }
    assert.deepEqual(
      snapshot.questions.map((e) => e.generator),
      generated.map((g) => g.generatorId),
    );
  });

  it("thiếu đáp án cho một câu → báo lỗi thay vì chấm sai", () => {
    const answers = { ...snapshot.answers };
    delete answers[generated[0].question.id];
    assert.throws(() => fullFromSnapshot(snapshot.questions, answers, "giai-tich"), /Thiếu đáp án/);
  });
});
