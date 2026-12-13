import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SUBJECT_CATALOG } from "../../data/subjects";
import { gradeAttempt } from "../grading/grade";
import { tallyLabel, tallySections } from "../grading/tally";
import { examBlueprintSchema } from "../schemas";
import type { ExamBlueprint } from "../types/exam";
import type { AnswerSheet, UnifiedQuestion } from "../types/question";
import { blueprintMaxScore, buildSections, DAI_SO_TUYEN_TINH_BLUEPRINT, GIAI_TICH_BLUEPRINT } from "./blueprint";

const partMax = (b: ExamBlueprint) =>
  b.parts.map((p) => p.count * (p.scoring.kind === "per_question" ? p.scoring.points : p.scoring.scale[4]));

describe("Cấu trúc đề 2 môn đang mở", () => {
  it("Giải tích BS0.003.2: 50 phút, 1 Phần 40 câu trắc nghiệm × 0,25 = 10 điểm", () => {
    const b = examBlueprintSchema.parse(GIAI_TICH_BLUEPRINT);
    assert.equal(b.durationMinutes, 50);
    assert.equal(b.parts.length, 1);
    assert.deepEqual(
      { type: b.parts[0].type, count: b.parts[0].count, scoring: b.parts[0].scoring },
      { type: "mcq", count: 40, scoring: { kind: "per_question", points: 0.25 } },
    );
    assert.equal(blueprintMaxScore(b), 10);
    assert.equal(b.scoringNote, undefined);
  });

  it("Đại số tuyến tính BS0.102.2: 60 phút, barem 2 – 4 – 4", () => {
    const b = examBlueprintSchema.parse(DAI_SO_TUYEN_TINH_BLUEPRINT);
    assert.equal(b.durationMinutes, 60);
    assert.deepEqual(
      b.parts.map((p) => [p.key, p.type, p.count]),
      [
        ["I", "mcq", 8],
        ["II", "true_false", 4],
        ["III", "short_answer", 4],
      ],
    );
    assert.deepEqual(b.parts[0].scoring, { kind: "per_question", points: 0.25 });
    assert.deepEqual(b.parts[1].scoring, { kind: "true_false_scale", scale: [0, 0.1, 0.25, 0.5, 1] });
    assert.deepEqual(b.parts[2].scoring, { kind: "per_question", points: 1 });
    assert.deepEqual(partMax(b), [2, 4, 4]);
    assert.equal(blueprintMaxScore(b), 10);
    assert.equal(b.scoringNote, "Barem tạm tính 2–4–4");
  });

  it("danh mục môn: Giải tích và ĐSTT đều sinh đề bằng generator", () => {
    const gt = SUBJECT_CATALOG.find((s) => s.slug === "giai-tich")!;
    const ds = SUBJECT_CATALOG.find((s) => s.slug === "dai-so-tuyen-tinh")!;
    assert.equal(gt.engineType, "generator");
    assert.equal(gt.examConfig, GIAI_TICH_BLUEPRINT);
    assert.equal(ds.engineType, "generator");
    assert.equal(ds.examConfig, DAI_SO_TUYEN_TINH_BLUEPRINT);
    for (const s of SUBJECT_CATALOG) {
      if (s.status === "active") assert.ok(s.examConfig, `${s.slug} thiếu cấu trúc đề`);
      if (s.examConfig) examBlueprintSchema.parse(s.examConfig);
    }
  });

  it("schema từ chối ghi chú barem quá dài", () => {
    assert.equal(examBlueprintSchema.safeParse({ ...GIAI_TICH_BLUEPRINT, scoringNote: "x".repeat(121) }).success, false);
  });
});

// ---------------------------------------------------------------------------
// Chấm + thống kê thô một đề ĐSTT tổng hợp
// ---------------------------------------------------------------------------

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const DS = "dai-so-tuyen-tinh";

const questions: UnifiedQuestion[] = [
  ...Array.from({ length: 8 }, (_, i): UnifiedQuestion => ({
    id: uuid(100 + i),
    subjectSlug: DS,
    type: "mcq",
    stem: `Câu ${i + 1}`,
    options: { A: "1", B: "2", C: "3", D: "4" },
    answerKey: { correct: "A" },
  })),
  ...Array.from({ length: 4 }, (_, i): UnifiedQuestion => ({
    id: uuid(200 + i),
    subjectSlug: DS,
    type: "true_false",
    stem: `Câu ${i + 1}`,
    statements: { a: "a", b: "b", c: "c", d: "d" },
    answerKey: { correct: { a: true, b: false, c: true, d: false } },
  })),
  ...Array.from({ length: 4 }, (_, i): UnifiedQuestion => ({
    id: uuid(300 + i),
    subjectSlug: DS,
    type: "short_answer",
    stem: `Câu ${i + 1}`,
    spec: { subtype: "scalar" },
    answerKey: { subtype: "scalar", value: 5 },
  })),
];
const byId = new Map(questions.map((q) => [q.id, q]));
const sections = buildSections(DAI_SO_TUYEN_TINH_BLUEPRINT, questions, null);

function sheet(mcqCorrect: number, tfCorrectPerQuestion: number[], shortCorrect: number): AnswerSheet {
  const out: AnswerSheet = {};
  const tfKeys = ["a", "b", "c", "d"] as const;
  const truth = { a: true, b: false, c: true, d: false };
  questions.forEach((q) => {
    const idx = Number(q.id.slice(-3)) % 100;
    if (q.type === "mcq") out[q.id] = { type: "mcq", choice: idx < mcqCorrect ? "A" : "B" };
    if (q.type === "true_false") {
      const k = tfCorrectPerQuestion[idx] ?? 0;
      out[q.id] = { type: "true_false", values: Object.fromEntries(tfKeys.map((s, j) => [s, j < k ? truth[s] : !truth[s]])) };
    }
    if (q.type === "short_answer") {
      out[q.id] = { type: "short_answer", subtype: "scalar", value: idx < shortCorrect ? "5" : "4" };
    }
  });
  return out;
}

describe("Chấm ĐSTT theo barem 2 – 4 – 4 và thống kê thô", () => {
  it("làm đúng hết → 10 điểm", () => {
    const result = gradeAttempt(sections, byId, sheet(8, [4, 4, 4, 4], 4));
    assert.equal(result.score, 10);
    assert.equal(result.maxScore, 10);
    assert.deepEqual(
      result.sections.map((s) => [s.key, s.score, s.maxScore]),
      [
        ["I", 2, 2],
        ["II", 4, 4],
        ["III", 4, 4],
      ],
    );
  });

  it("đúng/sai lũy tiến: 1 ý 0,1 · 2 ý 0,25 · 3 ý 0,5 · 4 ý 1,0", () => {
    const result = gradeAttempt(sections, byId, sheet(5, [1, 2, 3, 4], 2));
    const tf = result.sections.find((s) => s.key === "II")!;
    assert.equal(tf.score, 1.85);
    assert.equal(result.sections.find((s) => s.key === "I")!.score, 1.25);
    assert.equal(result.sections.find((s) => s.key === "III")!.score, 2);
    assert.equal(result.score, 5.1);

    const tallies = tallySections(sections, result);
    assert.deepEqual(
      tallies.map((t) => [t.key, t.unit, t.correct, t.total, t.score, t.maxScore]),
      [
        ["I", "question", 5, 8, 1.25, 2],
        ["II", "statement", 10, 16, 1.85, 4],
        ["III", "question", 2, 4, 2, 4],
      ],
    );
    assert.equal(tallies[1].fullyCorrect, 1);
    assert.deepEqual(tallies.map(tallyLabel), ["5/8 câu đúng", "10/16 ý đúng", "2/4 câu đúng"]);
  });

  it("bỏ trống được tính 0 câu/ý đúng", () => {
    const result = gradeAttempt(sections, byId, {});
    const tallies = tallySections(sections, result);
    assert.deepEqual(
      tallies.map((t) => [t.correct, t.total]),
      [
        [0, 8],
        [0, 16],
        [0, 4],
      ],
    );
    assert.equal(result.score, 0);
  });
});
