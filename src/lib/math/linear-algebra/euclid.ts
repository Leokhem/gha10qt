/**
 * MODULE MỞ RỘNG — Không gian Euclid (tích vô hướng, chuẩn/góc, trực giao, Gram–Schmidt,
 * hình chiếu trực giao, đưa dạng toàn phương về chính tắc bằng phép biến đổi trực giao).
 *
 * KHÔNG thuộc phạm vi mặc định: không file nào được import tĩnh module này.
 * `exam-generator.ts` chỉ nạp nó (dynamic import) khi `includeEuclid === true`.
 */
import { formatTerms } from "../latexFormat";
import { characteristicPolynomial } from "../matrix";
import {
  countNonZero,
  distinctInts,
  dot,
  factored,
  isIntegerMatrix,
  isZeroVector,
  linearCombination,
  matrix,
  maxAbs,
  multiplyVector,
  num,
  pmatrix,
  randomVector,
  scale,
  setText,
  signed,
  systemText,
  transpose,
  tuple,
  vectorAdd,
  vectorScale,
  vectorSub,
  vector,
  zeros,
  add,
  multiply,
  type Matrix,
  type Vector,
} from "./matrix-utils";
import { listVectors, sum, sumText } from "./builders";
import { rationalRoots } from "../polynomial";
import { Rational, rat, type RationalLike } from "./rational";
import { claimFact, claimNumber, claimText, defineMcq, defineShort, defineTrueFalse, dm, m, type Rng } from "./template-kit";
import type { McqItem, QuestionTemplate, ShortAnswerItem, TemplateSet, TrueFalseItem } from "./types";

const ip = (u: string, v: string): string => `\\langle ${u}, ${v} \\rangle`;
const norm2 = (u: string): string => `\\|${u}\\|^2`;
const normSquared = (u: Vector): Rational => dot(u, u);
const STANDARD = "với tích vô hướng chính tắc";

/** Bộ vectơ nguyên đôi một trực giao trong R³ (chuẩn nhỏ), xáo thứ tự, dấu và tọa độ. */
const FRAMES: readonly (readonly [number, number, number])[][] = [
  [[1, 1, 1], [1, -1, 0], [1, 1, -2]],
  [[1, 2, 2], [2, 1, -2], [2, -2, 1]],
  [[1, 1, 0], [1, -1, 1], [1, -1, -2]],
  [[1, 0, 1], [0, 1, 0], [1, 0, -1]],
  [[1, 2, 0], [2, -1, 1], [2, -1, -5]],
];

function randomFrame(rng: Rng): Vector[] {
  const order = rng.shuffle([0, 1, 2]);
  const signs = order.map(() => rng.sign());
  return rng.shuffle(rng.pick(FRAMES)).map((v) => vector(order.map((j, i) => signs[i] * v[j])));
}

/** Ma trận đối xứng của dạng toàn phương → "x_1^2 + 4x_1x_2 - ..." */
function quadraticText(A: Matrix): string {
  const n = A.length;
  const terms: { coef: RationalLike; body: string }[] = [];
  for (let i = 0; i < n; i++) terms.push({ coef: A[i][i], body: `x_${i + 1}^2` });
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) terms.push({ coef: A[i][j].mul(2), body: `x_${i + 1}x_${j + 1}` });
  return formatTerms(terms);
}

const canonicalText = (values: readonly RationalLike[]): string =>
  formatTerms(
    [...values]
      .map((v) => Rational.from(v))
      .sort((a, b) => b.compare(a))
      .map((coef, i) => ({ coef, body: `y_${i + 1}^2` })),
  );

/** A = Σ λᵢ·wᵢwᵢᵀ/‖wᵢ‖² — ma trận đối xứng có hệ vectơ riêng trực giao định trước. */
function symmetricFromFrame(frame: readonly Vector[], eigen: readonly number[]): Matrix {
  return frame.reduce(
    (acc, w, i) => add(acc, scale(multiply(transpose([w]), [w]), rat(eigen[i]).div(normSquared(w)))),
    zeros(frame[0].length, frame[0].length),
  );
}

/** Dạng toàn phương hệ số nguyên có các giá trị riêng nguyên cho trước. */
function randomQuadratic(rng: Rng, hard: boolean, lo: number, hi: number): { A: Matrix; eigen: number[] } | null {
  const [p, q] = rng.pick([[1, 1], [1, 2], [2, 1]]);
  const s = rng.sign();
  const frame = hard ? randomFrame(rng) : [vector([p, s * q]), vector([-s * q, p])];
  const eigen = frame.map(() => rng.int(lo, hi));
  if (new Set(eigen).size === 1 || eigen.includes(0)) return null;
  const A = symmetricFromFrame(frame, eigen);
  // Hệ số chéo là 2a_ij nên chỉ cần 2A nguyên và đường chéo nguyên.
  if (!isIntegerMatrix(scale(A, 2)) || A.some((r, i) => !r[i].isInteger())) return null;
  if (countNonZero(A) < (hard ? 7 : 4)) return null;
  return { A, eigen: eigen.sort((x, y) => y - x) };
}

/** Phép chiếu của u lên không gian sinh bởi hai vectơ độc lập (phương trình chuẩn). */
function projectOnPlane(u: Vector, a: Vector, b: Vector): { coefs: Vector; projection: Vector } {
  const d = normSquared(a).mul(normSquared(b)).sub(dot(a, b).pow(2));
  const alpha = dot(u, a).mul(normSquared(b)).sub(dot(u, b).mul(dot(a, b))).div(d);
  const beta = dot(u, b).mul(normSquared(a)).sub(dot(u, a).mul(dot(a, b))).div(d);
  return { coefs: [alpha, beta], projection: linearCombination([alpha, beta], [a, b]) };
}

const chi = (A: Matrix): string => factored(rationalRoots(characteristicPolynomial(A)), "\\lambda", A.length % 2 === 0 ? 1 : -1);

// =============================================================================
// Phần I
// =============================================================================

const normCombination = defineMcq(
  { templateId: "eu_p1_norm_combination", title: "Chuẩn và tích vô hướng của tổ hợp tuyến tính", chapter: "euclid" },
  (rng, hard) => {
    const a = rng.int(2, 5);
    const b = rng.int(2, 5);
    const c = rng.nonZero(-(a * b - 1), a * b - 1);
    const [p, q] = [rng.int(2, 3), rng.nonZero(-3, 3)];
    const value = p * p * a * a + 2 * p * q * c + q * q * b * b;
    const combo = formatTerms([{ coef: p, body: "u" }, { coef: q, body: "v" }]);
    const expansion = `${norm2(combo)} = ${p * p}${norm2("u")} ${p * q < 0 ? "-" : "+"} ${Math.abs(2 * p * q)}${ip("u", "v")} + ${q * q === 1 ? "" : q * q}${norm2("v")}`;
    const wrong = [p * p * a * a + p * q * c + q * q * b * b, p * p * a * a + q * q * b * b, p * p * a * a - 2 * p * q * c + q * q * b * b, value + 2 * c, value + 1];
    if (!hard) {
      return {
        stem: `Trong không gian Euclid cho hai vectơ ${m("u, v")} thỏa mãn ${m(`\\|u\\| = ${a}`)}, ${m(`\\|v\\| = ${b}`)} và ${m(`${ip("u", "v")} = ${c}`)}. Giá trị của ${m(norm2(combo))} bằng`,
        correct: m(String(value)),
        distractors: wrong.map((x) => m(String(x))),
        solution: [
          `Khai triển theo tính song tuyến tính: ${dm(`${expansion}.`)}`,
          `Thay số: ${m(`${p * p} \\cdot ${a * a} + ${signed(2 * p * q)} \\cdot ${signed(c)} + ${q * q} \\cdot ${b * b} = ${value}`)}.`,
          "Lỗi hay gặp: quên hệ số 2 ở số hạng tích vô hướng, hoặc bỏ luôn số hạng này.",
        ],
      };
    }
    const plus = a * a + 2 * c + b * b;
    return {
      stem: `Trong không gian Euclid cho hai vectơ ${m("u, v")} thỏa mãn ${m(`\\|u\\| = ${a}`)}, ${m(`\\|v\\| = ${b}`)} và ${m(`${norm2("u + v")} = ${plus}`)}. Giá trị của ${m(norm2(combo))} bằng`,
      correct: m(String(value)),
      distractors: [p * p * a * a + 4 * p * q * c + q * q * b * b, ...wrong].map((x) => m(String(x))),
      solution: [
        `Từ ${m(`${norm2("u + v")} = ${norm2("u")} + 2${ip("u", "v")} + ${norm2("v")}`)}: ${m(`2${ip("u", "v")} = ${plus} - ${a * a} - ${b * b} = ${2 * c}`)}, nên ${m(`${ip("u", "v")} = ${c}`)}.`,
        `Khai triển: ${dm(`${expansion}.`)}`,
        `Thay số: ${m(`${p * p} \\cdot ${a * a} + ${signed(2 * p * q)} \\cdot ${signed(c)} + ${q * q} \\cdot ${b * b} = ${value}`)}.`,
      ],
    };
  },
);

const gramSchmidt = defineMcq(
  { templateId: "eu_p1_gram_schmidt", title: "Trực giao hóa Gram–Schmidt", chapter: "euclid" },
  (rng, hard) => {
    const [w1, w2, w3] = randomFrame(rng);
    const k = rng.nonZero(-2, 2);
    const v2 = vectorAdd(w2, vectorScale(w1, k));
    if (!hard) {
      if (maxAbs(v2) > 9) return null;
      return {
        stem: `Trong ${m("\\mathbb{R}^3")} ${STANDARD}, áp dụng quá trình trực giao hóa Gram–Schmidt (không chuẩn hóa) cho họ ${listVectors("v", [w1, v2])}, giữ nguyên ${m("u_1 = v_1")}. Vectơ ${m("u_2")} thu được là`,
        correct: m(tuple(w2)),
        distractors: [vectorAdd(v2, vectorScale(w1, k)), vectorScale(w1, k), vectorSub(v2, vectorScale(w1, dot(v2, w1))), vectorSub(v2, w1), v2].map((v) => m(tuple(v))),
        solution: [
          `Công thức: ${m(`u_2 = v_2 - \\dfrac{${ip("v_2", "u_1")}}{${norm2("u_1")}}u_1`)}.`,
          `Ta có ${m(`${ip("v_2", "u_1")} = ${num(dot(v2, w1))}`)}, ${m(`${norm2("u_1")} = ${num(normSquared(w1))}`)}, tỉ số bằng ${m(String(k))}.`,
          `Vậy ${m(`u_2 = ${formatTerms([{ coef: 1, body: tuple(v2) }, { coef: -k, body: tuple(w1) }])} = ${tuple(w2)}`)}.`,
          `Kiểm tra: ${m(`${ip("u_1", "u_2")} = ${num(dot(w1, w2))}`)}.`,
        ],
      };
    }
    const [a, b] = [rng.nonZero(-2, 2), rng.nonZero(-2, 2)];
    const v3 = linearCombination([a, b, 1], [w1, w2, w3]);
    if (maxAbs([...v2, ...v3]) > 10) return null;
    const coef = dot(v3, v2).div(normSquared(v2));
    return {
      stem: `Trong ${m("\\mathbb{R}^3")} ${STANDARD}, áp dụng quá trình trực giao hóa Gram–Schmidt (không chuẩn hóa) cho họ ${listVectors("v", [w1, v2, v3])}, giữ nguyên ${m("u_1 = v_1")}. Vectơ ${m("u_3")} thu được là`,
      correct: m(tuple(w3)),
      distractors: [
        // Trừ hình chiếu lên v₂ thay vì u₂; chỉ trừ một hình chiếu; cộng thay vì trừ.
        linearCombination([1, -a, coef.neg()], [v3, w1, v2]),
        linearCombination([1, -a], [v3, w1]),
        linearCombination([1, -b], [v3, w2]),
        linearCombination([1, a, b], [v3, w1, w2]),
        vectorScale(w3, 2),
      ].map((v) => m(tuple(v))),
      solution: [
        `Bước 1: ${m(`u_2 = v_2 - \\dfrac{${ip("v_2", "u_1")}}{${norm2("u_1")}}u_1 = ${formatTerms([{ coef: 1, body: "v_2" }, { coef: -k, body: "u_1" }])} = ${tuple(w2)}`)}.`,
        `Bước 2: ${dm(`u_3 = v_3 - \\frac{${ip("v_3", "u_1")}}{${norm2("u_1")}}u_1 - \\frac{${ip("v_3", "u_2")}}{${norm2("u_2")}}u_2`)} với hai tỉ số ${m(`\\dfrac{${num(dot(v3, w1))}}{${num(normSquared(w1))}} = ${a}`)} và ${m(`\\dfrac{${num(dot(v3, w2))}}{${num(normSquared(w2))}} = ${b}`)}.`,
        `Vậy ${m(`u_3 = ${formatTerms([{ coef: 1, body: tuple(v3) }, { coef: -a, body: tuple(w1) }, { coef: -b, body: tuple(w2) }])} = ${tuple(w3)}`)}.`,
        `Lưu ý: phải chiếu lên ${m("u_2")} (đã trực giao hóa), không phải ${m("v_2")}.`,
      ],
    };
  },
);

const projection = defineMcq(
  { templateId: "eu_p1_projection", title: "Hình chiếu trực giao lên không gian con", chapter: "euclid" },
  (rng, hard) => {
    const [w1, w2, n] = randomFrame(rng);
    const [a, b, c] = [rng.nonZero(-2, 3), rng.nonZero(-2, 3), rng.nonZero(-2, 2)];
    const p = linearCombination([a, b], [w1, w2]);
    const u = vectorAdd(p, vectorScale(n, c));
    // Khó: W cho bởi cơ sở KHÔNG trực giao.
    const k = hard ? rng.nonZero(-2, 2) : 0;
    const second = vectorAdd(w2, vectorScale(w1, k));
    if (maxAbs([...u, ...second]) > 12) return null;
    const naive = linearCombination([dot(u, w1).div(normSquared(w1)), dot(u, second).div(normSquared(second))], [w1, second]);
    const { coefs } = projectOnPlane(u, w1, second);
    return {
      stem: `Trong ${m("\\mathbb{R}^3")} ${STANDARD}, cho không gian con ${m("W")} sinh bởi ${listVectors("w", [w1, second])}. Hình chiếu trực giao của vectơ ${m(`u = ${tuple(u)}`)} lên ${m("W")} là`,
      correct: m(tuple(p)),
      distractors: [...(hard ? [naive] : []), vectorScale(n, c), ...rng.shuffle([vectorScale(w1, a), vectorScale(w2, b), vectorAdd(u, vectorScale(n, c)), vectorScale(p, -1)])].map((v) => m(tuple(v))),
      solution: [
        `Tìm ${m("p = \\alpha w_1 + \\beta w_2")} sao cho ${m("u - p")} vuông góc với ${m("w_1")} và ${m("w_2")}: ${dm(systemText([[normSquared(w1), dot(w1, second)], [dot(w1, second), normSquared(second)]], [dot(u, w1), dot(u, second)], ["\\alpha", "\\beta"]))}`,
        hard ? `Vì ${m(`${ip("w_1", "w_2")} = ${num(dot(w1, second))} \\ne 0`)} nên **không** được cộng hai hình chiếu lên từng vectơ; phải giải cả hệ (hoặc trực giao hóa trước).` : `Vì ${m(`${ip("w_1", "w_2")} = 0`)} nên hai phương trình tách rời.`,
        `Giải được ${m(`\\alpha = ${num(coefs[0])},\\; \\beta = ${num(coefs[1])}`)}, do đó ${m(`p = ${tuple(p)}`)}.`,
        `Kiểm tra: ${m(`u - p = ${tuple(vectorSub(u, p))}`)} vuông góc với cả ${m("w_1")} và ${m("w_2")}.`,
      ],
    };
  },
);

const canonicalForm = defineMcq(
  { templateId: "eu_p1_canonical_form", title: "Dạng chính tắc của dạng toàn phương qua biến đổi trực giao", chapter: "euclid" },
  (rng, hard) => {
    const quadratic = randomQuadratic(rng, hard, hard ? -4 : -5, hard ? 7 : 9);
    if (!quadratic) return null;
    const { A, eigen } = quadratic;
    // Bẫy: chỉ lấy hệ số của các bình phương (bỏ số hạng chéo), sai dấu giá trị riêng.
    const diagonalOnly = A.map((r, i) => r[i]);
    const shifted = eigen.map((t, i) => (i === 0 ? t + 1 : i === 1 ? t - 1 : t));
    const wrong = [
      eigen.map((t) => -t),
      diagonalOnly,
      shifted,
      eigen.map((t, i) => (i === 0 ? -t : t)),
      eigen.map((t, i) => (i === eigen.length - 1 ? -t : t)),
    ].map(canonicalText);
    return {
      stem: `Đưa dạng toàn phương ${dm(`q = ${quadraticText(A)}`)} về dạng chính tắc bằng phép biến đổi **trực giao**, với các hệ số xếp theo thứ tự giảm dần. Dạng chính tắc thu được là`,
      correct: m(canonicalText(eigen)),
      distractors: rng.shuffle(wrong).map(m),
      solution: [
        `Ma trận đối xứng của ${m("q")} (hệ số của ${m("x_ix_j")} phải **chia đôi**): ${dm(`A = ${pmatrix(A)}.`)}`,
        `Đa thức đặc trưng: ${m(`\\det(A - \\lambda I) = ${chi(A)}`)}, nên các giá trị riêng (kể cả bội) là ${m(eigen.join(";\\; "))}.`,
        `Phép biến đổi trực giao ${m("X = QY")} (các cột của ${m("Q")} là hệ vectơ riêng trực chuẩn) đưa ${m("q")} về ${m(canonicalText(eigen))}.`,
        "Hệ số của dạng chính tắc qua biến đổi trực giao phải là các giá trị riêng, khác với phương pháp Lagrange.",
      ],
    };
  },
);

// =============================================================================
// Phần II
// =============================================================================

const vectorsTrueFalse = defineTrueFalse(
  { templateId: "eu_p2_vectors", title: "Chuẩn, góc, trực giao và hình chiếu", chapter: "euclid" },
  (rng, hard) => {
    const n = hard ? 4 : 3;
    const u = randomVector(rng, n, -2, 3);
    const v = randomVector(rng, n, -2, 3);
    const w = randomVector(rng, n, -2, 3);
    if (isZeroVector(u) || isZeroVector(v) || [...u, ...v].filter((x) => x.isZero()).length > 2) return null;
    const uv = dot(u, v);
    const [uu, vv] = [normSquared(u), normSquared(v)];
    if (uv.isZero() || uu.mul(vv).equals(uv.mul(uv))) return null;
    // w chứa tham số m ở thành phần cuối; m₀ làm w ⟂ u.
    const last = u[n - 1];
    if (last.isZero()) return null;
    const m0 = dot(w.slice(0, -1), u.slice(0, -1)).neg().div(last);
    if (m0.isZero() || m0.den > 3) return null;
    const ratio = uv.div(uu);
    const u2 = vectorSub(v, vectorScale(u, ratio));
    const wrongU2 = vectorAdd(v, vectorScale(u, ratio));
    const distance = uu.add(vv).sub(uv.mul(2));
    const cos2 = uv.mul(uv).div(uu.mul(vv));
    const wText = `(${[...w.slice(0, -1).map(num), "m"].join(", ")})`;
    return {
      stem: `Trong ${m(`\\mathbb{R}^${n}`)} ${STANDARD}, cho các vectơ ${m(`u = ${tuple(u)}`)}, ${m(`v = ${tuple(v)}`)} và ${m(`w = ${wText}`)} với ${m("m")} là tham số thực. Xét tính đúng sai của các mệnh đề sau:`,
      intro: [`Ta có ${m(`${norm2("u")} = ${num(uu)}`)}, ${m(`${norm2("v")} = ${num(vv)}`)}, ${m(`${ip("u", "v")} = ${num(uv)}`)}.`],
      pool: [
        claimNumber(uv, [uv.neg(), uv.add(2)], (s) => `${m(`${ip("u", "v")} = ${s}`)}.`, `${m(`${ip("u", "v")} = ${sumText(u.map((x, i) => x.mul(v[i])))} = ${num(uv)}`)}.`),
        claimNumber(m0, rng.shuffle([m0.neg(), m0.add(1)]), (s) => `Vectơ ${m("w")} trực giao với ${m("u")} khi và chỉ khi ${m(`m = ${s}`)}.`, `${m(`${ip("w", "u")} = ${formatTerms([{ coef: last, body: "m" }, { coef: m0.mul(last).neg() }])} = 0 \\Leftrightarrow m = ${num(m0)}`)}.`),
        claimFact(uv.sign > 0, `Góc giữa hai vectơ ${m("u")} và ${m("v")} là góc nhọn.`, `Góc giữa hai vectơ ${m("u")} và ${m("v")} là góc tù.`, `${m(`\\cos(u, v) = \\dfrac{${ip("u", "v")}}{\\|u\\|\\|v\\|}`)} cùng dấu với ${m(`${ip("u", "v")} = ${num(uv)}`)} nên góc là góc ${uv.sign > 0 ? "nhọn" : "tù"}.`),
        claimNumber(distance, [uu.add(vv).add(uv.mul(2)), uu.add(vv)], (s) => `${m(`${norm2("u - v")} = ${s}`)}.`, `${m(`${norm2("u - v")} = ${num(uu)} - 2 \\cdot ${signed(uv)} + ${num(vv)} = ${num(distance)}`)}.`),
        claimText(tuple(u2), [tuple(wrongU2)], (s) => `Trực giao hóa Gram–Schmidt họ ${m("\\{u, v\\}")} (giữ nguyên ${m("u")}, không chuẩn hóa), vectơ thứ hai thu được là ${m(s)}.`, `${m(`v - \\dfrac{${ip("v", "u")}}{${norm2("u")}}u = ${formatTerms([{ coef: 1, body: "v" }, { coef: ratio.neg(), body: "u" }])} = ${tuple(u2)}`)}.`),
        claimNumber(cos2, [cos2.mul(rat(1, 2)), rat(1).sub(cos2)], (s) => `${m(`\\cos^2(u, v) = ${s}`)}.`, `${m(`\\cos^2(u, v) = \\dfrac{${ip("u", "v")}^2}{${norm2("u")}${norm2("v")}} = \\dfrac{${num(uv.mul(uv))}}{${num(uu.mul(vv))}} = ${num(cos2)}`)}.`),
      ],
    };
  },
);

const quadraticTrueFalse = defineTrueFalse(
  { templateId: "eu_p2_quadratic", title: "Dạng toàn phương và phép biến đổi trực giao", chapter: "euclid" },
  (rng, hard) => {
    const quadratic = randomQuadratic(rng, hard, rng.bool() ? 1 : -4, 8);
    if (!quadratic) return null;
    const { A, eigen } = quadratic;
    const n = A.length;
    const doubled = A.map((r, i) => r.map((x, j) => (i === j ? x : x.mul(2))));
    const outside = distinctInts(rng, 1, -5, 9, eigen)[0];
    const definite = eigen.every((t) => t > 0);
    const positive = eigen.filter((t) => t > 0).length;
    const x = randomVector(rng, n, -2, 2);
    if (isZeroVector(x)) return null;
    const value = dot(x, multiplyVector(A, x));
    const wrongValue = dot(x, multiplyVector(doubled, x));
    const wrongCanonical = canonicalText(eigen.map((t, i) => (i === 0 ? -t : t)));
    const max = eigen[0];
    return {
      stem: `Trong ${m(`\\mathbb{R}^${n}`)} ${STANDARD}, cho dạng toàn phương ${dm(`q(x) = ${quadraticText(A)}.`)} Gọi ${m("A")} là ma trận đối xứng của ${m("q")}. Xét tính đúng sai của các mệnh đề sau:`,
      intro: [
        `Ma trận của ${m("q")}: ${m(`A = ${pmatrix(A)}`)}. Đa thức đặc trưng ${m(`\\det(A - \\lambda I) = ${chi(A)}`)}, các giá trị riêng (kể cả bội): ${m(eigen.join(";\\; "))}.`,
      ],
      pool: [
        claimText(pmatrix(A), [pmatrix(doubled)], (s) => `${m(`A = ${s}`)}.`, `Phần tử ${m("a_{ij}")} (${m("i \\ne j")}) bằng một nửa hệ số của ${m("x_ix_j")}, nên ${m(`A = ${pmatrix(A)}`)}.`),
        claimNumber(rng.pick(eigen), [outside], (s) => `${m(`\\lambda = ${s}`)} là một giá trị riêng của ${m("A")}.`, `Tập giá trị riêng của ${m("A")} là ${m(setText(eigen))}.`),
        claimFact(definite, `Dạng toàn phương ${m("q")} xác định dương.`, `Dạng toàn phương ${m("q")} không xác định dương.`, `${m("q")} xác định dương khi và chỉ khi mọi giá trị riêng của ${m("A")} đều dương; ở đây các giá trị riêng là ${m(eigen.join(";\\; "))}.`),
        claimText(canonicalText(eigen), [wrongCanonical], (s) => `Tồn tại phép biến đổi trực giao đưa ${m("q")} về dạng ${m(s)}.`, `Qua phép biến đổi trực giao, hệ số của dạng chính tắc là các giá trị riêng: ${m(canonicalText(eigen))}.`),
        claimNumber(positive, [positive === n ? n - 1 : positive + 1], (s) => `Trong dạng chính tắc của ${m("q")} có đúng ${m(s)} hệ số dương.`, `Theo luật quán tính, số hệ số dương bằng số giá trị riêng dương của ${m("A")}: ${m(String(positive))}.`),
        claimNumber(value, [wrongValue, value.neg()], (s) => `${m(`q${tuple(x)} = ${s}`)}.`, `Thay trực tiếp vào biểu thức của ${m("q")}: ${m(`q${tuple(x)} = ${num(value)}`)}.`),
        claimNumber(max, [max + 1, max - 1], (s) => `Giá trị lớn nhất của ${m("q(x)")} trên mặt cầu đơn vị ${m("\\|x\\| = 1")} bằng ${m(s)}.`, `Trên ${m("\\|x\\| = 1")}, giá trị lớn nhất của ${m("q")} là giá trị riêng lớn nhất của ${m("A")}: ${m(String(max))}.`),
      ],
    };
  },
);

// =============================================================================
// Phần III
// =============================================================================

const distanceSquared = defineShort(
  { templateId: "eu_p3_distance_squared", title: "Bình phương khoảng cách tới không gian con", chapter: "euclid" },
  (rng, hard) => {
    const u = randomVector(rng, 3, -4, 5);
    const a = randomVector(rng, 3, -2, 3);
    if (isZeroVector(u) || isZeroVector(a)) return null;
    if (!hard) {
      const ratio = dot(u, a).div(normSquared(a));
      const p = vectorScale(a, ratio);
      const answer = normSquared(vectorSub(u, p));
      if (ratio.isZero() || answer.isZero() || answer.den > 7) return null;
      return {
        stem: `Trong ${m("\\mathbb{R}^3")} ${STANDARD}, cho ${m(`u = ${tuple(u)}`)} và ${m(`a = ${tuple(a)}`)}. Gọi ${m("p")} là hình chiếu trực giao của ${m("u")} lên đường thẳng sinh bởi ${m("a")}. Tính ${m(norm2("u - p"))} (số nguyên hoặc phân số tối giản).`,
        answer,
        solution: [
          `${m(`p = \\dfrac{${ip("u", "a")}}{${norm2("a")}}a = ${formatTerms([{ coef: ratio, body: "a" }])} = ${tuple(p)}`)}, với ${m(`${ip("u", "a")} = ${num(dot(u, a))}`)}, ${m(`${norm2("a")} = ${num(normSquared(a))}`)}.`,
          `Theo định lý Pythagore: ${dm(`${norm2("u - p")} = ${norm2("u")} - \\frac{${ip("u", "a")}^2}{${norm2("a")}} = ${num(normSquared(u))} - \\frac{${num(dot(u, a).pow(2))}}{${num(normSquared(a))}} = ${num(answer)}.`)}`,
        ],
      };
    }
    const b = randomVector(rng, 3, -2, 3);
    if (dot(a, b).isZero() || normSquared(a).mul(normSquared(b)).equals(dot(a, b).pow(2))) return null;
    const { coefs, projection: p } = projectOnPlane(u, a, b);
    const answer = normSquared(vectorSub(u, p));
    if (answer.isZero() || answer.den > 7 || coefs.some((c) => c.isZero() || c.den > 7)) return null;
    return {
      stem: `Trong ${m("\\mathbb{R}^3")} ${STANDARD}, cho ${m(`u = ${tuple(u)}`)} và không gian con ${m("W")} sinh bởi ${m(`a = ${tuple(a)}`)}, ${m(`b = ${tuple(b)}`)}. Gọi ${m("p")} là hình chiếu trực giao của ${m("u")} lên ${m("W")}. Tính ${m(norm2("u - p"))} (số nguyên hoặc phân số tối giản).`,
      answer,
      solution: [
        `Đặt ${m("p = \\alpha a + \\beta b")}; từ ${m("u - p \\perp a")} và ${m("u - p \\perp b")} có hệ ${dm(systemText([[normSquared(a), dot(a, b)], [dot(a, b), normSquared(b)]], [dot(u, a), dot(u, b)], ["\\alpha", "\\beta"]))}`,
        `Giải được ${m(`\\alpha = ${num(coefs[0])},\\; \\beta = ${num(coefs[1])}`)}, nên ${m(`p = ${tuple(p)}`)} và ${m(`u - p = ${tuple(vectorSub(u, p))}`)}.`,
        `Vậy ${m(`${norm2("u - p")} = ${num(answer)}`)}.`,
      ],
    };
  },
);

const orthogonalParams = defineShort(
  { templateId: "eu_p3_orthogonal_params", title: "Tham số để vectơ trực giao với các vectơ cho trước", chapter: "euclid" },
  (rng, hard) => {
    const n = hard ? 4 : 3;
    const unknowns = hard ? ["a", "b", "c"] : ["a", "b"];
    const values = unknowns.map(() => rng.nonZero(-4, 5));
    const fixed = rng.nonZero(-3, 3);
    const x = vector([...values, fixed]);
    const vectors = unknowns.map(() => {
      const v = randomVector(rng, n, -2, 3);
      // Chỉnh thành phần cuối để v ⟂ x.
      v[n - 1] = dot(v.slice(0, -1), x.slice(0, -1)).neg().div(fixed);
      return v;
    });
    if (vectors.some((v) => !v[n - 1].isInteger() || v[n - 1].abs().compare(12) > 0 || v.filter((y) => y.isZero()).length > 1)) return null;
    const M = vectors.map((v) => v.slice(0, -1));
    const rhs = vectors.map((v) => v[n - 1].mul(-fixed));
    const determinant = characteristicPolynomial(matrix(M)).at(-1)!;
    if (determinant.isZero()) return null;
    const answer = sum(values);
    return {
      stem: `Trong ${m(`\\mathbb{R}^${n}`)} ${STANDARD}, vectơ ${m(`x = (${[...unknowns, String(fixed)].join(", ")})`)} trực giao với tất cả các vectơ ${listVectors("v", vectors)}. Tính ${m(unknowns.join(" + "))}.`,
      answer,
      solution: [
        `Các điều kiện ${m(`${ip("x", "v_i")} = 0`)} cho hệ ${dm(systemText(M, rhs, unknowns))}`,
        `Hệ có định thức khác 0, nghiệm duy nhất ${m(unknowns.map((name, i) => `${name} = ${values[i]}`).join(",\\; "))}.`,
        `Kiểm tra: ${vectors.map((v, i) => m(`${ip("x", `v_${i + 1}`)} = ${num(dot(x, v))}`)).join(", ")}.`,
        `Vậy ${m(`${unknowns.join(" + ")} = ${sumText(values)} = ${num(answer)}`)}.`,
      ],
    };
  },
);

const part1: readonly QuestionTemplate<McqItem>[] = [normCombination, gramSchmidt, projection, canonicalForm];
const part2: readonly QuestionTemplate<TrueFalseItem>[] = [vectorsTrueFalse, quadraticTrueFalse];
const part3: readonly QuestionTemplate<ShortAnswerItem>[] = [distanceSquared, orthogonalParams];

export const EUCLID_TEMPLATES: TemplateSet = { part1, part2, part3 };
