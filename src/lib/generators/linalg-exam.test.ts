import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DAI_SO_TUYEN_TINH_BLUEPRINT } from "../exam/blueprint";
import { EUCLID_MODES, LINALG_SLUG, linalgExamLabels, linalgOptionsSchema, type EuclidMode } from "../exam/linalg-options";
import { gradeAttempt } from "../grading/grade";
import { SAMPLE_TEMPLATES } from "../math/linear-algebra/exam-generator";
import { DIFFICULTIES, type Difficulty } from "../math/linear-algebra/types";
import {
  fullFromSnapshot,
  parseAnswerSnapshot,
  parseQuestionSnapshot,
  publicFromSnapshot,
  toSnapshot,
} from "../questions/snapshot";
import type { AnswerSheet, QuestionResponse, UnifiedQuestion } from "../types/question";
import { assembleLinalgExam } from "./linalg-exam";
import { createRng, uuidFromRng } from "./random";

const build = (seed: number, difficulty: Difficulty, euclid: EuclidMode) => {
  const idRng = createRng(seed ^ 0x9e3779b9);
  return assembleLinalgExam({
    subjectSlug: LINALG_SLUG,
    blueprint: DAI_SO_TUYEN_TINH_BLUEPRINT,
    options: { difficulty, euclid },
    seed,
    newId: () => uuidFromRng(idRng),
  });
};

function ideal(q: UnifiedQuestion): QuestionResponse {
  if (q.type === "mcq") return { type: "mcq", choice: q.answerKey.correct };
  if (q.type === "true_false") return { type: "true_false", values: q.answerKey.correct };
  assert.equal(q.answerKey.subtype, "scalar");
  return { type: "short_answer", subtype: "scalar", value: String((q.answerKey as { value: number }).value) };
}

describe("Ráp đề Đại số tuyến tính 4-4-2", () => {
  for (const difficulty of DIFFICULTIES) {
    for (const euclid of EUCLID_MODES) {
      it(`${difficulty} · euclid ${euclid}: đúng cấu trúc, đúng phạm vi, làm đúng hết được 10 điểm`, async () => {
        const euclidCounts = { off: [0, 0, 0], mixed: [2, 1, 1], only: [8, 4, 4] }[euclid];
        for (let seed = 0; seed < 60; seed++) {
          const { sections, generated } = await build(seed, difficulty, euclid);
          assert.deepEqual(sections.map((s) => [s.key, s.type, s.questionIds.length]), [
            ["I", "mcq", 8],
            ["II", "true_false", 4],
            ["III", "short_answer", 4],
          ]);
          const byId = new Map(generated.map((g) => [g.question.id, g]));
          assert.equal(byId.size, 16);
          assert.equal(new Set(generated.map((g) => g.question.stem)).size, 16, `seed ${seed}: trùng câu`);
          assert.deepEqual(
            sections.map((s) => s.questionIds.filter((id) => byId.get(id)!.metadata!.isEuclid).length),
            euclidCounts,
          );
          assert.ok(generated.every((g) => g.metadata!.difficulty === difficulty && g.metadata!.templateId === g.generatorId));

          const questions = new Map(generated.map((g) => [g.question.id, g.question]));
          const answers: AnswerSheet = Object.fromEntries([...questions].map(([id, q]) => [id, ideal(q)]));
          const result = gradeAttempt(sections, questions, answers);
          assert.equal(result.score, 10);
          assert.deepEqual(result.sections.map((s) => s.maxScore), [4, 4, 2]);
        }
      });
    }
  }

  it("đề không có Euclid gồm đúng 16 dạng của đề mẫu, đúng thứ tự; bật Euclid thì giữ nguyên thứ tự các câu còn lại", async () => {
    const order = [...SAMPLE_TEMPLATES.part1, ...SAMPLE_TEMPLATES.part2, ...SAMPLE_TEMPLATES.part3].map((t) => t.templateId);
    for (const difficulty of DIFFICULTIES) {
      for (let seed = 0; seed < 20; seed++) {
        const ids = async (euclid: EuclidMode) => (await build(seed, difficulty, euclid)).generated.map((g) => g.generatorId);
        assert.deepEqual(await ids("off"), order);
        const kept = (await ids("mixed")).filter((id) => !id.startsWith("eu_"));
        assert.deepEqual(kept, order.filter((id) => kept.includes(id)));
      }
    }
  });

  it("cùng seed → cùng đề", async () => {
    assert.deepEqual(await build(7, "hard", "mixed"), await build(7, "hard", "mixed"));
  });

  it("templateId/seed chỉ nằm trong answer_snapshot; phần client đọc được không có seed", async () => {
    const { generated } = await build(3, "hard", "mixed");
    const raw = toSnapshot(generated);
    assert.doesNotMatch(JSON.stringify(raw.questions), /seed/i);
    // Vòng qua JSON + zod như khi đọc từ database.
    const questions = parseQuestionSnapshot(JSON.parse(JSON.stringify(raw.questions)));
    const answers = parseAnswerSnapshot(JSON.parse(JSON.stringify(raw.answers)));
    for (const g of generated) assert.deepEqual(answers[g.question.id].metadata, g.metadata);
    assert.equal(fullFromSnapshot(questions, answers, LINALG_SLUG).length, 16);
    assert.deepEqual(linalgExamLabels(publicFromSnapshot(questions, LINALG_SLUG)), ["Đề Khó", "Có Không gian Euclid"]);
  });

  it("nhãn đề: đề không có Euclid thì không nhắc tới Euclid", async () => {
    const labels = async (d: Difficulty, e: EuclidMode) => linalgExamLabels((await build(1, d, e)).generated.map((g) => g.question));
    assert.deepEqual(await labels("standard_plus", "off"), ["Đề Bình thường+"]);
    assert.deepEqual(await labels("hard", "only"), ["Đề Khó", "Chuyên đề Không gian Euclid"]);
    assert.deepEqual(linalgExamLabels([{ tags: ["dstt-I.1"] }]), []);
  });

  it("lựa chọn từ form: thiếu → mặc định, giá trị lạ → từ chối", () => {
    assert.deepEqual(linalgOptionsSchema.parse({}), { difficulty: "standard_plus", euclid: "off" });
    assert.equal(linalgOptionsSchema.safeParse({ difficulty: "easy" }).success, false);
    assert.equal(linalgOptionsSchema.safeParse({ euclid: "all" }).success, false);
  });
});
