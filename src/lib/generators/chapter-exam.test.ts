/**
 * "Đề luyện theo chương": Giải tích chọn 1 chương / 2 chương vẫn ra đủ 40 câu, không
 * lỗi, không treo (giới hạn thử lại chống trùng), đúng tỷ trọng, phủ mọi dạng và xếp
 * Dễ → Khó; Đại số tuyến tính chỉ gồm câu thuộc chương đã chọn, thời gian & điểm
 * tính theo các Phần được sinh.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { blueprintMaxScore, DAI_SO_TUYEN_TINH_BLUEPRINT, GIAI_TICH_BLUEPRINT } from "../exam/blueprint";
import { chapterListLabel, examLabelOf, normalizeChapterKeys } from "../exam/chapters";
import {
  apportion,
  buildChapterExamPlan,
  CHAPTER_EXAM_DUPLICATE_RETRIES,
  DSTT_ITEM_CHAPTERS,
} from "./chapter-exam";
import { DSTT_SUITE } from "./dstt";
import { assembleExam } from "./engine";
import { difficultyOf } from "./order";
import { createRng, uuidFromRng } from "./random";
import { GeneratorError } from "./types";
import { normalizeStem } from "./validate";

function assemble(slug: string, keys: string[], seed: number) {
  const base = slug === "giai-tich" ? GIAI_TICH_BLUEPRINT : DAI_SO_TUYEN_TINH_BLUEPRINT;
  const plan = buildChapterExamPlan(slug, base, keys);
  const idRng = createRng(seed ^ 0x5bd1e995);
  const started = Date.now();
  const exam = assembleExam({
    subjectSlug: slug,
    blueprint: plan.blueprint,
    engine: "generator",
    suite: plan.suite,
    bankPool: [],
    rng: createRng(seed),
    newId: () => uuidFromRng(idRng),
    maxDuplicateRetries: CHAPTER_EXAM_DUPLICATE_RETRIES,
  });
  return { plan, exam, ms: Date.now() - started };
}

describe("apportion — chia số câu theo tỷ trọng", () => {
  it("tổng luôn đúng, tỷ lệ giữ nguyên khi chia hết", () => {
    assert.deepEqual(apportion([1, 1, 1, 1, 2, 2], 40), [5, 5, 5, 5, 10, 10]);
    assert.deepEqual(apportion([2, 2, 1, 3, 2], 40), [8, 8, 4, 12, 8]);
    for (const total of [1, 7, 13, 40]) {
      const out = apportion([2, 2, 2, 1, 2, 2, 1, 2], total);
      assert.equal(
        out.reduce((a, b) => a + b, 0),
        total,
      );
    }
  });

  it("mỗi dạng có ít nhất 1 câu khi đủ chỗ", () => {
    const out = apportion([10, 1, 1], 3);
    assert.deepEqual(out, [1, 1, 1]);
  });
});

describe("Đề luyện theo chương — Giải tích", () => {
  const CASES: { keys: string[]; title: string }[] = [
    { keys: ["3"], title: "chỉ 1 chương (Chương 3, 6 dạng)" },
    { keys: ["1"], title: "chỉ 1 chương (Chương 1, 8 dạng)" },
    { keys: ["4"], title: "chỉ 1 chương (Chương 4, 5 dạng)" },
    { keys: ["2", "4"], title: "2 chương (Chương 2 + Chương 4)" },
    { keys: ["1", "3"], title: "2 chương (Chương 1 + Chương 3)" },
  ];

  for (const { keys, title } of CASES) {
    it(`${title}: đủ 40 câu, 60 phút, đúng chương, phủ mọi dạng, Dễ → Khó, không treo`, () => {
      for (let round = 0; round < 3; round++) {
        const { plan, exam, ms } = assemble("giai-tich", keys, 0xc0ffee + round * 7919 + keys.length);
        assert.equal(plan.blueprint.durationMinutes, 60);
        assert.equal(blueprintMaxScore(plan.blueprint), 10);
        assert.equal(exam.sections.length, 1);
        assert.equal(exam.sections[0].questionIds.length, 40, "phải đủ 40 câu");
        assert.equal(exam.generated.length, 40);
        assert.ok(ms < 20_000, `sinh đề quá lâu: ${ms} ms`);

        // Chỉ gồm câu thuộc chương đã chọn, và mọi dạng của các chương đó đều xuất hiện.
        const chapterOf = (id: string) => id.replace(/^gt-/, "").split(".")[0];
        for (const g of exam.generated) assert.ok(keys.includes(chapterOf(g.generatorId)), g.generatorId);
        const expectedForms = new Set(plan.suite.plans.mcq!.map((p) => p.generator.id));
        assert.deepEqual(new Set(exam.generated.map((g) => g.generatorId)), expectedForms);

        // Đúng tỷ trọng: số câu mỗi dạng bằng phân bổ của kế hoạch.
        const counts = new Map<string, number>();
        for (const g of exam.generated) counts.set(g.generatorId, (counts.get(g.generatorId) ?? 0) + 1);
        for (const p of plan.suite.plans.mcq!) assert.equal(counts.get(p.generator.id), p.count, p.generator.id);

        // Dễ → Khó.
        const levels = exam.generated.map((g) => difficultyOf(g.question.difficulty));
        for (let i = 1; i < levels.length; i++) assert.ok(levels[i - 1] <= levels[i], `độ khó giảm ở câu ${i + 1}`);

        // UUID không trùng; stem phần lớn khác nhau (fallback chỉ khi hết không gian tham số).
        assert.equal(new Set(exam.sections[0].questionIds).size, 40);
        const unique = new Set(exam.generated.map((g) => normalizeStem(g.question.stem))).size;
        assert.ok(unique >= 30, `quá nhiều câu trùng stem: ${unique}/40 khác nhau`);
      }
    });
  }

  it("2 chương: các chương được trộn trong cùng mức độ khó", () => {
    let mixed = 0;
    for (let round = 0; round < 5; round++) {
      const { exam } = assemble("giai-tich", ["2", "4"], 1234 + round);
      const firstTen = exam.generated.slice(0, 10).map((g) => g.generatorId.replace(/^gt-/, "").split(".")[0]);
      if (new Set(firstTen).size > 1) mixed++;
    }
    assert.ok(mixed >= 1, "đề 2 chương không trộn chương nào");
  });

  it("từ chối chương không hợp lệ / rỗng", () => {
    assert.throws(() => buildChapterExamPlan("giai-tich", GIAI_TICH_BLUEPRINT, []), GeneratorError);
    assert.throws(() => buildChapterExamPlan("giai-tich", GIAI_TICH_BLUEPRINT, ["9"]), GeneratorError);
    assert.throws(() => buildChapterExamPlan("triet-hoc-mac-lenin", GIAI_TICH_BLUEPRINT, ["1"]), GeneratorError);
  });
});

describe("Đề luyện theo chương — Đại số tuyến tính", () => {
  it("mọi câu của ma trận đề chuẩn đều đã gán chương", () => {
    for (const plan of Object.values(DSTT_SUITE.plans)) {
      for (const item of plan ?? []) assert.ok(DSTT_ITEM_CHAPTERS[item.generator.code], item.generator.code);
    }
  });

  it("chọn đủ 6 chương = đề chuẩn 8 – 4 – 4, 60 phút, 10 điểm", () => {
    const { plan, exam } = assemble("dai-so-tuyen-tinh", ["1", "2", "3", "4", "5", "6"], 42);
    assert.deepEqual(
      plan.blueprint.parts.map((p) => p.count),
      [8, 4, 4],
    );
    assert.equal(plan.blueprint.durationMinutes, 60);
    assert.equal(blueprintMaxScore(plan.blueprint), 10);
    assert.deepEqual(
      exam.sections.map((s) => s.questionIds.length),
      [8, 4, 4],
    );
  });

  it("chỉ Chương 6: 2 MCQ – 1 Đ/S – 1 TLN, 2,5 điểm, 15 phút", () => {
    const { plan, exam } = assemble("dai-so-tuyen-tinh", ["6"], 7);
    assert.deepEqual(
      exam.sections.map((s) => [s.key, s.questionIds.length]),
      [
        ["I", 2],
        ["II", 1],
        ["III", 1],
      ],
    );
    assert.equal(blueprintMaxScore(plan.blueprint), 2.5);
    assert.equal(plan.blueprint.durationMinutes, 15);
    for (const g of exam.generated) {
      assert.ok(["dstt-I.7", "dstt-I.8", "dstt-II.4", "dstt-c16"].includes(g.generatorId), g.generatorId);
    }
  });

  it("Chương 3 + Chương 4: chỉ các câu thuộc 2 chương, thời gian ≤ 60 phút", () => {
    for (let round = 0; round < 5; round++) {
      const { plan, exam } = assemble("dai-so-tuyen-tinh", ["3", "4"], 99 + round);
      assert.deepEqual(
        plan.blueprint.parts.map((p) => p.count),
        [2, 2, 2],
      );
      // I.4, I.5 · II.2, II.3 · C14, C15  → 1 + 2 + 1 = 4 điểm (barem 4–4–2) → 24 phút → 25 phút.
      assert.equal(blueprintMaxScore(plan.blueprint), 4);
      assert.equal(plan.blueprint.durationMinutes, 25);
      assert.equal(exam.generated.length, 6);
    }
  });
});

describe("Nhãn đề theo chương", () => {
  it("chuẩn hóa và ghi tên chương", () => {
    assert.deepEqual(normalizeChapterKeys("giai-tich", ["3", "1", "3"]), ["1", "3"]);
    assert.equal(normalizeChapterKeys("giai-tich", ["7"]), null);
    assert.equal(normalizeChapterKeys("giai-tich", []), null);
    assert.equal(chapterListLabel("giai-tich", ["1", "3"]), "Chương 1, Chương 3");
    assert.equal(examLabelOf("giai-tich", "standard", []), null);
    assert.equal(examLabelOf("giai-tich", "chapters", ["2"]), "Đề luyện theo chương: Chương 2");
  });
});
