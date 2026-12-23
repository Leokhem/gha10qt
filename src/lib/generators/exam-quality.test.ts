/**
 * Chất lượng đề sinh tự động, đo trên 10 đề hoàn chỉnh liên tiếp mỗi môn
 * (Giải tích 10 × 40 = 400 câu, Đại số tuyến tính 10 × 16 = 160 câu):
 *
 *  (a) 0% trùng stem (đã chuẩn hóa) trong cùng một đề;
 *  (b) tỷ lệ stem duy nhất trên cả 10 đề cao;
 *  (c) trong từng Phần, `difficulty` không giảm (1 → 2 → 3);
 *  (d) thứ tự chương được trộn thật sự (không phải đề nào cũng mở đầu bằng Chương 1);
 *  (e) mọi câu — kể cả các mẫu con mới mở rộng — render KaTeX với `throwOnError: true`.
 *
 * Kèm kiểm thử đơn vị cho thuật toán xếp thứ tự, chống trùng stem của engine,
 * và chế độ luyện tập (slot xoay vòng, tránh stem của các câu gần nhất).
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import katex from "katex";
import { DAI_SO_TUYEN_TINH_BLUEPRINT, GIAI_TICH_BLUEPRINT } from "../exam/blueprint";
import { splitMath } from "../math/segments";
import {
  buildPracticeQuestion,
  drawPracticeQuestion,
  fromQuestionGenerator,
  PRACTICE_SLOTS,
  stemKey,
} from "../practice/practice";
import type { ExamBlueprint } from "../types/exam";
import type { McqQuestion, UnifiedQuestion } from "../types/question";
import { DSTT_SUITE } from "./dstt";
import { dsttI1, dsttI5 } from "./dstt/phan1";
import { assembleExam, generateQuestion, type AssembledExam } from "./engine";
import { GIAI_TICH_SUITE } from "./giai-tich";
import { gt16, gt18 } from "./giai-tich/chuong1";
import { gt24 } from "./giai-tich/chuong2";
import { gt31, gt32 } from "./giai-tich/chuong3";
import { difficultyOf, orderByDifficulty, spreadByKey } from "./order";
import { createRng, randomSeed, uuidFromRng } from "./random";
import type { GeneratorSuite, QuestionGenerator } from "./types";
import { normalizeStem, questionTexts } from "./validate";

const EXAMS = 10;

function assertRenders(text: string, where: string) {
  for (const seg of splitMath(text)) {
    if (seg.kind !== "math") continue;
    assert.doesNotThrow(
      () => katex.renderToString(seg.value, { throwOnError: true, strict: "error", displayMode: seg.display }),
      `${where}: KaTeX lỗi ở «${seg.value}»`,
    );
  }
}

function renderAll(q: UnifiedQuestion, where: string) {
  for (const text of questionTexts(q)) assertRenders(text, where);
}

interface SubjectCase {
  slug: string;
  blueprint: ExamBlueprint;
  suite: GeneratorSuite;
  perExam: number;
  /** "Chương" của một mã dạng: "2.4" → "2", "I.5" → "I.5" (ĐSTT: mỗi dạng một chủ đề). */
  chapterOf: (generatorId: string, question: UnifiedQuestion) => string;
  minUniqueRatio: number;
}

const SUBJECTS: SubjectCase[] = [
  {
    slug: "giai-tich",
    blueprint: GIAI_TICH_BLUEPRINT,
    suite: GIAI_TICH_SUITE,
    perExam: 40,
    chapterOf: (id) => id.replace(/^gt-/, "").split(".")[0],
    minUniqueRatio: 0.9,
  },
  {
    slug: "dai-so-tuyen-tinh",
    blueprint: DAI_SO_TUYEN_TINH_BLUEPRINT,
    suite: DSTT_SUITE,
    perExam: 16,
    // Câu Phần III (dstt-c13…c16) mang tag dạng thật "dstt-III.k".
    chapterOf: (id, q) => q.tags?.find((t) => /^dstt-[IV]+\.\d+$/.test(t))?.replace(/^dstt-/, "") ?? id,
    minUniqueRatio: 0.95,
  },
];

function buildExams(c: SubjectCase, base: number): AssembledExam[] {
  return Array.from({ length: EXAMS }, (_, i) => {
    const seed = (base + i * 0x9e3779b1) >>> 0;
    const idRng = createRng(seed ^ 0x5bd1e995);
    return assembleExam({
      subjectSlug: c.slug,
      blueprint: c.blueprint,
      engine: "generator",
      suite: c.suite,
      bankPool: [],
      rng: createRng(seed),
      newId: () => uuidFromRng(idRng),
      bankRandom: null,
    });
  });
}

/** Các câu của từng Phần, theo đúng thứ tự trong đề. */
function partsOf(exam: AssembledExam) {
  const byId = new Map(exam.generated.map((g) => [g.question.id, g]));
  return exam.sections.map((s) => s.questionIds.map((id) => byId.get(id)!));
}

for (const c of SUBJECTS) {
  describe(`${c.slug}: ${EXAMS} đề hoàn chỉnh liên tiếp (${EXAMS * c.perExam} câu)`, () => {
    const exams = buildExams(c, 20261214);
    const all = exams.flatMap((e) => e.generated);

    it(`sinh đủ ${EXAMS * c.perExam} câu, snapshot cùng thứ tự với đề`, () => {
      assert.equal(all.length, EXAMS * c.perExam);
      for (const exam of exams) {
        assert.deepEqual(
          exam.sections.flatMap((s) => s.questionIds),
          exam.generated.map((g) => g.question.id),
        );
      }
    });

    it("(a) 0% trùng stem trong cùng một đề", () => {
      exams.forEach((exam, i) => {
        const stems = exam.generated.map((g) => normalizeStem(g.question.stem));
        const dup = stems.filter((s, k) => stems.indexOf(s) !== k);
        assert.equal(dup.length, 0, `đề ${i + 1} trùng stem: ${dup.join(" | ").slice(0, 200)}`);
      });
    });

    it(`(b) tỷ lệ stem duy nhất trên ${EXAMS} đề ≥ ${c.minUniqueRatio}`, () => {
      const unique = new Set(all.map((g) => normalizeStem(g.question.stem))).size;
      const ratio = unique / all.length;
      assert.ok(ratio >= c.minUniqueRatio, `chỉ ${unique}/${all.length} = ${ratio.toFixed(3)} stem khác nhau`);
    });

    it("(c) trong từng Phần, difficulty không giảm (1 → 2 → 3)", () => {
      exams.forEach((exam, i) => {
        for (const [k, part] of partsOf(exam).entries()) {
          const levels = part.map((g) => difficultyOf(g.question.difficulty));
          assert.deepEqual(levels, [...levels].sort((a, b) => a - b), `đề ${i + 1}, Phần ${k + 1}: ${levels.join(",")}`);
        }
      });
      // Mỗi môn thực sự dùng đủ 3 mức độ khó (không phải toàn bộ cùng một mức).
      for (const [k] of exams[0].sections.entries()) {
        const levels = new Set(exams.flatMap((e) => partsOf(e)[k].map((g) => difficultyOf(g.question.difficulty))));
        assert.ok(levels.size >= 2, `Phần ${k + 1} chỉ có độ khó ${[...levels].join(",")}`);
      }
      const levels = new Set(all.map((g) => difficultyOf(g.question.difficulty)));
      assert.deepEqual([...levels].sort(), [1, 2, 3]);
    });

    it("(d) thứ tự chương được trộn thật sự", () => {
      const firstChapters = exams.map((e) => c.chapterOf(e.generated[0].generatorId, e.generated[0].question));
      assert.ok(new Set(firstChapters).size >= 2, `câu 1 luôn thuộc ${firstChapters[0]}`);
      if (c.slug === "giai-tich") assert.ok(firstChapters.some((ch) => ch !== "1"), "đề nào cũng bắt đầu bằng Chương 1");
      for (const [i, exam] of exams.entries()) {
        for (const part of partsOf(exam)) {
          const chapters = part.map((g) => c.chapterOf(g.generatorId, g.question));
          const sorted = [...chapters].sort();
          if (new Set(chapters).size > 2) {
            assert.notDeepEqual(chapters, sorted, `đề ${i + 1}: chương vẫn xếp theo thứ tự ${chapters.join(",")}`);
          }
        }
      }
    });

    it("không có hai câu cùng mã dạng đứng liền nhau trong một Phần", () => {
      for (const [i, exam] of exams.entries()) {
        for (const part of partsOf(exam)) {
          for (let k = 1; k < part.length; k++) {
            assert.notEqual(part[k].generatorId, part[k - 1].generatorId, `đề ${i + 1}, câu ${k + 1}`);
          }
        }
      }
    });

    it("(e) mọi câu render KaTeX (throwOnError: true)", () => {
      for (const g of all) renderAll(g.question, `${c.slug} ${g.generatorId}`);
    });

    it("seed khác → đề khác; cùng seed → cùng đề", () => {
      const again = buildExams(c, 20261214);
      assert.deepEqual(again[0], exams[0]);
      assert.notDeepEqual(
        exams[0].generated.map((g) => g.question.stem),
        exams[1].generated.map((g) => g.question.stem),
      );
    });
  });
}

describe("Mẫu con mới mở rộng: đa dạng và render KaTeX", () => {
  const cases: { name: string; gen: (rng: ReturnType<typeof createRng>, i: number) => UnifiedQuestion; min: number }[] = [
    { name: "gt-1.6 vi phân cấp 2", gen: (rng) => gt16.generate(ctx(rng, 1, "giai-tich")), min: 60 },
    { name: "gt-1.8 tích phân từng phần", gen: (rng) => gt18.generate(ctx(rng, 1, "giai-tich")), min: 80 },
    { name: "gt-1.8 đổi biến", gen: (rng) => gt18.generate(ctx(rng, 0, "giai-tich")), min: 40 },
    { name: "gt-1.6 vi phân cấp 1", gen: (rng) => gt16.generate(ctx(rng, 0, "giai-tich")), min: 40 },
    { name: "gt-2.4 điểm dừng", gen: (rng) => gt24.generate(ctx(rng, 0, "giai-tich")), min: 60 },
    { name: "gt-2.4 cực trị (cubic / quartic)", gen: (rng) => gt24.generate(ctx(rng, 1, "giai-tich")), min: 40 },
    { name: "gt-2.4 cực trị đặc biệt", gen: (rng) => gt24.generate(ctx(rng, 2, "giai-tich")), min: 60 },
    { name: "gt-3.1 tách biến", gen: (rng) => gt31.generate(ctx(rng, 0, "giai-tich")), min: 80 },
    { name: "gt-3.2 đẳng cấp", gen: (rng) => gt32.generate(ctx(rng, 0, "giai-tich")), min: 60 },
    {
      name: "dstt-I.1 lũy thừa Jordan",
      gen: (rng) => dsttI1.build(ctx(rng, 0, "dai-so-tuyen-tinh"), "jordanPower").question,
      min: 15,
    },
    {
      name: "dstt-I.5 chọn cơ sở",
      gen: (rng) => dsttI5.build(ctx(rng, 0, "dai-so-tuyen-tinh"), "basisChoice").question,
      min: 50,
    },
  ];

  function ctx(rng: ReturnType<typeof createRng>, slot: number, subjectSlug: string) {
    return { rng, slot, id: uuidFromRng(rng), subjectSlug };
  }

  for (const { name, gen, min } of cases) {
    it(`${name}: ≥ ${min} stem khác nhau / 300 câu, đều render KaTeX`, () => {
      const stems = new Set<string>();
      let made = 0;
      for (let i = 0; i < 300; i++) {
        const rng = createRng(0xa5a5 + i * 7919);
        let q: UnifiedQuestion;
        try {
          q = gen(rng, i);
        } catch {
          continue; // generator lỗi ngẫu nhiên → engine sẽ thử lại; ở đây chỉ đếm câu sinh được
        }
        made++;
        stems.add(normalizeStem(q.stem));
        renderAll(q, `${name} #${i}`);
      }
      assert.ok(made >= 280, `${name}: chỉ sinh được ${made}/300 câu`);
      assert.ok(stems.size >= min, `${name}: chỉ ${stems.size} stem khác nhau`);
    });
  }
});

describe("Xếp thứ tự Dễ → Khó (order.ts)", () => {
  it("spreadByKey: không để hai mã giống nhau liền kề khi xếp được", () => {
    for (let seed = 0; seed < 200; seed++) {
      const rng = createRng(seed);
      const items = rng.shuffle(["A", "A", "A", "B", "B", "C", "C", "D"]);
      const out = spreadByKey(items, (x) => x);
      assert.deepEqual([...out].sort(), [...items].sort());
      for (let k = 1; k < out.length; k++) assert.notEqual(out[k], out[k - 1], `seed ${seed}: ${out.join("")}`);
    }
    // Không xếp được (A chiếm quá nửa) → vẫn trả đủ phần tử.
    assert.equal(spreadByKey(["A", "A", "A", "B"], (x) => x).length, 4);
  });

  it("orderByDifficulty: độ khó không giảm, trong mỗi nhóm thứ tự thay đổi theo seed", () => {
    const items = Array.from({ length: 30 }, (_, i) => ({ key: `g${i % 7}`, difficulty: ((i * 5) % 3) + 1 }));
    const orders = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const out = orderByDifficulty(items, (x) => x, createRng(seed).next);
      const levels = out.map((x) => x.difficulty);
      assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
      assert.equal(out.length, items.length);
      orders.add(out.map((x) => x.key).join(","));
    }
    assert.ok(orders.size >= 15, "thứ tự trong nhóm không được xáo");
    // Thiếu / sai độ khó → coi như 2.
    assert.equal(difficultyOf(null), 2);
    assert.equal(difficultyOf(undefined), 2);
  });
});

describe("Chống trùng stem trong engine", () => {
  /** Generator chỉ có `pool` stem khác nhau. */
  function narrowGenerator(id: string, pool: number): QuestionGenerator {
    return {
      id,
      code: id,
      title: id,
      type: "mcq",
      topic: id,
      generate: ({ rng, id: qid, subjectSlug }): McqQuestion => {
        const n = rng.int(1, pool);
        return {
          id: qid,
          subjectSlug,
          type: "mcq",
          topic: id,
          difficulty: 1,
          stem: `Tính $${n} + 1$.`,
          options: { A: `$${n + 1}$`, B: `$${n + 2}$`, C: `$${n + 3}$`, D: `$${n + 4}$` },
          answerKey: { correct: "A" },
          solution: `$${n} + 1 = ${n + 1}$.`,
        };
      },
    };
  }

  const blueprint = (count: number): ExamBlueprint => ({
    durationMinutes: 10,
    parts: [{ key: "I", title: "TN", type: "mcq", count, scoring: { kind: "per_question", points: 1 } }],
  });

  it("dạng có ít stem nhưng sinh nhiều câu trong đề vẫn 0% trùng (sinh lại với seed con mới)", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const idRng = createRng(seed + 99);
      const { generated } = assembleExam({
        subjectSlug: "giai-tich",
        blueprint: blueprint(5),
        engine: "generator",
        suite: { subjectSlug: "giai-tich", plans: { mcq: [{ generator: narrowGenerator("narrow", 6), count: 5 }] } },
        bankPool: [],
        rng: createRng(seed),
        newId: () => uuidFromRng(idRng),
        bankRandom: null,
      });
      const stems = generated.map((g) => g.question.stem);
      assert.equal(new Set(stems).size, 5, `seed ${seed}: ${stems.join(" | ")}`);
    }
  });

  it("generateQuestion: tránh stem cho trước, hết 20 lần thử thì vẫn trả câu hợp lệ", () => {
    const idRng = createRng(7);
    const opts = { rng: createRng(3), newId: () => uuidFromRng(idRng), subjectSlug: "giai-tich" };
    const avoid = new Set([1, 2, 3].map((n) => normalizeStem(`Tính $${n} + 1$.`)));
    const q = generateQuestion(narrowGenerator("n4", 4), 0, { ...opts, avoidStems: avoid });
    assert.equal(q.stem, "Tính $4 + 1$.");
    // Mọi stem đều bị cấm → không ném lỗi, không lặp vô hạn.
    const all = new Set([1, 2].map((n) => normalizeStem(`Tính $${n} + 1$.`)));
    assert.doesNotThrow(() => generateQuestion(narrowGenerator("n2", 2), 0, { ...opts, avoidStems: all }));
  });

  it("randomSeed (crypto.randomBytes): 1000 lần gọi cho 1000 seed khác nhau", () => {
    const seeds = Array.from({ length: 1000 }, () => randomSeed());
    assert.ok(seeds.every((s) => Number.isInteger(s) && s >= 0 && s <= 0xffffffff));
    assert.ok(new Set(seeds).size >= 999);
  });
});

describe("Luyện tập: slot xoay vòng và tránh 5 câu gần nhất", () => {
  it("vé (seed, slot) sinh lại đúng câu đã hiển thị", () => {
    for (const slot of [0, 1, 2, 3, 4, 5]) {
      const a = buildPracticeQuestion("giai-tich", gt18, 12345, slot);
      const b = buildPracticeQuestion("giai-tich", gt18, 12345, slot);
      assert.deepEqual(a, b);
    }
    // Slot quyết định nhánh: slot chẵn = đổi biến, slot lẻ = từng phần.
    assert.match(buildPracticeQuestion("giai-tich", gt18, 1, 1).solution ?? "", /từng phần/);
  });

  it("drawPracticeQuestion: không trùng stem với các câu gần nhất, slot xoay vòng khi sinh lại", () => {
    let next = 1000;
    const seeds = () => next++;
    const topic = fromQuestionGenerator(gt31, "giai-tich");
    const first = drawPracticeQuestion(topic, "standard_plus", [], seeds, 0);
    const recent = [stemKey(first.question)];
    for (let i = 0; i < 30; i++) {
      const draw = drawPracticeQuestion(topic, "standard_plus", recent, seeds, i % PRACTICE_SLOTS);
      assert.ok(!recent.includes(stemKey(draw.question)), `lần ${i}: lặp câu vừa làm`);
      assert.ok(draw.slot >= 0 && draw.slot < PRACTICE_SLOTS);
      assert.deepEqual(buildPracticeQuestion("giai-tich", gt31, draw.seed, draw.slot), draw.question);
      recent.push(stemKey(draw.question));
      if (recent.length > 5) recent.shift();
    }
  });

  it("vòng 6 slot phủ mọi nhánh slot % 2 và slot % 3 của dạng 2.4", () => {
    const stemsBySlot = Array.from({ length: PRACTICE_SLOTS }, (_, slot) =>
      buildPracticeQuestion("giai-tich", gt24, 777, slot),
    );
    // slot 0, 1, 2 cho ba nhóm biến thể khác nhau.
    const kinds = new Set(stemsBySlot.slice(0, 3).map((q) => q.solution?.slice(0, 20)));
    assert.equal(kinds.size, 3);
  });
});
