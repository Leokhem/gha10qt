/**
 * 16 template theo đúng thứ tự Câu 1–16 của đề mẫu "Đề kiểm tra kết thúc học phần —
 * Đại số tuyến tính" (2 tín chỉ): 8 trắc nghiệm, 4 đúng/sai, 4 trả lời ngắn (mỗi đáp án
 * là MỘT số). Đề thi 4-4-2 ráp từ đúng bộ này; các template ở part1–part3 dùng để luyện tập.
 *
 * Ký hiệu theo đề mẫu: vectơ (1; 0; 3), họ a_1, a_2, cơ sở (a), cơ sở chính tắc (e).
 * Mức `standard_plus` giữ đúng dạng của đề mẫu; mức `hard` thêm một bước suy luận.
 */
import { formatTerm, formatTerms } from "../latexFormat";
import {
  add,
  adjugate,
  augment,
  cofactor,
  countNonZero,
  det,
  diagonal,
  distinctInts,
  dot,
  equals,
  factored,
  identity,
  integerEchelon,
  inverse,
  isZeroVector,
  linear,
  linearCombination,
  maxAbs,
  multiply,
  multiplyVector,
  num,
  pmatrix,
  power,
  powerBase,
  product,
  randomMatrix,
  randomMatrixOfRank,
  randomSimilar,
  randomUnimodular,
  randomVector,
  rank,
  retry,
  scale,
  signed,
  sub,
  systemText,
  transpose,
  vectorAdd,
  vectorScale,
  vmatrix,
  type Matrix,
  type Vector,
} from "./matrix-utils";
import { echelonAugmentedStep, echelonStep, indexed, sum, sumText } from "./builders";
import { gcd, rat, type Rational, type RationalLike } from "./rational";
import {
  claimFact,
  claimNumber,
  claimText,
  defineMcq,
  defineShort,
  defineTrueFalse,
  dm,
  m,
  type Rng,
  type StatementMaker,
} from "./template-kit";
import type { TemplateSet } from "./types";

// =============================================================================
// Ký hiệu của đề mẫu
// =============================================================================

/** Bộ tọa độ viết bằng dấu chấm phẩy: `(1; -2; 3)`. */
const coords = (parts: readonly string[]): string => {
  const body = parts.join("; ");
  return body.includes("\\frac") ? `\\left(${body}\\right)` : `(${body})`;
};
const vec = (v: readonly RationalLike[]): string => coords(v.map(num));
/** "a_1 = (1; 0; 3), a_2 = ..." (mỗi vectơ một công thức). */
const listed = (letter: string, vectors: readonly Vector[]): string =>
  vectors.map((v, i) => m(`${letter}_${i + 1} = ${vec(v)}`)).join(", ");
const R = (n: number): string => `\\mathbb{R}^${n}`;
/** `f(x) = (x_1 + 2x_2; x_1 - x_2)` với các hàng của A là hệ số. */
const mapFormula = (A: Matrix): string => `f(x) = ${coords(A.map((r) => linear(r, indexed("x", r.length))))}`;
const inSpace = (n: number): string => m(`x = ${coords(indexed("x", n))} \\in ${R(n)}`);
const minusI = (name: string, k: number): string => formatTerms([{ coef: 1, body: name }, { coef: -k, body: "I" }]);
const pow = (name: string, k: number): string => (k === 1 ? name : `${name}^${k}`);

const zeros = (v: Vector): number => v.filter((x) => x.isZero()).length;
const within = (value: Rational, lo: number, hi: number): boolean =>
  value.abs().compare(lo) >= 0 && value.abs().compare(hi) <= 0;
/** Sai đúng một thành phần (lỗi tính nhẩm hay gặp). */
const slip = (rng: Rng, v: Vector): Vector => {
  const at = rng.int(0, v.length - 1);
  const by = rng.nonZero(-3, 3);
  return v.map((x, i) => (i === at ? x.add(by) : x));
};

/** Khai triển định thức cấp 3 theo hàng 1, tính từ chính ma trận. */
const expandNumeric = (A: Matrix, name: string): string =>
  `${name} = ${A[0].map((x, j) => `${j === 0 ? num(x) : signed(x)} \\cdot ${signed(cofactor(A, 0, j))}`).join(" + ")} = ${num(det(A))}`;

/** Ma trận nguyên cấp 3 ngẫu nhiên có |det| trong [lo, hi], nhiều nhất 1 phần tử 0. */
const matrixWithDet = (rng: Rng, bound: number, lo: number, hi: number): Matrix =>
  retry(`ma trận cấp 3 có |det| trong [${lo}; ${hi}]`, () => {
    const A = randomMatrix(rng, 3, 3, -bound, bound);
    return countNonZero(A) >= 8 && within(det(A), lo, hi) ? A : null;
  });

interface FreeSystem {
  /** Ma trận bổ sung của hệ trong đề. */
  augmented: Matrix;
  /** Dạng rút gọn [I | F | p]: ẩn cơ sở = p - F·(ẩn tự do). */
  F: Matrix;
  p: Vector;
}

/** Hệ có 3 ẩn cơ sở x_1, x_2, x_3; các ẩn còn lại tự do. Null nếu (F, p) khó cho hệ số nhỏ. */
function systemFromReduced(rng: Rng, equations: number, F: Matrix, p: Vector, bound: number): FreeSystem | null {
  const reduced = p.map((c, i) => [...identity(3)[i], ...F[i], c]);
  for (let attempt = 0; attempt < 40; attempt++) {
    const mix = randomMatrix(rng, equations, 3, -3, 3);
    if (rank(mix) !== 3) continue;
    const augmented = multiply(mix, reduced);
    const sparse = augmented.some((r) => zeros(r.slice(0, -1)) > r.length - 3);
    if (maxAbs(augmented) <= bound && !sparse) return { augmented, F, p };
  }
  return null;
}
const systemOf = (augmented: Matrix): string => {
  const n = augmented[0].length - 1;
  return systemText(augmented.map((r) => r.slice(0, n)), augmented.map((r) => r[n]), indexed("x", n));
};
/** "x_1 = 1 - x_4": ẩn cơ sở theo các ẩn tự do. */
const basicUnknowns = (F: Matrix, p: Vector, free: readonly string[]): string[] =>
  p.map((c, i) => formatTerms([{ coef: c }, ...F[i].map((f, j) => ({ coef: f.neg(), body: free[j] }))]));

// =============================================================================
// Phần I — Câu 1 đến Câu 8
// =============================================================================

const detShift = defineMcq(
  { templateId: "dm_det_shift", title: "Định thức det(A − kI)", chapter: "matrix_determinant" },
  (rng, hard) => {
    const A = randomMatrix(rng, 3, 3, -4, 4);
    if (countNonZero(A) < 7) return null;
    const k = rng.int(1, 3) * (hard ? 1 : rng.sign());
    const minus = sub(A, scale(identity(3), k));
    const plus = add(A, scale(identity(3), k));
    const [d, e, a] = [det(minus), det(plus), det(A)];
    if (!within(d, 1, hard ? 25 : 90) || (hard && !within(e, 1, 25))) return null;
    if (!hard) {
      return {
        stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Giá trị của ${m(`\\det\\left(${minusI("A", k)}\\right)`)} là`,
        correct: m(num(d)),
        distractors: rng.shuffle([a.sub(k), a.sub(k ** 3), e, d.neg()]).concat(d.add(2), d.sub(4)).map((v) => m(num(v))),
        solution: [
          `Trừ ${m(num(k))} vào các phần tử trên đường chéo chính: ${dm(`${minusI("A", k)} = ${pmatrix(minus)}.`)}`,
          `Khai triển theo hàng thứ nhất: ${dm(expandNumeric(minus, `\\det\\left(${minusI("A", k)}\\right)`))}`,
          `Lỗi hay gặp: lấy ${m("\\det A")} trừ ${m(num(k))} hoặc trừ ${m(`\\det(${formatTerms([{ coef: k, body: "I" }])})`)}. Định thức không có tính chất cộng.`,
        ],
      };
    }
    const value = d.mul(e);
    const expr = minusI("A^2", k * k);
    const factors = `\\left(${minusI("A", k)}\\right)\\left(${minusI("A", -k)}\\right)`;
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Giá trị của ${m(`\\det\\left(${expr}\\right)`)} là`,
      correct: m(num(value)),
      distractors: rng.shuffle([a.mul(a).sub(k * k), a.mul(a).sub(k ** 6), value.neg(), d.add(e)]).concat(value.add(2)).map((v) => m(num(v))),
      solution: [
        `Vì ${m("I")} giao hoán với ${m("A")} nên ${m(`${expr} = ${factors}`)}, do đó định thức bằng tích hai định thức.`,
        dm(expandNumeric(minus, `\\det\\left(${minusI("A", k)}\\right)`)),
        dm(expandNumeric(plus, `\\det\\left(${minusI("A", -k)}\\right)`)),
        `Vậy ${m(`\\det\\left(${expr}\\right) = ${num(d)} \\cdot ${signed(e)} = ${num(value)}`)}. (Cũng có thể tính trực tiếp ${m("A^2")} rồi lấy định thức.)`,
      ],
    };
  },
);

export const ALL_OTHERS = "Tất cả các đáp án còn lại";

const rankChoice = defineMcq(
  { templateId: "dm_rank_choice", title: "Chọn ma trận có hạng cho trước", chapter: "matrix_determinant" },
  (rng, hard) => {
    const rows = hard ? 4 : 3;
    const all = rng.int(1, 4) === 1;
    const ranks = all ? [3, 3, 3] : [3, ...(hard ? rng.shuffle([2, 4]) : [2, 2])];
    const matrices = ranks.map((r) => randomMatrixOfRank(rng, rows, 5, r, 8));
    const options = matrices.map((A) => m(pmatrix(A)));
    return {
      stem: `Trong các ma trận sau, ma trận nào có hạng bằng ${m("3")}?`,
      correct: all ? ALL_OTHERS : options[0],
      distractors: all ? options : [ALL_OTHERS, options[1], options[2]],
      pinned: ALL_OTHERS,
      solution: [
        "Đưa từng ma trận về dạng bậc thang; hạng bằng số hàng khác không.",
        ...matrices.map((A, i) => `${echelonStep(A)} có ${ranks[i]} hàng khác không nên hạng bằng ${m(String(ranks[i]))}.`),
        all ? `Cả ba ma trận đều có hạng bằng ${m("3")}. Chọn: ${ALL_OTHERS}.` : `Ma trận duy nhất có hạng bằng ${m("3")} là ${dm(pmatrix(matrices[0]))}`,
      ],
    };
  },
);

const cramerMatrix = defineMcq(
  { templateId: "dm_cramer_matrix", title: "Nhận biết ma trận hệ số mở rộng của hệ Cramer", chapter: "linear_system" },
  (rng, hard) => {
    const n = hard ? 4 : 3;
    const C = randomMatrix(rng, n, n, -4, 4);
    if (!within(det(C), 1, 60) || countNonZero(C) < n * n - 2) return null;
    const S = randomMatrixOfRank(rng, n, n, n - 1, 8);
    const regular = augment(C, randomVector(rng, n, -6, 9));
    const singular = augment(S, randomVector(rng, n, -6, 9));
    const square = randomMatrix(rng, n, n, -4, 6);
    const tall = randomMatrix(rng, n + 1, n, -4, 6);
    if ([regular, singular, square, tall].some((A) => A.some(isZeroVector))) return null;
    return {
      stem: "Ma trận nào sau đây là ma trận hệ số mở rộng của một hệ Cramer?",
      correct: m(pmatrix(regular)),
      distractors: [singular, square, tall].map((A) => m(pmatrix(A))),
      solution: [
        `Hệ Cramer có số phương trình bằng số ẩn và ma trận hệ số ${m("A")} có ${m("\\det A \\ne 0")}. Vì ma trận mở rộng có thêm cột vế phải nên cỡ của nó phải là ${m("n \\times (n + 1)")}.`,
        `Ma trận cỡ ${m(`${n} \\times ${n}`)} và ma trận cỡ ${m(`${n + 1} \\times ${n}`)} bị loại vì số phương trình khác số ẩn (${m(String(n - 1))} ẩn).`,
        `Với hai ma trận cỡ ${m(`${n} \\times ${n + 1}`)}, tính định thức của ${n} cột đầu: ${dm(`${vmatrix(S)} = 0, \\qquad ${vmatrix(C)} = ${num(det(C))} \\ne 0.`)}`,
        `Vậy ma trận cần tìm là ${dm(pmatrix(regular))}`,
      ],
    };
  },
);

const generalSolution = defineMcq(
  { templateId: "dm_general_solution", title: "Nghiệm tổng quát của hệ có ẩn tự do", chapter: "linear_system" },
  (rng, hard) => {
    const n = hard ? 5 : 4;
    const bound = hard ? 3 : 4;
    const F = randomMatrix(rng, 3, n - 3, -bound, bound);
    const p = randomVector(rng, 3, -4, 5);
    if (countNonZero(F) < F.flat().length || zeros(p) > 0) return null;
    const system = systemFromReduced(rng, 3, F, p, 14);
    if (!system) return null;
    const free = indexed("x", n).slice(3);
    const show = (basic: readonly string[], freeNames: readonly string[] = free) =>
      m(`x = ${coords([...basic, ...free])},\\; ${freeNames.join(", ")} \\in \\mathbb{R}`);
    const actual = basicUnknowns(F, p, free);
    const correct = show(actual);
    const row = rng.int(0, 2);
    const oneFlip = F.map((r, i) => (i === row ? r.map((x) => x.neg()) : r));
    return {
      stem: `Cho hệ phương trình ${dm(`${systemOf(system.augmented)}.`)} Nghiệm tổng quát của hệ phương trình trên là`,
      correct,
      distractors: rng.shuffle([
        show(basicUnknowns(scale(F, -1), p, free)),
        show(basicUnknowns(oneFlip, p, free)),
        show(basicUnknowns(F, vectorScale(p, -1), free)),
        show([actual[0], actual[1], "x_3"], ["x_3", ...free]),
      ]),
      solution: [
        `Đưa ma trận hệ số mở rộng về dạng bậc thang: ${echelonAugmentedStep(system.augmented)}`,
        `${m(`r(A) = r(\\bar{A}) = 3 < ${n}`)} nên hệ có vô số nghiệm với ${n - 3} ẩn tự do là ${m(free.join(", "))}.`,
        `Giải ngược từ dưới lên: ${actual.map((t, i) => m(`x_${i + 1} = ${t}`)).join(", ")}.`,
        `Vậy nghiệm tổng quát là ${correct}.`,
      ],
    };
  },
);

const vectorCombination = defineMcq(
  { templateId: "dm_vector_combination", title: "Tìm vectơ từ biểu thức tuyến tính trong ℝ⁴", chapter: "vector_space" },
  (rng, hard) => {
    const a1 = randomVector(rng, 4, -4, 5);
    const a2 = randomVector(rng, 4, -4, 5);
    const [p, q] = [rng.nonZero(-3, 4), rng.nonZero(-3, 4)];
    if (zeros(a1) > 1 || zeros(a2) > 1 || p === q || Math.abs(p * q) === 1) return null;
    if (!hard) {
      const x = linearCombination([p, q], [a1, a2]);
      const expr = linear([p, q], ["a_1", "a_2"]);
      return {
        stem: `Trong không gian tuyến tính ${m(R(4))}, cho hai vectơ ${listed("a", [a1, a2])}. Tọa độ của vectơ ${m("x")}, biết ${m(`x = ${expr}`)}, là`,
        correct: m(vec(x)),
        distractors: [linearCombination([p, -q], [a1, a2]), linearCombination([q, p], [a1, a2]), slip(rng, x), slip(rng, x)].map((v) => m(vec(v))),
        solution: [
          "Nhân từng vectơ với hệ số rồi cộng theo từng thành phần:",
          dm(`x = ${linear([p, q], [vec(a1), vec(a2)])} = ${linear([1, 1], [vec(vectorScale(a1, p)), vec(vectorScale(a2, q))])} = ${vec(x)}.`),
        ],
      };
    }
    // Khó: x nằm trong một đẳng thức, phải chuyển vế rồi chia cho k.
    const k = rng.pick([2, 3, -2]);
    const x = randomVector(rng, 4, -4, 5);
    if (zeros(x) > 0) return null;
    const a3 = linearCombination([k, p, q], [x, a1, a2]);
    if (maxAbs(a3) > 25) return null;
    const right = linearCombination([1, -p, -q], [a3, a1, a2]);
    const moved = linear([1, -p, -q], ["a_3", "a_1", "a_2"]);
    return {
      stem: `Trong không gian tuyến tính ${m(R(4))}, cho ba vectơ ${listed("a", [a1, a2, a3])}. Tọa độ của vectơ ${m("x")}, biết ${m(`${linear([k, p, q], ["x", "a_1", "a_2"])} = a_3`)}, là`,
      correct: m(vec(x)),
      distractors: [right, vectorScale(x, -1), slip(rng, x), slip(rng, x)].map((v) => m(vec(v))),
      solution: [
        `Chuyển vế: ${m(`${formatTerms([{ coef: k, body: "x" }])} = ${moved}`)}.`,
        dm(`${formatTerms([{ coef: k, body: "x" }])} = ${linear([1, -p, -q], [vec(a3), vec(a1), vec(a2)])} = ${vec(right)}`),
        `Chia hai vế cho ${m(String(k))}: ${m(`x = ${formatTerm(rat(1, k), vec(right))} = ${vec(x)}`)}.`,
      ],
    };
  },
);

const coordinates = defineMcq(
  { templateId: "dm_coordinates", title: "Tọa độ của vectơ theo cơ sở (a)", chapter: "vector_space" },
  (rng, hard) => {
    const y = randomVector(rng, 3, hard ? -5 : -9, hard ? 6 : 12);
    if (zeros(y) > 0) return null;
    if (!hard) {
      const B = randomMatrix(rng, 3, 3, -3, 5);
      if (!within(det(B), 1, 25) || countNonZero(B) < 7) return null;
      const x = multiplyVector(B, y);
      return {
        stem: `Trong không gian tuyến tính ${m(R(3))}, cho cơ sở ${m("(a) = \\{a_1, a_2, a_3\\}")} với ${listed("a", transpose(B))}. Tọa độ của vectơ ${m(`x = ${vec(x)}`)} theo cơ sở ${m("(a)")} là`,
        correct: m(vec(y)),
        distractors: rng.shuffle([[y[0], y[1].neg(), y[2].neg()], [y[2], y[1], y[0]], vectorScale(y, -1), slip(rng, y), multiplyVector(transpose(B), y)]).map((v) => m(vec(v))),
        solution: [
          `Gọi ${m("(y_1; y_2; y_3)")} là tọa độ của ${m("x")} theo cơ sở ${m("(a)")}, tức ${m("x = y_1a_1 + y_2a_2 + y_3a_3")}. So sánh từng thành phần ta được hệ ${dm(systemText(B, x, indexed("y", 3)))}`,
          echelonAugmentedStep(augment(B, x)),
          `Giải ngược từ dưới lên được tọa độ ${m(vec(y))}.`,
        ],
      };
    }
    // Khó: đổi tọa độ giữa hai cơ sở, chỉ biết (b) biểu diễn qua (a).
    const T = randomUnimodular(rng, 3, { maxEntry: 3, maxInverseEntry: 7 });
    const x = multiplyVector(T, y);
    if (maxAbs(x) > 40) return null;
    const relations = transpose(T).map((c, i) => m(`b_${i + 1} = ${linear(c, indexed("a", 3))}`)).join(", ");
    return {
      stem: `Trong không gian tuyến tính ${m("V")}, cho hai cơ sở ${m("(a) = \\{a_1, a_2, a_3\\}")} và ${m("(b) = \\{b_1, b_2, b_3\\}")} với ${relations}. Biết vectơ ${m("x")} có tọa độ ${m(vec(x))} theo cơ sở ${m("(a)")}. Tọa độ của ${m("x")} theo cơ sở ${m("(b)")} là`,
      correct: m(vec(y)),
      distractors: rng.shuffle([multiplyVector(T, x), multiplyVector(transpose(inverse(T)), x), vectorScale(y, -1), [y[2], y[1], y[0]], slip(rng, y)]).map((v) => m(vec(v))),
      solution: [
        `Gọi ${m("(y_1; y_2; y_3)")} là tọa độ của ${m("x")} theo ${m("(b)")}: ${m("x = y_1b_1 + y_2b_2 + y_3b_3")}. Thay ${m("b_1, b_2, b_3")} qua ${m("a_1, a_2, a_3")} rồi đồng nhất hệ số của từng ${m("a_i")}: ${dm(systemText(T, x, indexed("y", 3)))}`,
        echelonAugmentedStep(augment(T, x)),
        `Giải ngược từ dưới lên được tọa độ của ${m("x")} theo ${m("(b)")} là ${m(vec(y))}. (Các cột của ma trận hệ số là tọa độ của ${m("b_1, b_2, b_3")}; xếp nhầm theo hàng sẽ ra kết quả sai.)`,
      ],
    };
  },
);

const mapValue = defineMcq(
  { templateId: "dm_map_value", title: "Ảnh của một vectơ qua ánh xạ cho bởi công thức", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const n = hard ? 3 : 2;
    const A = randomMatrix(rng, 3, n, hard ? -3 : -4, hard ? 3 : 4);
    const u = randomVector(rng, n, -3, 4);
    if (countNonZero(A) < 3 * n - 1 || zeros(u) > 0 || u[0].equals(u[1])) return null;
    const w = multiplyVector(A, u);
    // "2 \cdot 3 + (-1) \cdot 4" cho từng thành phần, bỏ hệ số 0.
    const plugRow = (r: Vector, v: Vector) =>
      r.map((a, j) => ({ a, v: v[j] })).filter((t) => !t.a.isZero())
        .map((t, j) => `${j === 0 ? num(t.a) : signed(t.a)} \\cdot ${signed(t.v)}`).join(" + ");
    const plug = (v: Vector) => `\\left(${A.map((r) => plugRow(r, v)).join("; ")}\\right)`;
    const stem = `Cho ánh xạ tuyến tính ${m(`f: ${R(n)} \\to ${R(3)}`)} xác định bởi công thức ${dm(mapFormula(A))} với ${inSpace(n)}.`;
    if (!hard) {
      return {
        stem: `${stem} Vectơ ${m(`f${vec(u)}`)} là`,
        correct: m(vec(w)),
        distractors: [multiplyVector(A, [u[1], u[0]]), multiplyVector(A, [u[0], u[1].neg()]), slip(rng, w), slip(rng, w)].map((v) => m(vec(v))),
        solution: [
          `Thay ${m(`x_1 = ${num(u[0])}`)}, ${m(`x_2 = ${num(u[1])}`)} vào công thức:`,
          dm(`f${vec(u)} = ${plug(u)} = ${vec(w)}.`),
        ],
      };
    }
    const value = multiplyVector(A, w);
    if (isZeroVector(w) || maxAbs(value) > 60) return null;
    return {
      stem: `${stem} Vectơ ${m(`f\\left(f${vec(u)}\\right)`)} là`,
      correct: m(vec(value)),
      distractors: [w, multiplyVector(transpose(A), w), vectorScale(w, 2), slip(rng, value), slip(rng, value)].map((v) => m(vec(v))),
      solution: [
        `Tính ảnh lần thứ nhất: ${dm(`f${vec(u)} = ${plug(u)} = ${vec(w)}.`)}`,
        `Lấy ảnh của vectơ vừa tìm được: ${dm(`f${vec(w)} = ${plug(w)} = ${vec(value)}.`)}`,
        `Vậy ${m(`f\\left(f${vec(u)}\\right) = ${vec(value)}`)}.`,
      ],
    };
  },
);

/** Các cặp đối số cho mức khó: ma trận hệ số theo x, y có định thức ±1. */
const ARGUMENT_PAIRS = [
  [[1, 1], [1, 2]],
  [[2, 1], [1, 1]],
  [[1, -1], [2, -1]],
  [[1, 2], [1, 1]],
  [[1, -1], [1, -2]],
] as const;

const linearity = defineMcq(
  { templateId: "dm_linearity", title: "Dùng tính tuyến tính để tìm ảnh", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const [first, second] = hard ? rng.pick(ARGUMENT_PAIRS) : ([[1, 0], [0, 1]] as const);
    const [p, q] = [rng.nonZero(-3, 4), rng.nonZero(-3, 4)];
    const target = [p * first[0] + q * second[0], p * first[1] + q * second[1]];
    if (p === q || target.includes(0)) return null;
    const u = randomVector(rng, 4, -4, 5);
    const v = randomVector(rng, 4, -4, 5);
    if (zeros(u) > 1 || zeros(v) > 1) return null;
    const value = linearCombination([p, q], [u, v]);
    const arg = (c: readonly number[]) => linear(c, ["x", "y"]);
    const [f1, f2, f3] = [first, second, target].map((c) => `f(${arg(c)})`);
    const wrong = [
      linearCombination([p, -q], [u, v]),
      linearCombination(hard ? target : [q, p], [u, v]),
      vectorAdd(u, v),
      slip(rng, value),
      slip(rng, value),
    ];
    return {
      stem: `Cho ánh xạ tuyến tính ${m(`f: ${R(3)} \\to ${R(4)}`)} và hai vectơ ${m(`x, y \\in ${R(3)}`)}. Biết ${m(`${f1} = ${vec(u)}`)} và ${m(`${f2} = ${vec(v)}`)}. Khi đó ${m(f3)} là vectơ nào dưới đây?`,
      correct: m(vec(value)),
      distractors: wrong.map((w) => m(vec(w))),
      solution: [
        hard ? `Biểu diễn đối số qua các đối số đã biết: ${m(`${arg(target)} = ${linear([p, q], [`(${arg(first)})`, `(${arg(second)})`])}`)}.` : "",
        `Vì ${m("f")} tuyến tính nên ${m(`${f3} = ${linear([p, q], [f1, f2])}`)}. Do đó`,
        dm(`${f3} = ${linear([p, q], [vec(u), vec(v)])} = ${vec(value)}.`),
      ],
    };
  },
);

// =============================================================================
// Phần II — Câu 9 đến Câu 12 (bốn ý giữ nguyên thứ tự như đề mẫu)
// =============================================================================

const twoMatrices = defineTrueFalse(
  { templateId: "dm_two_matrices", title: "Hai ma trận A, B: phân tích nhân tử và định thức", chapter: "matrix_determinant" },
  (rng, hard) => {
    const limit = hard ? 20 : 12;
    const A = matrixWithDet(rng, 4, 2, limit);
    const B = matrixWithDet(rng, 4, 2, limit);
    const k = rng.pick([2, 3, -2]);
    const C = sub(B, scale(A, k));
    const [a, b, c] = [det(A), det(B), det(C)];
    if (!within(c, 1, limit) || a.equals(b)) return null;
    const [p, q] = hard ? [2, 3] : rng.pick([[2, 3], [1, 3], [2, 2], [1, 2]]);
    // AᵖB^q - kAᵖ⁺¹B^(q-1) = Aᵖ(B - kA)B^(q-1).
    const left = formatTerms([{ coef: 1, body: `${pow("A", p)}${pow("B", q)}` }, { coef: -k, body: `${pow("A", p + 1)}${pow("B", q - 1)}` }]);
    const shifted = formatTerms([{ coef: 1, body: "B" }, { coef: -k, body: "A" }]);
    const right = `${pow("A", p)}(${shifted})${pow("B", q - 1)}`;
    const swapped = `${pow("A", p)}${pow("B", q - 1)}(${shifted})`;
    if (equals(product(power(A, p), C, power(B, q - 1)), product(power(A, p), power(B, q - 1), C))) return null;
    const value = a.pow(p).mul(c).mul(b.pow(q - 1));
    const naive = a.pow(p).mul(b.pow(q)).sub(a.pow(p + 1).mul(b.pow(q - 1)).mul(k));
    const askA = rng.bool();
    const [name, own] = askA ? (["A", a] as const) : (["B", b] as const);
    const last = `${powerBase(a)}^${p} \\cdot ${signed(c)} \\cdot ${powerBase(b)}^${q - 1}`.replace(/\^1(?!\d)/g, "");
    return {
      stem: `Cho hai ma trận ${dm(`A = ${pmatrix(A)}, \\quad B = ${pmatrix(B)}.`)} Xét tính đúng sai của các mệnh đề sau:`,
      ordered: true,
      intro: [
        `Khai triển theo hàng thứ nhất: ${dm(expandNumeric(A, "\\det A"))} ${dm(expandNumeric(B, "\\det B"))}`,
        dm(`${shifted} = ${pmatrix(C)}, \\qquad \\det\\left(${shifted}\\right) = ${num(c)}.`),
      ],
      pool: [
        claimText(right, [swapped], (v) => `${m(`${left} = ${v}`)}.`, `Đặt ${m(pow("A", p))} ra ngoài **bên trái** và ${m(pow("B", q - 1))} ra ngoài **bên phải** được ${m(`${left} = ${right}`)}; phép nhân ma trận không giao hoán nên không được đổi chỗ các thừa số.`),
        claimNumber(own, rng.shuffle([own.neg(), own.add(rng.pick([2, -2, 4]))]), (v) => `${m(`\\det ${name} = ${v}`)}.`, `${m(`\\det ${name} = ${num(own)}`)} (khai triển ở trên).`),
        claimNumber(c, rng.shuffle([b.sub(a.mul(k)), b.sub(a.mul(k ** 3)), c.neg()]), (v) => `${m(`\\det\\left(${shifted}\\right) = ${v}`)}.`, `Phải tính ma trận ${m(shifted)} trước rồi mới lấy định thức: ${m(`\\det\\left(${shifted}\\right) = ${num(c)}`)}, không phải ${m(`\\det B - ${signed(k)}\\det A`)}.`),
        hard
          ? claimNumber(rat(8).div(value), rng.shuffle([rat(2).div(value), value.mul(8), rat(-8).div(value)]), (v) => `${m(`\\det\\left(2(${left})^{-1}\\right) = ${v}`)}.`, `${m(`\\det(${left}) = (\\det A)^${p} \\cdot \\det(${shifted}) \\cdot (\\det B)^${q - 1} = ${last} = ${num(value)}`)}, nên với ma trận cấp 3, ${m(`\\det\\left(2(${left})^{-1}\\right) = \\dfrac{2^3}{${num(value)}} = ${num(rat(8).div(value))}`)}.`)
          : claimNumber(value, rng.shuffle([naive, value.neg()]), (v) => `${m(`\\det\\left(${left}\\right) = ${v}`)}.`, `Định thức của tích bằng tích các định thức: ${m(`\\det\\left(${left}\\right) = ${last} = ${num(value)}`)}.`),
      ],
    };
  },
);

const systemFiveUnknowns = defineTrueFalse(
  { templateId: "dm_system_five_unknowns", title: "Hệ 5 ẩn: bậc thang, ẩn tự do, hệ thuần nhất", chapter: "linear_system" },
  (rng, hard) => {
    const F = randomMatrix(rng, 3, 2, -3, 3);
    const p = randomVector(rng, 3, -4, 4);
    if (countNonZero(F) < 5 || zeros(p) > 0) return null;
    // Khó: 4 phương trình trong đó có một phương trình thừa.
    const system = systemFromReduced(rng, hard ? 4 : 3, F, p, 14);
    if (!system) return null;
    const { augmented } = system;
    const echelon = integerEchelon(augmented);
    const broken = echelon.map((r, i) => (i === 2 ? r.map((x, j) => (j === 5 ? (x.isZero() ? x.add(2) : x.neg()) : x)) : r));
    const free = [rng.nonZero(-2, 2), rng.nonZero(-2, 2)].map((t) => rat(t));
    const shift = multiplyVector(F, free);
    const homogeneous = [...vectorScale(shift, -1), ...free];
    const particular = [...p.map((c, i) => c.sub(shift[i])), ...free];
    if (maxAbs(homogeneous) > 12) return null;
    const names = ["x_4", "x_5"];
    const actual = basicUnknowns(F, p, names);
    const columnSums = names.map((_, j) => sum(F.map((r) => r[j])));
    const total = (coefs: readonly Rational[]) => formatTerms([{ coef: sum(p) }, ...coefs.map((coef, j) => ({ coef, body: names[j] }))]);
    const right = total(columnSums.map((s) => rat(1).sub(s)));
    return {
      stem: `Cho hệ phương trình ${dm(`${systemOf(augmented)}.`)} Xét tính đúng sai của các mệnh đề sau:`,
      ordered: true,
      intro: [
        `Biến đổi sơ cấp trên hàng của ma trận hệ số mở rộng: ${echelonStep(augmented)}`,
        `${m("r(A) = r(\\bar{A}) = 3")}. Giải ngược từ dưới lên theo ${m("x_4, x_5")}: ${actual.map((t, i) => m(`x_${i + 1} = ${t}`)).join(", ")}.`,
      ],
      pool: [
        claimText(pmatrix(echelon), [pmatrix(broken)], (v) => `Thực hiện các phép biến đổi sơ cấp trên hàng đối với ma trận hệ số mở rộng của hệ, ta có thể thu được ma trận ${m(`${v}.`)}`, `Biến đổi ở trên cho ma trận ${m(pmatrix(echelon))}. Các phép biến đổi sơ cấp trên hàng không làm thay đổi tập nghiệm.`),
        claimNumber(2, rng.shuffle([1, 3]), (v) => `Hệ phương trình có vô số nghiệm với ${m(v)} ẩn tự do.`, `Hệ có 5 ẩn và ${m("r(A) = r(\\bar{A}) = 3")} nên có ${m("5 - 3 = 2")} ẩn tự do.`),
        claimText(vec(homogeneous), [vec(particular)], (v) => `${m(`x = ${v}`)} là một nghiệm của hệ phương trình thuần nhất tương ứng với hệ đã cho.`, `Với ${m(`x_4 = ${num(free[0])},\\; x_5 = ${num(free[1])}`)}, hệ thuần nhất có nghiệm ${m(vec(homogeneous))}, còn ${m(vec(particular))} là nghiệm của hệ **đã cho** (vế phải khác 0).`),
        claimText(right, [total(columnSums.map((s) => s.neg())), total(columnSums.map((s) => rat(1).add(s)))], (v) => `Với ${m("x_4, x_5")} là ẩn tự do, mọi nghiệm ${m("x = (x_1; x_2; x_3; x_4; x_5)")} của hệ đều thỏa mãn ${m(`x_1 + x_2 + x_3 + x_4 + x_5 = ${v}`)}.`, `Cộng các biểu thức của ${m("x_1, x_2, x_3")} với chính ${m("x_4, x_5")} được ${m(right)}.`),
      ],
    };
  },
);

type FactPair = readonly [yes: string, no: string, explain: string];

/** Mỗi ý bốc một cặp phát biểu (đúng, sai) về cùng một tính chất. Cặp cuối của mỗi ý chỉ dùng ở mức khó. */
function theoryFacts(n: number): readonly (readonly FactPair[])[] {
  const space = m(R(n));
  const family = (k: number) => m(`\\{${indexed("a", k).join(", ")}\\}`);
  const [all, part, last] = [family(n), family(n - 1), m(`a_${n}`)];
  return [
    [
      [`Mọi cơ sở của ${space} đều có ${n} vectơ.`, `Có một cơ sở của ${space} gồm ${n - 1} vectơ.`, `Mọi cơ sở của cùng một không gian có số vectơ bằng nhau và bằng số chiều; ${m(`\\dim ${R(n)} = ${n}`)}.`],
      [`Mọi hệ gồm ${n} vectơ độc lập tuyến tính trong ${space} đều là cơ sở của ${space}.`, `Mọi hệ gồm ${n} vectơ khác vectơ không trong ${space} đều là cơ sở của ${space}.`, `Trong không gian ${n} chiều, ${n} vectơ lập thành cơ sở khi và chỉ khi chúng độc lập tuyến tính; chỉ khác vectơ không là chưa đủ (ví dụ hai vectơ tỉ lệ).`],
      [`Mọi hệ sinh của ${space} đều có ít nhất ${n} vectơ.`, `Mọi hệ sinh của ${space} đều có đúng ${n} vectơ.`, `Hệ sinh luôn chứa một cơ sở nên có ít nhất ${n} vectơ, nhưng có thể có nhiều hơn (thêm vectơ bất kỳ vào cơ sở vẫn là hệ sinh).`],
    ],
    [
      [`Mọi hệ vectơ độc lập tuyến tính trong ${space} không thể có quá ${n} vectơ.`, `Mọi hệ vectơ trong ${space} không thể có quá ${n} vectơ.`, `Một hệ vectơ có thể có bao nhiêu vectơ tùy ý; chỉ hệ **độc lập tuyến tính** mới bị giới hạn bởi số chiều ${n}.`],
      [`Mọi hệ gồm ${n + 1} vectơ trong ${space} đều phụ thuộc tuyến tính.`, `Có một hệ gồm ${n + 1} vectơ trong ${space} độc lập tuyến tính.`, `Số vectơ lớn hơn số chiều ${n} thì hệ luôn phụ thuộc tuyến tính.`],
      [`Mọi hệ gồm ${n - 1} vectơ trong ${space} đều không phải là hệ sinh của ${space}.`, `Mọi hệ gồm ${n + 1} vectơ trong ${space} đều là hệ sinh của ${space}.`, `Hệ sinh cần hạng bằng ${n}: ít hơn ${n} vectơ thì chắc chắn không sinh được, còn nhiều hơn ${n} vectơ vẫn có thể có hạng nhỏ hơn ${n}.`],
    ],
    [
      [`Nếu hệ vectơ ${part} phụ thuộc tuyến tính thì hệ ${all} cũng phụ thuộc tuyến tính.`, `Nếu hệ vectơ ${all} phụ thuộc tuyến tính thì hệ ${part} cũng phụ thuộc tuyến tính.`, `Thêm vectơ vào hệ phụ thuộc thì hệ vẫn phụ thuộc; nhưng bớt vectơ có thể làm hệ trở thành độc lập (ví dụ ${last} là tổ hợp tuyến tính của các vectơ độc lập còn lại).`],
      [`Nếu hệ vectơ ${all} chứa vectơ không thì hệ phụ thuộc tuyến tính.`, `Nếu hệ vectơ ${all} phụ thuộc tuyến tính thì hệ chứa vectơ không.`, `Hệ chứa vectơ không luôn phụ thuộc tuyến tính, nhưng chiều ngược lại sai (ví dụ hai vectơ tỉ lệ khác vectơ không).`],
      [`Nếu hệ vectơ ${all} phụ thuộc tuyến tính thì có ít nhất một vectơ của hệ biểu diễn tuyến tính được qua các vectơ còn lại.`, `Nếu hệ vectơ ${all} phụ thuộc tuyến tính thì mỗi vectơ của hệ đều biểu diễn tuyến tính được qua các vectơ còn lại.`, `Phụ thuộc tuyến tính chỉ bảo đảm **có** một vectơ (ứng với hệ số khác 0) biểu diễn được qua các vectơ còn lại, không phải mọi vectơ.`],
    ],
    [
      [`Nếu hệ vectơ ${all} độc lập tuyến tính thì hệ ${part} cũng độc lập tuyến tính.`, `Nếu hệ vectơ ${part} độc lập tuyến tính thì hệ ${all} cũng độc lập tuyến tính.`, `Mọi hệ con của hệ độc lập đều độc lập; nhưng thêm vectơ vào hệ độc lập có thể làm hệ phụ thuộc.`],
      [`Nếu hệ vectơ ${all} độc lập tuyến tính thì hạng của hệ bằng ${n}.`, `Nếu hệ vectơ ${all} có hạng bằng ${n - 1} thì hệ độc lập tuyến tính.`, `Hệ ${n} vectơ độc lập tuyến tính khi và chỉ khi hạng của hệ bằng ${n}.`],
      [`Nếu hệ vectơ ${part} độc lập tuyến tính và ${last} không biểu diễn tuyến tính được qua hệ đó thì hệ ${all} độc lập tuyến tính.`, `Nếu hệ vectơ ${part} độc lập tuyến tính và ${last} khác vectơ không thì hệ ${all} độc lập tuyến tính.`, `Thêm ${last} vào hệ độc lập mà hệ vẫn độc lập khi và chỉ khi ${last} không là tổ hợp tuyến tính của các vectơ đã có; chỉ khác vectơ không là chưa đủ.`],
    ],
  ];
}

const vectorTheory = defineTrueFalse(
  { templateId: "dm_vector_theory", title: "Lý thuyết: cơ sở, độc lập và phụ thuộc tuyến tính", chapter: "vector_space" },
  (rng, hard) => {
    const n = rng.pick([3, 4, 5]);
    const makers = theoryFacts(n).map((facts): StatementMaker => {
      const [yes, no, explain] = facts[hard ? rng.int(1, 2) : rng.int(0, 1)];
      return claimFact(true, yes, no, explain);
    });
    return {
      stem: `Trong không gian tuyến tính ${m(R(n))}, xét tính đúng sai của các khẳng định sau:`,
      ordered: true,
      intro: [`Số chiều của ${m(R(n))} là ${n}: mỗi cơ sở có đúng ${n} vectơ và hệ độc lập tuyến tính có nhiều nhất ${n} vectơ.`],
      pool: makers,
    };
  },
);

const mapEigen = defineTrueFalse(
  { templateId: "dm_map_eigen", title: "Ma trận của ánh xạ, giá trị riêng và vectơ riêng", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const [a, b] = distinctInts(rng, 2, -3, 5, [0]);
    if (a === -b) return null;
    // a là giá trị riêng kép; có hoặc không đủ 2 vectơ riêng độc lập.
    const D = diagonal([a, a, b]);
    if (rng.bool()) D[0][1] = rat(1);
    const { A, P } = randomSimilar(rng, D, 9);
    const columns = transpose(P);
    const [largest, smallest] = [Math.max(a, b), Math.min(a, b)];
    const good = largest === b ? columns[2] : columns[0];
    const bad = largest === b ? columns[0] : columns[2];
    const dimension = 3 - rank(sub(A, scale(identity(3), smallest)));
    // Tổng hai phần tử: bẫy đọc nhầm hàng thành cột.
    const [i, j] = distinctInts(rng, 2, 0, 2);
    const entry = (r: number, c: number) => `a_{${r + 1}${c + 1}}`;
    const pairSum = A[i][j].add(A[j][j]);
    const k = hard ? 2 : 1;
    const [ak, bk] = [a ** k, b ** k];
    const powered = pow("A", k);
    return {
      stem: `Cho ánh xạ tuyến tính ${m(`f: ${R(3)} \\to ${R(3)}`)} xác định bởi công thức ${dm(mapFormula(A))} với ${inSpace(3)}. Gọi ${m("A = (a_{ij})")} là ma trận của ${m("f")} trong cơ sở chính tắc của ${m(R(3))}. Xét tính đúng sai của các mệnh đề sau:`,
      ordered: true,
      intro: [
        `Mỗi hàng của ${m("A")} là các hệ số của một thành phần: ${dm(`A = ${pmatrix(A)}.`)}`,
        `Đa thức đặc trưng ${m(`\\det(A - \\lambda I) = ${factored([a, a, b], "\\lambda", -1)}`)}, nên các giá trị riêng là ${m(`\\lambda = ${a}`)} (bội 2) và ${m(`\\lambda = ${b}`)}.`,
      ],
      pool: [
        claimNumber(pairSum, rng.shuffle([A[j][i].add(A[j][j]), pairSum.neg()]), (v) => `${m(`${entry(i, j)} + ${entry(j, j)} = ${v}`)}.`, `${m(`${entry(i, j)} = ${num(A[i][j])}`)} (hàng ${i + 1}, cột ${j + 1}) và ${m(`${entry(j, j)} = ${num(A[j][j])}`)}, tổng bằng ${m(num(pairSum))}.`),
        claimNumber(ak + bk, rng.shuffle([2 * ak + bk, ak + 2 * bk]), (v) => `Tổng các giá trị riêng **phân biệt** của ${m(powered)} là ${m(v)}.`, hard ? `Giá trị riêng của ${m("A^2")} là bình phương các giá trị riêng của ${m("A")}: ${m(num(ak))} (bội 2) và ${m(num(bk))}; tổng các giá trị phân biệt là ${m(`${ak} + ${signed(bk)} = ${ak + bk}`)}.` : `Mỗi giá trị riêng phân biệt chỉ tính một lần: ${m(`${a} + ${signed(b)} = ${a + b}`)}.`),
        claimText(vec(good), [vec(bad)], (v) => `${m(`x = ${v}`)} là một vectơ riêng ứng với giá trị riêng lớn nhất của ${m("A")}.`, `Giá trị riêng lớn nhất là ${m(String(largest))}. Kiểm tra: ${m(`f${vec(good)} = ${vec(multiplyVector(A, good))} = ${formatTerm(largest, vec(good))}`)}, còn ${m(`f${vec(bad)} = ${vec(multiplyVector(A, bad))}`)} ứng với giá trị riêng ${m(String(smallest))}.`),
        claimNumber(dimension, [dimension === 1 ? 2 : 1], (v) => `Các vectơ riêng ứng với giá trị riêng nhỏ nhất của ${m("A")} hợp với vectơ không tạo thành một không gian con ${m(v)} chiều.`, `Giá trị riêng nhỏ nhất là ${m(String(smallest))}: ${echelonStep(sub(A, scale(identity(3), smallest)))} nên ${m(`r(${minusI("A", smallest)}) = ${3 - dimension}`)} và số chiều là ${m(`3 - ${3 - dimension} = ${dimension}`)}.`),
      ],
    };
  },
);

// =============================================================================
// Phần III — Câu 13 đến Câu 16 (đáp án là một số)
// =============================================================================

const inverseFraction = defineShort(
  { templateId: "dm_inverse_fraction", title: "Tổng phần tử của ma trận nghịch đảo dạng m/n", chapter: "matrix_determinant" },
  (rng, hard) => {
    const A = matrixWithDet(rng, 5, 2, 90);
    const d = det(A);
    const B = inverse(A);
    const cells = distinctInts(rng, 3, 0, 8).map((c) => [Math.floor(c / 3), c % 3]);
    const weights = hard ? cells.map(() => rng.nonZero(-3, 3)) : [1, 1, 1];
    if (hard && weights.every((w) => Math.abs(w) === 1)) return null;
    const total = sum(cells.map(([i, j], t) => B[i][j].mul(weights[t])));
    if (total.isInteger()) return null;
    const names = cells.map(([i, j]) => `b_{${i + 1}${j + 1}}`);
    const answer = Math.abs(total.num + total.den);
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Đặt ${m("A^{-1} = B = (b_{ij})")}. ${hard ? "Giá trị của biểu thức" : "Tổng"} ${m(linear(weights, names))} là ${m("\\dfrac{m}{n}")} với ${m("m, n \\in \\mathbb{Z}")}, ${m("n > 0")} và ${m("\\dfrac{m}{n}")} là phân số tối giản. Tính ${m("|m + n|")}.`,
      answer,
      solution: [
        `Khai triển theo hàng thứ nhất: ${dm(expandNumeric(A, "\\det A"))}`,
        `Ma trận nghịch đảo: ${dm(`B = \\dfrac{1}{\\det A}A^* = ${formatTerm(rat(1, d.num), pmatrix(adjugate(A)))}.`)}`,
        `Các phần tử cần dùng: ${cells.map(([i, j], t) => m(`${names[t]} = ${num(B[i][j])}`)).join(", ")}.`,
        `Do đó ${m(`${linear(weights, names)} = ${hard ? cells.map(([i, j], t) => `${t === 0 ? weights[t] : signed(weights[t])} \\cdot ${signed(B[i][j])}`).join(" + ") : sumText(cells.map(([i, j]) => B[i][j]))} = ${num(total)}`)}.`,
        `Vậy ${m(`m = ${total.num}`)}, ${m(`n = ${total.den}`)} và ${m(`|m + n| = |${total.num} + ${total.den}| = ${answer}`)}.`,
      ],
    };
  },
);

const fixedUnknown = defineShort(
  { templateId: "dm_fixed_unknown", title: "Ẩn không phụ thuộc ẩn tự do trong hệ vô số nghiệm", chapter: "linear_system" },
  (rng, hard) => {
    const p = randomVector(rng, 3, -5, 6);
    const fixed = rng.int(0, 2);
    const F = [0, 1, 2].map((i) => [rat(!hard && i === fixed ? 0 : rng.nonZero(-4, 4))]);
    if (zeros(p) > 0) return null;
    let stemEnd: string;
    let ending: string;
    let answer: Rational;
    if (hard) {
      // T = c·x_i + d·x_j với c·F_i + d·F_j = 0 nên T không đổi.
      const [i, j] = distinctInts(rng, 2, 0, 2).sort((x, y) => x - y);
      const [fi, fj] = [F[i][0].num, F[j][0].num];
      // Hệ số đầu của T luôn dương.
      const g = gcd(fi, fj) * Math.sign(fj);
      const [c, d] = [fj / g, -fi / g];
      if (Math.abs(c) === 1 && Math.abs(d) === 1) return null;
      const T = linear([c, d], [`x_${i + 1}`, `x_${j + 1}`]);
      answer = dot([c, d], [p[i], p[j]]);
      stemEnd = `Biết rằng hệ có vô số nghiệm và biểu thức ${m(`T = ${T}`)} nhận cùng một giá trị với mọi nghiệm của hệ. Giá trị của ${m("T")} là bao nhiêu?`;
      ending = `Thay vào ${m("T")}, các số hạng chứa ${m("x_4")} triệt tiêu: ${m(`T = ${c} \\cdot ${signed(p[i])} + ${signed(d)} \\cdot ${signed(p[j])} = ${num(answer)}`)}.`;
    } else {
      answer = p[fixed];
      stemEnd = `Biết rằng hệ có vô số nghiệm và ${m(`x_${fixed + 1}`)} là ẩn không phụ thuộc vào ẩn tự do. Giá trị của ${m(`x_${fixed + 1}`)} là bao nhiêu?`;
      ending = `Biểu thức của ${m(`x_${fixed + 1}`)} không chứa ẩn tự do, nên ${m(`x_${fixed + 1} = ${num(answer)}`)} với mọi nghiệm của hệ.`;
    }
    const system = systemFromReduced(rng, 4, F, p, 12);
    if (!system) return null;
    return {
      stem: `Cho hệ phương trình ${dm(`${systemOf(system.augmented)}.`)} ${stemEnd}`,
      answer,
      solution: [
        `Đưa ma trận hệ số mở rộng về dạng bậc thang: ${echelonAugmentedStep(system.augmented)}`,
        `${m("r(A) = r(\\bar{A}) = 3 < 4")} nên hệ có vô số nghiệm với một ẩn tự do ${m("x_4")}. Giải ngược: ${basicUnknowns(F, p, ["x_4"]).map((t, i) => m(`x_${i + 1} = ${t}`)).join(", ")}.`,
        ending,
      ],
    };
  },
);

const transitionDet = defineShort(
  { templateId: "dm_transition_det", title: "Định thức của ma trận chuyển cơ sở", chapter: "vector_space" },
  (rng, hard) => {
    const A = randomMatrix(rng, 3, 3, -2, 3);
    const a = det(A);
    if (!within(a, 2, 12) || countNonZero(A) < 6) return null;
    const B = hard ? randomMatrix(rng, 3, 3, -2, 3) : identity(3);
    const b = det(B);
    if (hard && (!within(b, 2, 12) || countNonZero(B) < 6 || b.abs().equals(a.abs()))) return null;
    // Đề mẫu (đáp án 0,5): ma trận chuyển từ (e) sang (a) đổi tọa độ theo (e) thành tọa độ
    // theo (a). Có tài liệu dùng quy ước ngược lại nên đề luôn nêu rõ công thức.
    const from = hard ? "b" : "e";
    const source = hard ? `cơ sở ${m("(b)")}` : `cơ sở chính tắc ${m("(e)")}`;
    const MA = "M_a";
    return {
      stem: `Trong không gian tuyến tính ${m(R(3))}, xét cơ sở ${m("(a) = \\{a_1, a_2, a_3\\}")} với ${listed("a", transpose(A))}${hard ? ` và cơ sở ${m("(b) = \\{b_1, b_2, b_3\\}")} với ${listed("b", transpose(B))}` : ""}. Gọi ${m("T")} là ma trận chuyển cơ sở từ ${source} sang cơ sở ${m("(a)")}, tức là ${m(`[x]_a = T[x]_${from}`)} với mọi ${m(`x \\in ${R(3)}`)}. Tìm ${m("\\det T")}.`,
      answer: b.div(a),
      solution: [
        `Gọi ${m(MA)} là ma trận có các cột là ${m("a_1, a_2, a_3")}: ${dm(`${MA} = ${pmatrix(A)}, \\qquad \\det ${MA} = ${num(a)}.`)}`,
        hard ? `Tương tự, ${dm(`M_b = ${pmatrix(B)}, \\qquad \\det M_b = ${num(b)}.`)}` : "",
        hard
          ? `Với mọi ${m("x")}: ${m("x = M_a[x]_a = M_b[x]_b")}, suy ra ${m("[x]_a = M_a^{-1}M_b[x]_b")}, tức ${m("T = M_a^{-1}M_b")}.`
          : `Với mọi ${m("x")}: ${m("[x]_e = M_a[x]_a")}, suy ra ${m("[x]_a = M_a^{-1}[x]_e")}, tức ${m("T = M_a^{-1}")}.`,
        `Vậy ${m(`\\det T = \\dfrac{${num(b)}}{${num(a)}} = ${num(b.div(a))}`)}.`,
        `Lưu ý quy ước: nếu tài liệu định nghĩa ma trận chuyển cơ sở là ma trận có các cột là tọa độ của cơ sở mới theo cơ sở cũ thì đó là ${m("T^{-1}")} và định thức là số nghịch đảo ${m(num(a.div(b)))}. Hãy đọc kỹ công thức cho trong đề.`,
      ],
    };
  },
);

const preimage = defineShort(
  { templateId: "dm_preimage", title: "Tìm tọa độ của x từ f(x) và một điều kiện", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const n = hard ? 4 : 3;
    const A = randomMatrix(rng, n - 1, n, -3, 4);
    if (countNonZero(A) < n * (n - 1) - 1) return null;
    const x = randomVector(rng, n, -4, 6);
    const w = Array.from({ length: n }, () => rat(hard ? rng.nonZero(-2, 3) : 1));
    const full = [...A, w];
    if (zeros(x) > 1 || det(full).isZero() || !within(det(full), 1, 40)) return null;
    const image = multiplyVector(A, x);
    const right = [...image, dot(w, x)];
    if (maxAbs(right) > 40) return null;
    const names = indexed("x", n);
    const ask = rng.int(0, n - 1);
    return {
      stem: `Cho ánh xạ tuyến tính ${m(`f: ${R(n)} \\to ${R(n - 1)}`)} có ma trận trong các cơ sở chính tắc là ${dm(`A = ${pmatrix(A)}.`)} Biết ${m(`x = ${coords(names)}`)} thỏa mãn ${m(`f(x) = ${vec(image)}`)} và ${m(`${linear(w, names)} = ${num(right[n - 1])}`)}. Tìm ${m(names[ask])}.`,
      answer: x[ask],
      solution: [
        `Viết ${m("f(x) = Ax")} cùng với điều kiện đã cho thành hệ ${dm(systemText(full, right, names))}`,
        echelonAugmentedStep(augment(full, right)),
        `Hệ có nghiệm duy nhất ${m(`x = ${vec(x)}`)}, do đó ${m(`${names[ask]} = ${num(x[ask])}`)}.`,
      ],
    };
  },
);

/** Thứ tự phần tử chính là thứ tự Câu 1–8, 9–12, 13–16 của đề mẫu. */
export const SAMPLE_TEMPLATES: TemplateSet = {
  part1: [detShift, rankChoice, cramerMatrix, generalSolution, vectorCombination, coordinates, mapValue, linearity],
  part2: [twoMatrices, systemFiveUnknowns, vectorTheory, mapEigen],
  part3: [inverseFraction, fixedUnknown, transitionDet, preimage],
};
