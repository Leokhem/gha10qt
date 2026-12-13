/**
 * Ma trận đề môn Đại số tuyến tính — 16 câu, 17 dạng (cấu trúc chuẩn 8 – 4 – 4)
 * theo docs/specs/cau_truc_sinh_de_dai_so_tuyen_tinh.md:
 *
 *  - Phần I   (8 câu mcq):          Dạng I.1 → I.8, mỗi dạng 1 câu.
 *  - Phần II  (4 câu true_false):   Dạng II.1 → II.4, mỗi dạng 1 câu × 4 ý.
 *  - Phần III (4 câu short_answer): mỗi câu bốc ngẫu nhiên một dạng/biến thể được phép:
 *      Câu 13 — III.1 SCALAR (định thức, hạng, đếm giá trị x, λ duy nhất);
 *      Câu 14 — III.5 PARAMETRIC (1–3 tham số) hoặc III.4 CONDITION;
 *      Câu 15 — III.2 MATRIX (phương trình ma trận, chuyển cơ sở, ma trận ánh xạ) hoặc III.3 VECTOR;
 *      Câu 16 — III.2 MATRIX (ma trận đường chéo D, chấm không phân biệt thứ tự) hoặc III.1 SCALAR r(A − λI).
 *    Qua nhiều đề, Phần III phủ đủ 5 kiểu ô nhập SCALAR, MATRIX, VECTOR, CONDITION, PARAMETRIC.
 */
import type { GeneratorSuite, PlanItem } from "../types";
import { defineSlot, SUBJECT_SLUG, type DsttGenerator } from "./helpers";
import { dsttI1, dsttI2, dsttI3, dsttI4, dsttI5, dsttI6, dsttI7, dsttI8 } from "./phan1";
import { dsttII1, dsttII2, dsttII3, dsttII4 } from "./phan2";
import { dsttIII1, dsttIII2, dsttIII3, dsttIII4, dsttIII5 } from "./phan3";

/** 17 dạng theo đúng thứ tự trong đặc tả. */
export const DSTT_GENERATORS: readonly DsttGenerator[] = [
  dsttI1,
  dsttI2,
  dsttI3,
  dsttI4,
  dsttI5,
  dsttI6,
  dsttI7,
  dsttI8,
  dsttII1,
  dsttII2,
  dsttII3,
  dsttII4,
  dsttIII1,
  dsttIII2,
  dsttIII3,
  dsttIII4,
  dsttIII5,
];

export const dsttC13 = defineSlot({
  id: "dstt-c13",
  code: "C13",
  title: "Câu 13 — Định thức, hạng ma trận, số giá trị tham số",
  type: "short_answer",
  choices: [{ generator: dsttIII1, variants: ["detScalar", "rankCount", "rankNumeric", "consistencyLambda"] }],
});

export const dsttC14 = defineSlot({
  id: "dstt-c14",
  code: "C14",
  title: "Câu 14 — Nghiệm tổng quát hoặc điều kiện tham số",
  type: "short_answer",
  choices: [
    { generator: dsttIII5, variants: ["oneFreeVariable", "twoFreeVariables", "linearRepresentations", "subspaceGeneral"] },
    { generator: dsttIII4, variants: ["uniqueSolutionCondition", "basisCondition", "detEquationRoots", "eigenvalueSet"] },
  ],
});

export const dsttC15 = defineSlot({
  id: "dstt-c15",
  code: "C15",
  title: "Câu 15 — Ma trận chuyển cơ sở / ánh xạ hoặc tọa độ vectơ",
  type: "short_answer",
  choices: [
    { generator: dsttIII2, variants: ["basisTransition", "mapMatrixInBasis", "matrixEquation"] },
    { generator: dsttIII3, variants: ["coordinatesInBasis", "imageFromBasisImages", "cramer4"] },
  ],
});

export const dsttC16 = defineSlot({
  id: "dstt-c16",
  code: "C16",
  title: "Câu 16 — Ma trận đường chéo đồng dạng hoặc hạng r(A − λI)",
  type: "short_answer",
  choices: [
    { generator: dsttIII2, variants: ["diagonalSimilar"] },
    { generator: dsttIII1, variants: ["rankAtDoubleEigen"] },
  ],
});

const one = (generator: DsttGenerator): PlanItem => ({ generator, count: 1 });

export const DSTT_PLAN_MCQ: PlanItem[] = [dsttI1, dsttI2, dsttI3, dsttI4, dsttI5, dsttI6, dsttI7, dsttI8].map(one);
export const DSTT_PLAN_TRUE_FALSE: PlanItem[] = [dsttII1, dsttII2, dsttII3, dsttII4].map(one);
export const DSTT_PLAN_SHORT_ANSWER: PlanItem[] = [dsttC13, dsttC14, dsttC15, dsttC16].map(one);

export const DSTT_SUITE: GeneratorSuite = {
  subjectSlug: SUBJECT_SLUG,
  plans: {
    mcq: DSTT_PLAN_MCQ,
    true_false: DSTT_PLAN_TRUE_FALSE,
    short_answer: DSTT_PLAN_SHORT_ANSWER,
  },
};
