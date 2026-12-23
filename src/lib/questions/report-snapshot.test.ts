import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DSTT_SUITE } from "../generators/dstt";
import { generateQuestion } from "../generators/engine";
import { GIAI_TICH_SUITE } from "../generators/giai-tich";
import { createRng, uuidFromRng } from "../generators/random";
import type { QuestionGenerator } from "../generators/types";
import type { ExamSection } from "../types/exam";
import type { McqQuestion, QuestionResponse } from "../types/question";
import { buildReportSnapshot, chapterKeysOf } from "./report-snapshot";

function generate(generator: QuestionGenerator, subjectSlug: string, seed = 7) {
  const idRng = createRng(seed ^ 0x9e3779b9);
  return generateQuestion(generator, 0, { rng: createRng(seed), newId: () => uuidFromRng(idRng), subjectSlug });
}

const NOW = new Date("2026-12-15T00:00:00Z");

describe("buildReportSnapshot", () => {
  it("chụp đủ môn, chương, generator, đề, 4 phương án, đáp án đúng và đáp án sinh viên (MCQ)", () => {
    const generator = GIAI_TICH_SUITE.plans.mcq![0].generator;
    const q = generate(generator, "giai-tich") as McqQuestion;
    const wrong = (["A", "B", "C", "D"] as const).find((k) => k !== q.answerKey.correct)!;
    const sections: ExamSection[] = [
      { key: "I", title: "Trắc nghiệm", type: "mcq", scoring: { kind: "per_question", points: 0.25 } as never, questionIds: ["x", q.id] },
    ];
    const s = buildReportSnapshot({
      question: q,
      subject: { slug: "giai-tich", name: "Giải tích" },
      generatorId: generator.id,
      sections,
      response: { value: { type: "mcq", choice: wrong }, from: "saved" },
      now: NOW,
    });

    assert.equal(s.subject.name, "Giải tích");
    assert.equal(s.source, "generator");
    assert.equal(s.generatorId, generator.id);
    assert.equal(s.generatorCode, generator.code);
    assert.deepEqual(s.chapter?.keys, [generator.code.split(".")[0]]);
    assert.match(s.chapter!.label, /^Chương \d – /);
    assert.deepEqual(s.position, { sectionKey: "I", sectionTitle: "Trắc nghiệm", number: 2 });
    assert.equal(s.stem, q.stem);
    assert.deepEqual(s.options.map((o) => o.key), ["A", "B", "C", "D"]);
    assert.equal(s.options[0].text, q.options.A);
    assert.equal(s.correctAnswer.text, q.answerKey.correct);
    assert.deepEqual(s.studentAnswer, { text: wrong, raw: { type: "mcq", choice: wrong }, from: "saved" });
    assert.equal(s.capturedAt, NOW.toISOString());
  });

  it("câu chưa trả lời → studentAnswer = null", () => {
    const generator = GIAI_TICH_SUITE.plans.mcq![0].generator;
    const q = generate(generator, "giai-tich");
    for (const value of [undefined, { type: "mcq", choice: null } as QuestionResponse]) {
      const s = buildReportSnapshot({
        question: q,
        subject: { slug: "giai-tich", name: "Giải tích" },
        generatorId: generator.id,
        response: { value, from: "client" },
      });
      assert.equal(s.studentAnswer, null);
    }
  });

  it("Đúng/Sai và Trả lời ngắn (ĐSTT): đáp án dạng chữ / LaTeX, chương theo ma trận đề", () => {
    const tfGen = DSTT_SUITE.plans.true_false![0].generator;
    const tf = buildReportSnapshot({
      question: generate(tfGen, "dai-so-tuyen-tinh"),
      subject: { slug: "dai-so-tuyen-tinh", name: "Đại số tuyến tính" },
      generatorId: tfGen.id,
      response: { value: { type: "true_false", values: { a: true } }, from: "client" },
    });
    assert.equal(tf.options.length, 4);
    assert.match(tf.correctAnswer.text, /^a\) (Đúng|Sai) · b\) (Đúng|Sai) · c\) (Đúng|Sai) · d\) (Đúng|Sai)$/);
    assert.equal(tf.studentAnswer?.text, "a) Đúng · b) — · c) — · d) —");
    assert.deepEqual(tf.chapter?.keys, chapterKeysOf("dai-so-tuyen-tinh", tfGen.code));

    const saGen = DSTT_SUITE.plans.short_answer![0].generator;
    const sa = buildReportSnapshot({
      question: generate(saGen, "dai-so-tuyen-tinh"),
      subject: { slug: "dai-so-tuyen-tinh", name: "Đại số tuyến tính" },
      generatorId: saGen.id,
    });
    assert.equal(sa.options.length, 0);
    assert.match(sa.correctAnswer.text, /^\$.+\$$/);
    assert.ok(sa.subtype);
  });

  it("câu ngân hàng (không có generator) → source bank, không có chương", () => {
    const generator = GIAI_TICH_SUITE.plans.mcq![0].generator;
    const s = buildReportSnapshot({
      question: generate(generator, "giai-tich"),
      subject: { slug: "giai-tich", name: "Giải tích" },
      generatorId: null,
    });
    assert.equal(s.source, "bank");
    assert.equal(s.chapter, null);
    assert.equal(s.generatorCode, null);
  });

  it("mọi generator đều suy ra được chương", () => {
    for (const suite of [GIAI_TICH_SUITE, DSTT_SUITE]) {
      for (const items of Object.values(suite.plans)) {
        for (const { generator } of items ?? []) {
          assert.ok(chapterKeysOf(suite.subjectSlug, generator.code).length > 0, generator.id);
        }
      }
    }
  });
});
