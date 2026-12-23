/** Phần III — 8 template trả lời ngắn, đáp án quy về một số hữu tỉ (SCALAR), không có Euclid. */
import { formatTerms } from "../latexFormat";
import {
  affine1,
  constant,
  det,
  diagonal,
  distinctInts,
  evalPoly,
  factored,
  identity,
  inverse,
  isZeroVector,
  linear,
  linearCombination,
  matrix,
  maxAbs,
  multiply,
  multiplyVector,
  num,
  paramSystemText,
  paramText,
  pmatrix,
  pmatrixParam,
  pmatrixText,
  poly,
  power,
  powerBase,
  randomMatrix,
  randomSimilar,
  randomUnimodular,
  randomVector,
  scale,
  setText,
  signed,
  systemText,
  transpose,
  tuple,
  tupleText,
  add,
  type Matrix,
} from "./matrix-utils";
import {
  XYZ,
  combination,
  echelonAugmentedStep,
  expandDeterminant,
  explainSystemAt,
  listVectors,
  paramMatrixFromDiagonal,
  productOf,
  randomParamSystem,
  sum,
  sumEntries,
  sumText,
} from "./builders";
import { rat } from "./rational";
import { defineShort, dm, m } from "./template-kit";
import type { QuestionTemplate, ShortAnswerItem } from "./types";

const ANSWER_HINT = "(viết đáp án dưới dạng số nguyên hoặc phân số tối giản)";

// =============================================================================
// Ma trận & Định thức
// =============================================================================

const inverseSum = defineShort(
  { templateId: "p3_inverse_sum", title: "Tổng phần tử của ma trận nghịch đảo / nghiệm phương trình ma trận", chapter: "matrix_determinant" },
  (rng, hard) => {
    if (!hard) {
      const A = randomUnimodular(rng, 3, { maxEntry: 4, maxInverseEntry: 9 });
      const inv = inverse(A);
      return {
        stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Tính tổng tất cả các phần tử của ma trận nghịch đảo ${m("A^{-1}")}.`,
        answer: sumEntries(inv),
        solution: [
          `${m(`\\det A = ${num(det(A))} \\ne 0`)} nên ${m("A")} khả nghịch. Biến đổi Gauss–Jordan trên ${m("(A \\mid I)")} (hoặc dùng ma trận phụ hợp) được ${dm(`A^{-1} = ${pmatrix(inv)}.`)}`,
          `Tổng các hàng của ${m("A^{-1}")} lần lượt là ${m(inv.map((r) => num(sum(r))).join(";\\; "))}, nên tổng tất cả các phần tử là ${m(`${sumText(inv.map(sum))} = ${num(sumEntries(inv))}`)}.`,
        ],
      };
    }
    // AX = kX + B ⇔ (A - kI)X = B với C = A - kI unimodular.
    const C = randomUnimodular(rng, 3, { maxEntry: 3, maxInverseEntry: 7 });
    const k = rng.nonZero(-3, 3);
    const A = add(C, scale(identity(3), k));
    const X = randomMatrix(rng, 3, 3, -2, 3);
    const B = multiply(C, X);
    if (maxAbs(B) > 12) return null;
    const right = formatTerms([{ coef: k, body: "X" }, { coef: 1, body: "B" }]);
    const shifted = formatTerms([{ coef: 1, body: "A" }, { coef: -k, body: "I" }]);
    return {
      stem: `Cho hai ma trận ${dm(`A = ${pmatrix(A)}, \\quad B = ${pmatrix(B)}.`)} Biết ma trận ${m("X")} thỏa mãn ${m(`AX = ${right}`)}. Tính tổng tất cả các phần tử của ${m("X")}.`,
      answer: sumEntries(X),
      solution: [
        `Chuyển vế: ${m(`AX = ${right} \\Leftrightarrow (${shifted})X = B`)} (chú ý phải viết ${m(formatTerms([{ coef: k, body: "I" }]))}, không phải số ${m(String(k))}).`,
        `Ta có ${dm(`C = ${shifted} = ${pmatrix(C)}, \\quad \\det C = ${num(det(C))}, \\quad C^{-1} = ${pmatrix(inverse(C))}.`)}`,
        `Nhân ${m("C^{-1}")} vào bên trái: ${dm(`X = C^{-1}B = ${pmatrix(X)}.`)}`,
        `Tổng các phần tử: ${m(`${sumText(X.map(sum))} = ${num(sumEntries(X))}`)} (cộng theo từng hàng).`,
      ],
    };
  },
);

const determinantRoots = defineShort(
  { templateId: "p3_determinant_roots", title: "Phương trình định thức", chapter: "matrix_determinant" },
  (rng, hard) => {
    const [r1, r2, r3] = distinctInts(rng, 3, -4, 5);
    const repeated = hard && rng.bool();
    const roots = hard ? [r1, r2, repeated ? r1 : r3] : [r1, r2];
    const entries = roots.map((r) => affine1(1, -r));
    if (!hard) entries.push(constant(rng.sign()));
    const pm = paramMatrixFromDiagonal(rng, rng.shuffle(entries));
    if (!pm) return null;
    // Chuẩn: tổng các nghiệm. Khó: tổng bình phương các nghiệm phân biệt.
    const values = pm.roots;
    const answer = hard ? sum(values.map((r) => r.mul(r))) : sum(values);
    const set = setText(values);
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrixParam(pm.A, "m")}.`)} Tính ${hard ? "tổng bình phương" : "tổng"} tất cả các giá trị phân biệt của ${m("m")} để ${m("\\det A = 0")}.`,
      answer,
      solution: [
        expandDeterminant(pm.A, "m"),
        `${m(`\\det A = 0 \\Leftrightarrow m \\in ${set}`)}${repeated ? ` (nghiệm kép ${m(`m = ${r1}`)} chỉ tính một lần)` : ""}.`,
        hard
          ? `Tổng bình phương: ${m(`${values.map((r) => `${powerBase(r)}^2`).join(" + ")} = ${num(answer)}`)}.`
          : `Tổng các giá trị: ${m(`${sumText(values)} = ${num(answer)}`)}.`,
      ],
    };
  },
);

// =============================================================================
// Hệ phương trình tuyến tính
// =============================================================================

const systemLambda = defineShort(
  { templateId: "p3_system_lambda", title: "Giá trị tham số λ trong biện luận hệ", chapter: "linear_system" },
  (rng, hard) => {
    const L = "\\lambda";
    const sys = randomParamSystem(rng, hard);
    if (!sys) return null;
    const { rows, infinite, none } = sys;
    const p = rng.int(2, 4);
    const q = rng.int(2, 4);
    const answer = hard ? p * infinite - q * none : infinite + none;
    return {
      stem: hard
        ? `Cho hệ phương trình (tham số ${m(L)}) ${dm(paramSystemText(rows, XYZ, L))} Biết hệ có vô số nghiệm khi ${m(`${L} = a`)} và vô nghiệm khi ${m(`${L} = b`)}. Tính ${m(`${p}a - ${q}b`)}.`
        : `Cho hệ phương trình (tham số ${m(L)}) ${dm(paramSystemText(rows, XYZ, L))} Tính tổng tất cả các giá trị của ${m(L)} để hệ **không** có nghiệm duy nhất.`,
      answer,
      solution: [
        `Gọi ${m("A")} là ma trận hệ số. ${expandDeterminant(sys.coefficients, L)}`,
        `Hệ có nghiệm duy nhất khi và chỉ khi ${m(`\\det A \\ne 0 \\Leftrightarrow ${L} \\notin ${setText([infinite, none])}`)}.`,
        hard ? `• ${explainSystemAt(rows, infinite, L)}` : "",
        hard ? `• ${explainSystemAt(rows, none, L)}` : "",
        hard
          ? `Vậy ${m(`a = ${infinite}, b = ${none}`)} và ${m(`${p}a - ${q}b = ${p} \\cdot ${signed(infinite)} - ${q} \\cdot ${signed(none)} = ${answer}`)}.`
          : `Tổng các giá trị cần tìm: ${m(`${sumText([infinite, none])} = ${answer}`)}.`,
      ],
    };
  },
);

const interpolation = defineShort(
  { templateId: "p3_interpolation", title: "Tìm đa thức qua hệ phương trình", chapter: "linear_system" },
  (rng, hard) => {
    const degree = hard ? 3 : 2;
    const letters = ["a", "b", "c", "d"].slice(0, degree + 1);
    const coefs = letters.map((_, i) => rng.int(i === 0 ? 1 : -4, 4) * (i === 0 ? rng.sign() : 1));
    if (coefs.filter((c) => c === 0).length > 1) return null;
    const f = poly(coefs);
    const xs = distinctInts(rng, degree + 1, -2, 3).sort((x, y) => x - y);
    const ys = xs.map((x) => evalPoly(f, x));
    const weights = letters.map(() => rng.nonZero(-2, 3));
    if (weights.every((w) => w === weights[0]) || ys.some((y) => y.abs().compare(70) > 0)) return null;
    const answer = sum(coefs.map((c, i) => c * weights[i]));
    const generic = letters.map((l, i) => (i === degree ? l : `${l}x${degree - i > 1 ? `^${degree - i}` : ""}`)).join(" + ");
    const A = matrix(xs.map((x) => letters.map((_, i) => rat(x).pow(degree - i))));
    return {
      stem: `Cho đa thức ${m(`f(x) = ${generic}`)} thỏa mãn ${xs.map((x, i) => m(`f(${x}) = ${num(ys[i])}`)).join(", ")}. Tính giá trị của ${m(`T = ${linear(weights, letters)}`)}.`,
      answer,
      solution: [
        `Thay các điều kiện vào ${m("f(x)")} ta được hệ phương trình tuyến tính với ẩn ${m(letters.join(", "))}: ${dm(systemText(A, ys, letters))}`,
        `Định thức hệ số là định thức Vandermonde khác 0 nên hệ có nghiệm duy nhất: ${echelonAugmentedStep(A.map((r, i) => [...r, ys[i]]))}`,
        `Giải ngược: ${m(letters.map((l, i) => `${l} = ${coefs[i]}`).join(",\\; "))}, tức ${m(`f(x) = ${paramText(f, "x")}`)}.`,
        `Vậy ${m(`T = ${weights.map((w, i) => `${i === 0 ? w : signed(w)} \\cdot ${signed(coefs[i])}`).join(" + ")} = ${num(answer)}`)}.`,
      ],
    };
  },
);

// =============================================================================
// Không gian vectơ
// =============================================================================

const coordinateSum = defineShort(
  { templateId: "p3_coordinate_sum", title: "Tổng các tọa độ của vectơ trong một cơ sở", chapter: "vector_space" },
  (rng, hard) => {
    const B = randomUnimodular(rng, 3, { maxEntry: 3, maxInverseEntry: 6 });
    const x = randomVector(rng, 3, -4, 5);
    if (isZeroVector(x)) return null;
    const u = multiplyVector(B, x);
    const answer = sum(x);
    if (!hard) {
      return {
        stem: `Trong ${m("\\mathbb{R}^3")} cho cơ sở ${m("\\mathcal{B} = \\{v_1, v_2, v_3\\}")} với ${listVectors("v", transpose(B))}. Biết vectơ ${m(`u = ${tuple(u)}`)} có tọa độ ${m("(a, b, c)")} trong cơ sở ${m("\\mathcal{B}")}. Tính ${m("a + b + c")}.`,
        answer,
        solution: [
          `${m("u = av_1 + bv_2 + cv_3")} tương đương với hệ ${dm(systemText(B, u, ["a", "b", "c"]))}`,
          echelonAugmentedStep(B.map((r, i) => [...r, u[i]])),
          `Suy ra ${m(`(a, b, c) = ${tuple(x)}`)} và ${m(`a + b + c = ${sumText(x)} = ${num(answer)}`)}.`,
        ],
      };
    }
    // u cho bởi tọa độ y trong cơ sở B; hỏi tọa độ x trong cơ sở B' = {w}, với By = Cx.
    const T = randomUnimodular(rng, 3, { maxEntry: 2, maxInverseEntry: 5 });
    const C = multiply(B, T);
    const y = multiplyVector(T, x);
    if (maxAbs(C) > 8 || maxAbs(y) > 12) return null;
    return {
      stem: `Trong ${m("\\mathbb{R}^3")} cho hai cơ sở ${m("\\mathcal{B} = \\{v_1, v_2, v_3\\}")} và ${m("\\mathcal{B}' = \\{w_1, w_2, w_3\\}")} với ${listVectors("v", transpose(B))} và ${listVectors("w", transpose(C))}. Biết vectơ ${m("u")} có tọa độ ${m(tuple(y))} trong cơ sở ${m("\\mathcal{B}")} và có tọa độ ${m("(a, b, c)")} trong cơ sở ${m("\\mathcal{B}'")}. Tính ${m("a + b + c")}.`,
      answer,
      solution: [
        `Trước hết tìm ${m("u")}: ${m(`${combination("u", y, "v")} = ${tuple(u)}`)}.`,
        `Giải ${m("u = aw_1 + bw_2 + cw_3")}: ${echelonAugmentedStep(C.map((r, i) => [...r, u[i]]))}`,
        `Suy ra ${m(`(a, b, c) = ${tuple(x)}`)} và ${m(`a + b + c = ${sumText(x)} = ${num(answer)}`)}.`,
        `Cách khác: với ${m(`P = ${pmatrix(T)}`)} là ma trận chuyển cơ sở từ ${m("\\mathcal{B}")} sang ${m("\\mathcal{B}'")} thì ${m("[u]_{\\mathcal{B}'} = P^{-1}[u]_{\\mathcal{B}}")}.`,
      ],
    };
  },
);

const spanParam = defineShort(
  { templateId: "p3_span_param", title: "Tham số để vectơ thuộc không gian con sinh bởi họ vectơ", chapter: "vector_space" },
  (rng, hard) => {
    const n = hard ? 4 : 3;
    const vectors = randomMatrix(rng, 2, n, -3, 4);
    const minor = det(vectors.map((r) => r.slice(0, 2)));
    if (minor.isZero() || minor.abs().compare(5) > 0 || vectors.flat().filter((x) => x.isZero()).length > 1) return null;
    if (!hard) {
      // Hai thành phần đầu của u tùy ý: m có thể là phân số.
      const [p, q] = [rng.int(-5, 6), rng.int(-5, 6)];
      if (p === 0 && q === 0) return null;
      const coefs = multiplyVector(inverse(transpose(vectors.map((r) => r.slice(0, 2)))), [p, q]);
      const u = linearCombination(coefs, vectors);
      if (coefs.some((c) => c.isZero())) return null;
      return {
        stem: `Trong ${m("\\mathbb{R}^3")} cho các vectơ ${listVectors("v", vectors)} và ${m(`u = (${p}, ${q}, m)`)}. Tìm giá trị của ${m("m")} để ${m("u")} là tổ hợp tuyến tính của ${m("v_1, v_2")} ${ANSWER_HINT}.`,
        answer: u[2],
        solution: [
          `Cần tìm ${m("\\alpha, \\beta")} sao cho ${m("u = \\alpha v_1 + \\beta v_2")}. Hai thành phần đầu cho hệ ${dm(systemText(transpose(vectors.map((r) => r.slice(0, 2))), matrix([[p, q]])[0], ["\\alpha", "\\beta"]))}`,
          `Giải được ${m(`\\alpha = ${num(coefs[0])},\\; \\beta = ${num(coefs[1])}`)}.`,
          `Thành phần thứ ba: ${m(`m = ${signed(coefs[0])} \\cdot ${signed(vectors[0][2])} + ${signed(coefs[1])} \\cdot ${signed(vectors[1][2])} = ${num(u[2])}`)}.`,
        ],
      };
    }
    const coefs = [rng.nonZero(-3, 3), rng.nonZero(-3, 3)];
    const u = linearCombination(coefs, vectors);
    const [p, q] = [rng.int(2, 3), rng.int(2, 3)];
    const answer = u[2].mul(p).sub(u[3].mul(q));
    return {
      stem: `Trong ${m("\\mathbb{R}^4")} cho các vectơ ${listVectors("v", vectors)} và ${m(`u = (${num(u[0])}, ${num(u[1])}, a, b)`)}. Biết họ ${m("\\{v_1, v_2, u\\}")} có hạng bằng ${m("2")}. Tính ${m(`${p}a - ${q}b`)}.`,
      answer,
      solution: [
        `${m("v_1, v_2")} không tỉ lệ nên độc lập tuyến tính. Do đó hạng của ${m("\\{v_1, v_2, u\\}")} bằng 2 khi và chỉ khi ${m("u = \\alpha v_1 + \\beta v_2")}.`,
        `Hai thành phần đầu: ${dm(systemText(transpose(vectors.map((r) => r.slice(0, 2))), u.slice(0, 2), ["\\alpha", "\\beta"]))} cho ${m(`\\alpha = ${coefs[0]},\\; \\beta = ${coefs[1]}`)}.`,
        `Suy ra ${m(`a = ${num(u[2])},\\; b = ${num(u[3])}`)}.`,
        `Vậy ${m(`${p}a - ${q}b = ${p} \\cdot ${signed(u[2])} - ${q} \\cdot ${signed(u[3])} = ${num(answer)}`)}.`,
      ],
    };
  },
);

// =============================================================================
// Trị riêng – Vectơ riêng – Chéo hóa
// =============================================================================

const eigenUnknown = defineShort(
  { templateId: "p3_eigen_unknown", title: "Tìm phần tử chưa biết từ vectơ riêng", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const v = Array.from({ length: 3 }, () => rng.nonZero(-3, 3));
    const lambda = rng.int(-4, 5);
    const unknowns = hard ? ["a", "b", "c"] : ["a", "b"];
    // Hàng i có ẩn ở cột columns[i]; phần tử đó được tính ngược từ Av = λv.
    const columns = Array.from({ length: 3 }, () => rng.int(0, 2));
    const rows = rng.shuffle([0, 1, 2]).slice(0, unknowns.length).sort();
    const A: Matrix = randomMatrix(rng, 3, 3, -4, 5);
    for (let i = 0; i < 3; i++) {
      const j = columns[i];
      const rest = sum(A[i].map((x, c) => (c === j ? 0 : x.mul(v[c]))));
      A[i][j] = rat(lambda * v[i]).sub(rest).div(v[j]);
      if (!A[i][j].isInteger() || A[i][j].abs().compare(9) > 0) return null;
    }
    if (A.flat().filter((x) => x.isZero()).length > 2) return null;
    const trace = A[0][0].add(A[1][1]).add(A[2][2]);
    const shown = A.map((r, i) => r.map((x, j) => (rows.includes(i) && columns[i] === j ? unknowns[rows.indexOf(i)] : num(x))));
    if (hard) {
      // Ba ẩn + λ: cần thêm vết. Có nghiệm duy nhất khi vết thật sự phụ thuộc λ theo hệ thức này.
      const onDiagonal = [0, 1, 2].filter((i) => columns[i] === i);
      if (onDiagonal.length === 0 || onDiagonal.length === 3) return null;
    }
    const values = rows.map((i) => A[i][columns[i]]);
    const answer = sum([...values, lambda]);
    const free = [0, 1, 2].find((i) => !rows.includes(i));
    const names = [...unknowns, "\\lambda"];
    // Hàng i của Av = λv, đã gộp các số hạng không chứa ẩn.
    const rowText = (i: number) => {
      const j = rows.includes(i) ? columns[i] : -1;
      const known = sum(A[i].map((x, c) => (c === j ? 0 : x.mul(v[c]))));
      const left = formatTerms([...(j >= 0 ? [{ coef: v[j], body: unknowns[rows.indexOf(i)] }] : []), { coef: known }]);
      return `${left} = ${formatTerms([{ coef: v[i], body: "\\lambda" }])}`;
    };
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrixText(shown)}`)} với ${m(`${unknowns.join(", ")} \\in \\mathbb{R}`)}. Biết ${m(`v = ${tupleText(v.map(String))}`)} là vectơ riêng của ${m("A")} ứng với giá trị riêng ${m("\\lambda")}${hard ? ` và vết của ${m("A")} bằng ${m(num(trace))}` : ""}. Tính ${m(names.join(" + "))}.`,
      answer,
      solution: [
        `Điều kiện ${m("Av = \\lambda v")} (viết ${m("v")} dạng cột) cho ba phương trình:`,
        `${dm(`\\begin{cases} ${[0, 1, 2].map(rowText).join(" \\\\ ")} \\end{cases}`)}`,
        hard
          ? `Kết hợp với điều kiện vết ${m(`a_{11} + a_{22} + a_{33} = ${num(trace)}`)}, rút ${m(unknowns.join(", "))} theo ${m("\\lambda")} rồi thế vào, ta được ${m(`\\lambda = ${lambda}`)}.`
          : `Hàng thứ ${free! + 1} không chứa ẩn ${m("a, b")} nên cho ngay ${m(`\\lambda = ${lambda}`)}.`,
        `Thay ${m(`\\lambda = ${lambda}`)} vào các phương trình còn lại: ${m(unknowns.map((n, i) => `${n} = ${num(values[i])}`).join(",\\; "))}.`,
        `Vậy ${m(`${names.join(" + ")} = ${sumText([...values, lambda])} = ${num(answer)}`)}.`,
      ],
    };
  },
);

const eigenTrace = defineShort(
  { templateId: "p3_eigen_trace", title: "Vết của hàm ma trận qua giá trị riêng", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const eigen = distinctInts(rng, 3, -3, 4, [0]);
    const { A } = randomSimilar(rng, diagonal(eigen));
    const k = hard ? rng.nonZero(-3, 4) : 0;
    const exponent = hard ? 2 : rng.pick([3, 4]);
    const each = eigen.map((t) => rat(t).pow(exponent).add(rat(k, t)));
    const answer = sum(each);
    if (hard && answer.isInteger()) return null;
    const expr = hard ? formatTerms([{ coef: 1, body: "A^2" }, { coef: k, body: "A^{-1}" }]) : `A^${exponent}`;
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Tính vết (tổng các phần tử trên đường chéo chính) của ma trận ${m(expr)}${hard ? ` ${ANSWER_HINT}` : ""}.`,
      answer,
      solution: [
        `Đa thức đặc trưng: ${m(`\\det(A - \\lambda I) = ${factored(eigen, "\\lambda", -1)}`)}, nên các giá trị riêng của ${m("A")} là ${m(setText(eigen))}${hard ? ` và ${m(`\\det A = ${num(productOf(eigen))} \\ne 0`)}` : ""}.`,
        `${m("A = PDP^{-1}")} nên ${m(`${expr} = P\\left(${hard ? formatTerms([{ coef: 1, body: "D^2" }, { coef: k, body: "D^{-1}" }]) : `D^${exponent}`}\\right)P^{-1}`)}; vết không đổi qua phép đồng dạng.`,
        `Các giá trị riêng của ${m(expr)}: ${m(eigen.map((t, i) => `\\lambda = ${t} \\Rightarrow ${num(each[i])}`).join(";\\; "))}.`,
        `Vết cần tìm: ${m(`${sumText(each)} = ${num(answer)}`)}.`,
        hard ? "" : `Kiểm tra trực tiếp: ${m(`A^${exponent} = ${pmatrix(power(A, exponent))}`)}.`,
      ],
    };
  },
);

export const PART3_TEMPLATES: readonly QuestionTemplate<ShortAnswerItem>[] = [
  inverseSum,
  determinantRoots,
  systemLambda,
  interpolation,
  coordinateSum,
  spanParam,
  eigenUnknown,
  eigenTrace,
];
