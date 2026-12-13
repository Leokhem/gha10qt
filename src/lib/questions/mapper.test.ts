import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Json } from "../supabase/database.types";
import type { ShortAnswerQuestion } from "../types/question";
import { toQuestionColumns, toUnifiedQuestion } from "./mapper";

const diagonalQuestion = (specDiagonal: boolean, keyUnordered: boolean): ShortAnswerQuestion =>
  ({
    id: "3f1c2a4e-5b6d-4e7f-8a9b-0c1d2e3f4a5b",
    subjectSlug: "dai-so-tuyen-tinh",
    type: "short_answer",
    stem: "Hãy xác định ma trận đường chéo đồng dạng với $A$.",
    solution: "",
    spec: { subtype: "matrix", rows: 2, cols: 2, ...(specDiagonal ? { diagonal: true } : {}) },
    answerKey: {
      subtype: "matrix",
      value: [
        [1, 0],
        [0, 7],
      ],
      ...(keyUnordered ? { unorderedDiagonal: true } : {}),
    },
  }) as ShortAnswerQuestion;

function roundTrip(q: ShortAnswerQuestion) {
  const columns = toQuestionColumns(q);
  return toUnifiedQuestion(
    { ...columns, content: columns.content as unknown as Json, answer_key: columns.answer_key as unknown as Json },
    q.subjectSlug,
  );
}

describe("mapper — ma trận đường chéo", () => {
  it("giữ nguyên spec.diagonal và unorderedDiagonal qua vòng cột DB", () => {
    const back = roundTrip(diagonalQuestion(true, true));
    assert.equal(back.type, "short_answer");
    if (back.type !== "short_answer") return;
    assert.deepEqual(back.spec, { subtype: "matrix", rows: 2, cols: 2, diagonal: true });
    assert.equal(back.answerKey.subtype === "matrix" && back.answerKey.unorderedDiagonal, true);
  });

  it("từ chối câu có spec.diagonal và unorderedDiagonal không đi cùng nhau", () => {
    assert.throws(() => roundTrip(diagonalQuestion(true, false)), /đi cùng nhau/);
    assert.throws(() => roundTrip(diagonalQuestion(false, true)), /đi cùng nhau/);
    assert.doesNotThrow(() => roundTrip(diagonalQuestion(false, false)));
  });
});
