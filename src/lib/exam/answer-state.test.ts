import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { MatrixResponse, PublicQuestion } from "../types/question";
import { answerState } from "./answer-state";

const matrixQuestion = (diagonal: boolean): PublicQuestion => ({
  id: "q-matrix",
  subjectSlug: "dai-so-tuyen-tinh",
  type: "short_answer",
  stem: "Ma trận đường chéo đồng dạng với A?",
  spec: { subtype: "matrix", rows: 3, cols: 3, ...(diagonal ? { diagonal: true } : {}) },
});

const cells = (rows: string[][]): MatrixResponse => ({ type: "short_answer", subtype: "matrix", cells: rows });

describe("answerState — câu ma trận", () => {
  const diag = cells([
    ["3", "", ""],
    ["", "2", ""],
    ["", "", "3"],
  ]);
  const partialDiag = cells([
    ["3", "", ""],
    ["", "", ""],
    ["", "", "3"],
  ]);
  const offOnly = cells([
    ["", "1", ""],
    ["", "", ""],
    ["", "", ""],
  ]);
  const blank = cells([
    ["", "", ""],
    ["", "", ""],
    ["", "", ""],
  ]);

  it("ma trận đường chéo: điền đủ đường chéo là đã làm, ô ngoài đường chéo có thể bỏ trống", () => {
    const q = matrixQuestion(true);
    assert.equal(answerState(q, diag), "complete");
    assert.equal(answerState(q, partialDiag), "partial");
    assert.equal(answerState(q, offOnly), "partial");
    assert.equal(answerState(q, blank), "empty");
  });

  it("ma trận thường: phải điền đủ mọi ô", () => {
    const q = matrixQuestion(false);
    assert.equal(answerState(q, diag), "partial");
    assert.equal(answerState(q, blank), "empty");
    assert.equal(answerState(q, cells([["1", "0", "0"], ["0", "1", "0"], ["0", "0", "1"]])), "complete");
  });
});
