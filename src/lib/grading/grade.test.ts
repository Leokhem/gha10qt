import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSections, DEFAULT_MATH_BLUEPRINT } from "../exam/blueprint";
import type { ExamSection } from "../types/exam";
import type { ShortAnswerKey, ShortAnswerResponse, UnifiedQuestion } from "../types/question";
import { gradeAttempt, gradeQuestion, gradeShortAnswer } from "./grade";
import { clausesToSet, setsEqual } from "./intervals";
import { rank, sameAffineSet } from "./linalg";
import { parseNumber } from "./number";

const sa = <T extends ShortAnswerResponse["subtype"]>(
  subtype: T,
  rest: Omit<Extract<ShortAnswerResponse, { subtype: T }>, "type" | "subtype">,
) => ({ type: "short_answer", subtype, ...rest }) as Extract<ShortAnswerResponse, { subtype: T }>;

describe("parseNumber", () => {
  it("đọc số thập phân với dấu phẩy hoặc dấu chấm", () => {
    assert.equal(parseNumber("0,5"), 0.5);
    assert.equal(parseNumber(" -2.25 "), -2.25);
    assert.equal(parseNumber(".5"), 0.5);
    assert.equal(parseNumber("−3"), -3);
  });
  it("đọc phân số", () => {
    assert.equal(parseNumber("1/2"), 0.5);
    assert.equal(parseNumber("-3/4"), -0.75);
    assert.equal(parseNumber("1/0"), null);
  });
  it("đọc phân số có dấu ở tử hoặc mẫu, tử/mẫu thập phân và ký hiệu Unicode", () => {
    assert.equal(parseNumber("3/-4"), -0.75);
    assert.equal(parseNumber("-3/-4"), 0.75);
    assert.equal(parseNumber("+5/2"), 2.5);
    assert.equal(parseNumber("−3/4"), -0.75);
    assert.equal(parseNumber("1⁄4"), 0.25);
    assert.equal(parseNumber("1,5/3"), 0.5);
    assert.equal(parseNumber(" 7 / 2 "), 3.5);
    assert.equal(parseNumber("-0,25"), -0.25);
    assert.equal(parseNumber("12"), 12);
  });
  it("từ chối chuỗi rác", () => {
    assert.equal(parseNumber(""), null);
    assert.equal(parseNumber("abc"), null);
    assert.equal(parseNumber("1,2,3"), null);
    assert.equal(parseNumber("2x"), null);
    assert.equal(parseNumber("1 1/2"), null);
    assert.equal(parseNumber("1/2/3"), null);
    assert.equal(parseNumber("--2"), null);
    assert.equal(parseNumber("/2"), null);
  });
});

describe("intervals (condition)", () => {
  it("m ≥ 3 ≡ (m > 3 hoặc m = 3)", () => {
    const a = clausesToSet([{ op: ">=", value: 3 }], "and");
    const b = clausesToSet(
      [
        { op: ">", value: 3 },
        { op: "=", value: 3 },
      ],
      "or",
    );
    assert.ok(setsEqual(a, b));
  });
  it("m ≠ 2 và m ≠ −2 không phụ thuộc thứ tự", () => {
    const a = clausesToSet(
      [
        { op: "!=", value: 2 },
        { op: "!=", value: -2 },
      ],
      "and",
    );
    const b = clausesToSet(
      [
        { op: "!=", value: -2 },
        { op: "!=", value: 2 },
      ],
      "and",
    );
    assert.ok(setsEqual(a, b));
    assert.equal(a.length, 3);
  });
  it("phân biệt khoảng đóng và mở", () => {
    const a = clausesToSet([{ op: ">", value: 3 }], "and");
    const b = clausesToSet([{ op: ">=", value: 3 }], "and");
    assert.ok(!setsEqual(a, b));
  });
  it("−1 < m < 2 khác m < 2", () => {
    const a = clausesToSet(
      [
        { op: ">", value: -1 },
        { op: "<", value: 2 },
      ],
      "and",
    );
    const b = clausesToSet([{ op: "<", value: 2 }], "and");
    assert.ok(!setsEqual(a, b));
  });
});

describe("linalg", () => {
  it("rank", () => {
    assert.equal(rank([[1, 2, 3], [2, 4, 6], [1, 0, 1]]), 2);
    assert.equal(rank([]), 0);
    assert.equal(rank([[0, 0]]), 0);
  });
  it("cùng một đường thẳng với cách tham số hóa khác nhau", () => {
    // x = 2 − 2t, y = −1 + t, z = t   vs   x = −2s, y = s, z = 1 + s  (s = t − 1)
    assert.ok(sameAffineSet([2, -1, 0], [[-2, 1, 1]], [0, 0, 1], [[-2, 1, 1]]));
    assert.ok(sameAffineSet([2, -1, 0], [[-2, 1, 1]], [2, -1, 0], [[4, -2, -2]]));
    assert.ok(!sameAffineSet([2, -1, 0], [[-2, 1, 1]], [2, -1, 1], [[-2, 1, 1]]));
  });
});

describe("gradeShortAnswer", () => {
  it("scalar với sai số", () => {
    const key = { subtype: "scalar", value: 0.5 } as const;
    assert.equal(gradeShortAnswer(key, sa("scalar", { value: "1/2" })), "correct");
    assert.equal(gradeShortAnswer(key, sa("scalar", { value: "0,51" })), "incorrect");
    assert.equal(gradeShortAnswer(key, sa("scalar", { value: "  " })), "unanswered");
    const rounded = { subtype: "scalar", value: 0.33, tolerance: { abs: 0.005 } } as const;
    assert.equal(gradeShortAnswer(rounded, sa("scalar", { value: "0,333" })), "correct");
  });
  it("matrix", () => {
    const key = { subtype: "matrix", value: [[3, -1], [-5, 2]] } as const satisfies Parameters<typeof gradeShortAnswer>[0];
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: [["3", "-1"], ["-5", "2"]] })), "correct");
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: [["3", "-1"], ["-5", ""]] })), "incorrect");
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: [["", ""], ["", ""]] })), "unanswered");
  });
  it("matrix nhận phân số, số âm, thập phân dấu phẩy/chấm", () => {
    const key = { subtype: "matrix", value: [[0.3, -1.1], [-0.5, 2]] } as const satisfies Parameters<typeof gradeShortAnswer>[0];
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: [["3/10", "-11/10"], ["-1/2", "2"]] })), "correct");
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: [["0,3", "-1.1"], ["1/-2", "4/2"]] })), "correct");
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: [["3/10", "-11/10"], ["1/2", "2"]] })), "incorrect");
  });
  it("matrix unorderedDiagonal: chấp nhận mọi hoán vị đường chéo, ngoài đường chéo phải bằng 0", () => {
    const key = {
      subtype: "matrix",
      value: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 7],
      ],
      unorderedDiagonal: true,
    } as const satisfies Parameters<typeof gradeShortAnswer>[0];
    const grid = (d: string[], off = "0") => d.map((x, i) => d.map((_, j) => (i === j ? x : off)));
    for (const perm of [["1", "1", "7"], ["7", "1", "1"], ["1", "7", "1"], ["14/2", "1,0", "1"]]) {
      assert.equal(gradeShortAnswer(key, sa("matrix", { cells: grid(perm) })), "correct", perm.join(","));
    }
    // Ô ngoài đường chéo để trống được hiểu là 0.
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: grid(["7", "1", "1"], "") })), "correct");
    // Sai bội (multiset khác), ngoài đường chéo khác 0, thiếu phần tử đường chéo, sai kích thước.
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: grid(["1", "7", "7"]) })), "incorrect");
    const offDiag = grid(["7", "1", "1"]);
    offDiag[0][2] = "1";
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: offDiag })), "incorrect");
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: grid(["7", "", "1"]) })), "incorrect");
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: [["1", "0"], ["0", "7"]] })), "incorrect");
    assert.equal(gradeShortAnswer(key, sa("matrix", { cells: grid(["", "", ""], "") })), "unanswered");
    // Không bật cờ: phải đúng thứ tự.
    assert.equal(
      gradeShortAnswer({ ...key, unorderedDiagonal: false }, sa("matrix", { cells: grid(["7", "1", "1"]) })),
      "incorrect",
    );
  });
  it("vector cùng phương", () => {
    const key: ShortAnswerKey = { subtype: "vector", value: [1, 1], acceptScalarMultiple: true };
    assert.equal(gradeShortAnswer(key, sa("vector", { components: ["-2", "-2"] })), "correct");
    assert.equal(gradeShortAnswer(key, sa("vector", { components: ["0", "0"] })), "incorrect");
    assert.equal(gradeShortAnswer(key, sa("vector", { components: ["1", "2"] })), "incorrect");
  });
  it("condition", () => {
    const key = {
      subtype: "condition",
      combinator: "and",
      clauses: [
        { op: "!=", value: 2 },
        { op: "!=", value: -2 },
      ],
    } as const satisfies Parameters<typeof gradeShortAnswer>[0];
    assert.equal(
      gradeShortAnswer(
        key,
        sa("condition", {
          combinator: "and",
          clauses: [
            { op: "!=", value: "-2" },
            { op: "!=", value: "2" },
          ],
        }),
      ),
      "correct",
    );
    assert.equal(
      gradeShortAnswer(key, sa("condition", { combinator: "and", clauses: [{ op: "!=", value: "2" }] })),
      "incorrect",
    );
  });
  it("parametric: ô trống = 0 và chấp nhận tham số hóa tương đương", () => {
    const key = { subtype: "parametric", point: [2, -1, 0], directions: [[-2, 1, 1]] } as const satisfies Parameters<typeof gradeShortAnswer>[0];
    const same = sa("parametric", { rows: [["2", "-2"], ["-1", "1"], ["", "1"]] });
    const shifted = sa("parametric", { rows: [["0", "-2"], ["0", "1"], ["1", "1"]] });
    const wrong = sa("parametric", { rows: [["2", "-2"], ["-1", "1"], ["1", "1"]] });
    assert.equal(gradeShortAnswer(key, same), "correct");
    assert.equal(gradeShortAnswer(key, shifted), "correct");
    assert.equal(gradeShortAnswer(key, wrong), "incorrect");
    assert.equal(gradeShortAnswer({ ...key, mode: "exact" }, shifted), "incorrect");
  });
});

describe("gradeQuestion / gradeAttempt", () => {
  const tf: UnifiedQuestion = {
    id: "q-tf",
    subjectSlug: "s",
    type: "true_false",
    stem: "?",
    statements: { a: "", b: "", c: "", d: "" },
    answerKey: { correct: { a: true, b: true, c: false, d: true } },
  };
  const mcq: UnifiedQuestion = {
    id: "q-mcq",
    subjectSlug: "s",
    type: "mcq",
    stem: "?",
    options: { A: "", B: "", C: "", D: "" },
    answerKey: { correct: "C" },
  };
  const tfScale = DEFAULT_MATH_BLUEPRINT.parts[1].scoring;

  it("Phần II tính điểm theo số mệnh đề đúng", () => {
    const r3 = gradeQuestion(tf, { type: "true_false", values: { a: true, b: true, c: false, d: false } }, tfScale);
    assert.equal(r3.points, 0.5);
    assert.equal(r3.status, "partial");
    const r4 = gradeQuestion(tf, { type: "true_false", values: { a: true, b: true, c: false, d: true } }, tfScale);
    assert.equal(r4.points, 1);
    assert.equal(r4.status, "correct");
    const r0 = gradeQuestion(tf, { type: "true_false", values: {} }, tfScale);
    assert.equal(r0.status, "unanswered");
    assert.equal(r0.statements?.a, null);
  });

  it("tổng điểm được làm tròn 2 chữ số", () => {
    const sections: ExamSection[] = [
      { key: "I", title: "", type: "mcq", scoring: { kind: "per_question", points: 0.25 }, questionIds: ["q-mcq"] },
      { key: "II", title: "", type: "true_false", scoring: tfScale, questionIds: ["q-tf"] },
    ];
    const result = gradeAttempt(
      sections,
      new Map<string, UnifiedQuestion>([
        [mcq.id, mcq],
        [tf.id, tf],
      ]),
      {
        "q-mcq": { type: "mcq", choice: "C" },
        "q-tf": { type: "true_false", values: { a: true } },
      },
    );
    assert.equal(result.score, 0.35);
    assert.equal(result.maxScore, 1.25);
    assert.deepEqual(
      result.sections.map((s) => s.score),
      [0.25, 0.1],
    );
  });

  it("buildSections không bốc trùng và bỏ Phần rỗng", () => {
    const pool = [
      { id: "1", type: "mcq" as const },
      { id: "2", type: "mcq" as const },
      { id: "3", type: "short_answer" as const },
    ];
    const sections = buildSections(DEFAULT_MATH_BLUEPRINT, pool, () => 0.3);
    assert.deepEqual(
      sections.map((s) => s.key),
      ["I", "III"],
    );
    assert.equal(sections[0].questionIds.length, 2);
  });
});
