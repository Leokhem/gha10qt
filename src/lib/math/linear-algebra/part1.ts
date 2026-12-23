/** Phần I — 16 template trắc nghiệm 4 lựa chọn (phạm vi mặc định, không có Euclid). */
import { formatTerms } from "../latexFormat";
import {
  affine1,
  columnVector,
  constant,
  countParametric,
  diagonal,
  distinctInts,
  dot,
  equals,
  evalPoly,
  evalPolyMatrix,
  factored,
  fromRoots,
  identity,
  inverse,
  isZeroVector,
  linear,
  linearCombination,
  matrix,
  maxAbs,
  maxPolyCoefficient,
  minorMatrix,
  det,
  multiply,
  multiplyPolyMatrix,
  multiplyVector,
  num,
  paramSystemText,
  paramText,
  pmatrix,
  pmatrixParam,
  poly,
  power,
  powerBase,
  randomMatrix,
  randomMatrixOfRank,
  randomSimilar,
  randomUnimodular,
  randomUpper,
  randomVector,
  scale,
  setText,
  signed,
  sub,
  systemText,
  toPolyMatrix,
  transpose,
  tuple,
  tupleText,
  vectorAdd,
  vectorEquals,
  type Matrix,
  type PolyMatrix,
  type Vector,
} from "./matrix-utils";
import {
  XYZ,
  augmentedMatrix,
  classifySystem,
  combination,
  echelonAugmentedStep,
  echelonStep,
  expandDeterminant,
  explainSystemAt,
  indexed,
  listVectors,
  paramMatrixFromDiagonal,
  productOf,
  productText,
  randomParamSystem,
  sum,
  sumText,
} from "./builders";
import { Rational, gcd, rat } from "./rational";
import { defineMcq, dm, m } from "./template-kit";
import type { McqItem, QuestionTemplate } from "./types";

/** Ma trận các định thức con M_ij (chưa nhân dấu) — dùng cho phương án nhiễu "quên đổi dấu". */
const minors = (A: Matrix): Matrix => A.map((r, i) => r.map((_, j) => det(minorMatrix(A, i, j))));
const cofactors = (A: Matrix): Matrix => minors(A).map((r, i) => r.map((x, j) => ((i + j) % 2 === 0 ? x : x.neg())));

// =============================================================================
// Ma trận & Định thức
// =============================================================================

const detScaling = defineMcq(
  { templateId: "p1_det_scaling", title: "Định thức của tích có nhân vô hướng", chapter: "matrix_determinant" },
  (rng, hard) => {
    const n = hard ? rng.pick([3, 4]) : 3;
    const k = rng.pick(hard ? [-2, 2, -3] : [-2, 2, -3, 3]);
    const a = rng.sign() * rng.int(2, hard ? 3 : 5);
    const b = rng.sign() * rng.int(2, 5);
    // [LaTeX, số mũ của định thức]; luôn có đúng một thừa số nghịch đảo.
    const inverted = rng.bool();
    const [aText, aPower] = inverted ? (["A^{-1}", -1] as const) : rng.pick([["A^T", 1], ["A^2", 2]] as const);
    const [bText, bPower] = inverted ? rng.pick([["B^T", 1], ["B^2", 2]] as const) : (["B^{-1}", -1] as const);
    // Khó: thêm thừa số A* (ma trận phụ hợp) với det(A*) = (det A)^{n-1}.
    const adjoint = hard ? n - 1 : 0;
    const expr = `${k}${aText}${bText}${hard ? "A^*" : ""}`;
    const detA = rat(a).pow(aPower);
    const detB = rat(b).pow(bPower);
    const value = rat(k).pow(n).mul(detA).mul(detB).mul(rat(a).pow(adjoint));
    const wrong = [
      rat(k).mul(detA).mul(detB).mul(rat(a).pow(adjoint)),
      value.neg(),
      rat(k).pow(n).mul(detA.inv()).mul(detB).mul(rat(a).pow(adjoint)),
      rat(k).pow(n).mul(detA).mul(detB.inv()).mul(rat(a).pow(adjoint)),
      ...(hard ? [value.mul(a), value.div(rat(a).pow(adjoint - 1))] : []),
    ];
    const factor = (base: number, exponent: number) => (exponent === 1 ? signed(base) : `${powerBase(base)}^{${exponent}}`);
    return {
      stem: `Cho ${m("A, B")} là hai ma trận vuông cấp ${m(String(n))} thỏa mãn ${m(`\\det A = ${a}`)} và ${m(`\\det B = ${b}`)}.${hard ? ` Gọi ${m("A^*")} là ma trận phụ hợp của ${m("A")}.` : ""} Giá trị của ${m(`\\det\\left(${expr}\\right)`)} bằng`,
      correct: m(num(value)),
      distractors: [wrong[0], ...rng.shuffle(wrong.slice(1))].map((v) => m(num(v))),
      solution: [
        `Với ma trận cấp ${m(`n = ${n}`)}: ${m("\\det(kX) = k^n\\det X")}, ${m("\\det(X^T) = \\det X")}, ${m("\\det(X^p) = (\\det X)^p")} (kể cả ${m("p = -1")})${hard ? `, và từ ${m("AA^* = (\\det A)I")} suy ra ${m("\\det(A^*) = (\\det A)^{n-1}")}` : ""}.`,
        `Do đó ${dm(`\\det\\left(${expr}\\right) = ${powerBase(k)}^${n} \\cdot ${factor(a, aPower)} \\cdot ${factor(b, bPower)}${hard ? ` \\cdot ${factor(a, adjoint)}` : ""} = ${num(value)}.`)}`,
        `Lỗi hay gặp: đưa ${m(String(k))} ra ngoài mà quên lũy thừa ${m(`n = ${n}`)}, hoặc quên rằng nghịch đảo ma trận thì định thức cũng nghịch đảo.`,
      ],
    };
  },
);

const inverseMatrix = defineMcq(
  { templateId: "p1_inverse_matrix", title: "Ma trận nghịch đảo / phương trình ma trận", chapter: "matrix_determinant" },
  (rng, hard) => {
    const A = randomUnimodular(rng, 3, { maxEntry: 3, maxInverseEntry: 7 });
    const d = det(A);
    const inv = inverse(A);
    const C = cofactors(A);
    const unsigned = scale(transpose(minors(A)), d);
    const steps = [
      `Khai triển theo hàng thứ nhất: ${m(`\\det A = ${productPairs(A[0], C[0])} = ${num(d)} \\ne 0`)}, nên ${m("A")} khả nghịch.`,
      `Ma trận các phần bù đại số ${m("A_{ij} = (-1)^{i+j}M_{ij}")} là ${m(`C = ${pmatrix(C)}`)}, và ${m("A^{-1} = \\dfrac{1}{\\det A}C^T")}: ${dm(`A^{-1} = ${pmatrix(inv)}.`)}`,
    ];
    if (!hard) {
      return {
        stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Ma trận nghịch đảo ${m("A^{-1}")} là`,
        correct: m(pmatrix(inv)),
        distractors: rng.shuffle([transpose(inv), scale(inv, -1), unsigned, transpose(unsigned)]).map((X) => m(pmatrix(X))),
        solution: [...steps, "Lỗi hay gặp: quên chuyển vị ma trận phần bù đại số hoặc quên dấu $(-1)^{i+j}$."],
      };
    }
    const X = randomMatrix(rng, 3, 3, -2, 3);
    const left = rng.bool();
    const B = left ? multiply(A, X) : multiply(X, A);
    if (maxAbs(B) > 12) return null;
    const solve = (Y: Matrix) => (left ? multiply(Y, B) : multiply(B, Y));
    return {
      stem: `Cho hai ma trận ${dm(`A = ${pmatrix(A)}, \\quad B = ${pmatrix(B)}.`)} Ma trận ${m("X")} thỏa mãn ${m(left ? "AX = B" : "XA = B")} là`,
      correct: m(pmatrix(X)),
      distractors: [left ? multiply(B, inv) : multiply(inv, B), ...rng.shuffle([solve(transpose(inv)), scale(X, -1), solve(unsigned)])].map(
        (Y) => m(pmatrix(Y)),
      ),
      solution: [
        ...steps,
        left
          ? `Nhân ${m("A^{-1}")} vào **bên trái** hai vế của ${m("AX = B")}: ${dm(`X = A^{-1}B = ${pmatrix(inv)}${pmatrix(B)} = ${pmatrix(X)}.`)}`
          : `Nhân ${m("A^{-1}")} vào **bên phải** hai vế của ${m("XA = B")}: ${dm(`X = BA^{-1} = ${pmatrix(B)}${pmatrix(inv)} = ${pmatrix(X)}.`)}`,
        "Phép nhân ma trận không giao hoán nên không được đổi phía khi nhân $A^{-1}$.",
      ],
    };
  },
);

/** "2 · 3 + (-1) · 4 + ..." */
function productPairs(u: Vector, v: Vector): string {
  return u.map((x, i) => `${i === 0 ? num(x) : signed(x)} \\cdot ${signed(v[i])}`).join(" + ");
}

const singularParam = defineMcq(
  { templateId: "p1_singular_param", title: "Tham số để ma trận suy biến / khả nghịch", chapter: "matrix_determinant" },
  (rng, hard) => {
    const [r1, r2] = distinctInts(rng, 2, -4, 5);
    if (r1 + r2 === 0) return null;
    const third = hard ? affine1(1, -r1) : constant(rng.sign());
    const pm = paramMatrixFromDiagonal(rng, rng.shuffle([affine1(1, -r1), affine1(1, -r2), third]));
    if (!pm) return null;
    const wrongSets = [[-r1, -r2], [r1], [r2], [r1, -r2], [-r1, r2]];
    const show = (values: number[]) => m(`m ${hard ? "\\notin" : "\\in"} ${setText(values)}`);
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrixParam(pm.A, "m")}.`)} ${hard ? `Ma trận ${m("A")} khả nghịch khi và chỉ khi` : `Tất cả các giá trị thực của ${m("m")} để ma trận ${m("A")} suy biến (không khả nghịch) là`}`,
      correct: show([r1, r2]),
      distractors: [show(wrongSets[0]), ...rng.shuffle(wrongSets.slice(1)).map(show)],
      solution: [
        `${m("A")} khả nghịch khi và chỉ khi ${m("\\det A \\ne 0")}.`,
        expandDeterminant(pm.A, "m"),
        `${m("\\det A = 0")} khi và chỉ khi ${m(`m \\in ${setText([r1, r2])}`)}${hard ? ` (${m(`m = ${r1}`)} là nghiệm kép nhưng vẫn là một giá trị phải loại)` : ""}.`,
        hard ? `Vậy ${m("A")} khả nghịch khi và chỉ khi ${show([r1, r2])}.` : `Vậy ${m("A")} suy biến khi và chỉ khi ${show([r1, r2])}.`,
      ],
    };
  },
);

const matrixPower = defineMcq(
  { templateId: "p1_matrix_power", title: "Lũy thừa ma trận", chapter: "matrix_determinant" },
  (rng, hard) => {
    if (!hard) {
      const u = randomVector(rng, 3, -2, 3);
      const v = randomVector(rng, 3, -2, 3);
      const t = dot(u, v);
      if ([...u, ...v].filter((x) => x.isZero()).length > 1 || t.abs().compare(2) < 0 || t.abs().compare(7) > 0) return null;
      const A = u.map((x) => v.map((y) => x.mul(y)));
      const n = rng.pick([20, 25, 50, 99, 100, 2024, 2025, 2026]);
      const base = num(t.abs());
      const show = (exponent: number, negative: boolean) => m(`${negative ? "-" : ""}${base}^{${exponent}}A`);
      const negative = t.sign < 0 && (n - 1) % 2 === 1;
      return {
        stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Khi đó ${m(`A^{${n}}`)} bằng`,
        correct: show(n - 1, negative),
        distractors: [show(n, t.sign < 0 && n % 2 === 1), show(n - 1, !negative), show(n + 1, negative), show(n - 2, negative)],
        solution: [
          `Các hàng của ${m("A")} tỉ lệ nên ${m("r(A) = 1")} và ${m(`A = ${columnVector(u)}${pmatrix([v])}`)}.`,
          `Vì ${m(`${pmatrix([v])}${columnVector(u)} = ${num(t)}`)} (đúng bằng vết của ${m("A")}) nên ${m(`A^2 = ${num(t)}A`)}.`,
          `Quy nạp: ${m(`A^n = ${powerBase(t)}^{n-1}A`)}. Với ${m(`n = ${n}`)}: ${m(`A^{${n}} = ${powerBase(t)}^{${n - 1}}A`)}${t.sign < 0 ? `, tức là ${show(n - 1, negative)}` : ""}.`,
        ],
      };
    }
    const [a, b, c] = [rng.nonZero(-3, 4), rng.nonZero(-3, 4), rng.nonZero(-3, 4)];
    const n = rng.int(8, 30);
    const A = matrix([[1, a, b], [0, 1, c], [0, 0, 1]]);
    const N = sub(A, identity(3));
    const s1 = a + b + c;
    const pairs = (n * (n - 1)) / 2;
    const value = 3 + n * s1 + pairs * a * c;
    if (s1 === 0) return null;
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Tổng tất cả các phần tử của ma trận ${m(`A^{${n}}`)} bằng`,
      correct: m(String(value)),
      distractors: [3 + n * s1, 3 + n * s1 + n * n * a * c, 3 + n * s1 + ((n * (n + 1)) / 2) * a * c, n * s1 + pairs * a * c].map((x) => m(String(x))),
      solution: [
        `Viết ${m("A = I + N")} với ${m(`N = ${pmatrix(N)}`)}. Ta có ${m(`N^2 = ${pmatrix(power(N, 2))}`)} và ${m("N^3 = 0")}.`,
        `Vì ${m("I")} và ${m("N")} giao hoán, theo nhị thức Newton: ${dm(`A^{${n}} = I + ${n}N + \\frac{${n} \\cdot ${n - 1}}{2}N^2 = I + ${n}N + ${pairs}N^2.`)}`,
        `Tổng phần tử của ${m("I, N, N^2")} lần lượt là ${m("3")}, ${m(String(s1))}, ${m(String(a * c))}. Vậy tổng cần tìm là ${m(`3 + ${n} \\cdot ${signed(s1)} + ${pairs} \\cdot ${signed(a * c)} = ${value}`)}.`,
        `Lỗi hay gặp: bỏ quên số hạng ${m("N^2")} hoặc dùng sai hệ số ${m("C_n^2")}.`,
      ],
    };
  },
);

const polynomialInverse = defineMcq(
  { templateId: "p1_polynomial_inverse", title: "Nghịch đảo từ đẳng thức đa thức ma trận", chapter: "matrix_determinant" },
  (rng, hard) => {
    const c = rng.int(1, 3);
    const s = rng.nonZero(-5, 5);
    const p = rng.nonZero(-7, 7);
    if (gcd(gcd(c, s), p) !== 1) return null;
    const k = hard ? rng.nonZero(-3, 3) : 0;
    // cA² - sA + pI = 0 ⇒ (A + kI)(cA - (s + ck)I) = -(p + k(s + ck))I = -qI
    const r = s + c * k;
    const q = p + k * r;
    if (Math.abs(q) < 2 || r === 0) return null;
    const show = (alpha: Rational, beta: Rational) =>
      m(formatTerms([{ coef: alpha, body: "A" }, { coef: beta, body: "I" }]));
    const alpha = rat(-c, q);
    const beta = rat(r, q);
    const square = [{ coef: c, body: "A^2" }, { coef: -s, body: "A" }];
    const target = hard ? formatTerms([{ coef: 1, body: "A" }, { coef: k, body: "I" }]) : "A";
    const inverseName = hard ? `(${target})^{-1}` : "A^{-1}";
    const other = formatTerms([{ coef: c, body: "A" }, { coef: -r, body: "I" }]);
    return {
      stem: `Cho ma trận vuông ${m("A")} thỏa mãn ${m(`${formatTerms([...square, { coef: p, body: "I" }])} = 0`)}, trong đó ${m("I")} là ma trận đơn vị cùng cấp. Khi đó ${m(inverseName)} bằng`,
      correct: show(alpha, beta),
      distractors: rng.shuffle([
        show(alpha.neg(), beta.neg()),
        show(alpha.mul(q), beta.mul(q)),
        show(alpha, beta.neg()),
        show(alpha.neg(), beta),
      ]),
      solution: [
        `Từ giả thiết: ${m(`${formatTerms(square)} = ${formatTerms([{ coef: -p, body: "I" }])}`)}.`,
        hard
          ? `Tìm cách làm xuất hiện thừa số ${m(target)}: ${dm(`(${target})(${other}) = ${formatTerms([...square, { coef: -k * r, body: "I" }])} = ${formatTerms([{ coef: -q, body: "I" }])}.`)}`
          : `Đặt ${m("A")} làm thừa số chung: ${m(`A(${other}) = ${formatTerms([{ coef: -p, body: "I" }])}`)}.`,
        `Chia hai vế cho ${m(String(-q))}, ta được ${m(`${inverseName} = ${num(rat(-1, q))}(${other})`)}, tức là ${show(alpha, beta)}.`,
      ],
    };
  },
);

// =============================================================================
// Hệ phương trình tuyến tính
// =============================================================================

const systemParam = defineMcq(
  { templateId: "p1_system_param", title: "Biện luận số nghiệm theo tham số", chapter: "linear_system" },
  (rng, hard) => {
    const sys = randomParamSystem(rng, hard);
    if (!sys) return null;
    const { rows, infinite, none } = sys;
    const wantNone = rng.bool();
    const [answer, other] = wantNone ? [none, infinite] : [infinite, none];
    const both = setText([infinite, none]);
    const fallback = -answer !== other && answer !== 0 ? [m(`m = ${-answer}`)] : [];
    return {
      stem: `Cho hệ phương trình (ẩn ${m("x, y, z")}, tham số ${m("m")}) ${dm(paramSystemText(rows, XYZ, "m"))} Hệ ${wantNone ? "vô nghiệm" : "có vô số nghiệm"} khi và chỉ khi`,
      correct: m(`m = ${answer}`),
      distractors: [m(`m = ${other}`), m(`m \\in ${both}`), ...rng.shuffle([m(`m \\notin ${both}`), ...fallback])],
      solution: [
        `Gọi ${m("A")} là ma trận hệ số, ${m("\\bar{A}")} là ma trận bổ sung. ${expandDeterminant(sys.coefficients, "m")}`,
        `• Nếu ${m(`m \\notin ${both}`)}: ${m("\\det A \\ne 0")}, hệ có nghiệm duy nhất (hệ Cramer).`,
        `• ${explainSystemAt(rows, infinite, "m")}`,
        `• ${explainSystemAt(rows, none, "m")}`,
        `Vậy hệ ${wantNone ? "vô nghiệm" : "có vô số nghiệm"} khi và chỉ khi ${m(`m = ${answer}`)}. (${m("\\det A = 0")} chưa đủ để kết luận, phải so sánh ${m("r(A)")} với ${m("r(\\bar{A})")}.)`,
      ],
    };
  },
);

const systemCombo = defineMcq(
  { templateId: "p1_system_combo", title: "Giá trị biểu thức của nghiệm hệ Cramer", chapter: "linear_system" },
  (rng, hard) => {
    const n = hard ? 4 : 3;
    const names = hard ? indexed("x", 4) : [...XYZ];
    const A = randomUnimodular(rng, n, { maxEntry: 3, maxInverseEntry: 12 });
    const x = randomVector(rng, n, -3, 4);
    if (x.filter((v) => v.isZero()).length > 1) return null;
    const w = Array.from({ length: n }, () => rng.nonZero(-2, 3));
    const b = multiplyVector(A, x);
    const value = dot(w, x);
    const flips = rng.shuffle(x.map((v, i) => value.sub(v.mul(2 * w[i]))));
    return {
      stem: `Gọi ${m(`(${names.join(", ")})`)} là nghiệm của hệ phương trình ${dm(systemText(A, b, names))} Giá trị của biểu thức ${m(`T = ${linear(w, names)}`)} bằng`,
      correct: m(num(value)),
      distractors: [...flips.slice(0, 2), value.neg(), ...flips.slice(2), value.add(1), value.sub(2)].map((v) => m(num(v))),
      solution: [
        `Biến đổi sơ cấp trên hàng của ma trận bổ sung: ${echelonAugmentedStep(A.map((r, i) => [...r, b[i]]))}`,
        `Giải ngược từ dưới lên: ${m(names.map((name, i) => `${name} = ${num(x[i])}`).join(",\\; "))}.`,
        `Vậy ${m(`T = ${linear(w, names)} = ${w.map((c, i) => `${i === 0 ? c : signed(c)} \\cdot ${signed(x[i])}`).join(" + ")} = ${num(value)}`)}.`,
      ],
    };
  },
);

const homogeneousDimension = defineMcq(
  { templateId: "p1_homogeneous_dimension", title: "Số chiều không gian nghiệm của hệ thuần nhất", chapter: "linear_system" },
  (rng, hard) => {
    if (!hard) {
      const [rows, cols] = rng.pick([[3, 4], [4, 5], [3, 5], [4, 4]]);
      const r = rng.int(2, Math.min(3, rows - 1));
      const A = randomMatrixOfRank(rng, rows, cols, r);
      const dim = cols - r;
      return {
        stem: `Cho hệ phương trình tuyến tính thuần nhất ${m("AX = 0")} với ${dm(`A = ${pmatrix(A)}.`)} Số chiều của không gian nghiệm của hệ bằng`,
        correct: m(String(dim)),
        distractors: [r, cols - rows, dim + 1, rows - r, dim + 2].filter((v) => v >= 0).map((v) => m(String(v))),
        solution: [
          `Đưa ${m("A")} về dạng bậc thang: ${echelonStep(A)}`,
          `Có ${r} hàng khác 0 nên ${m(`r(A) = ${r}`)}. Hệ có ${m(`n = ${cols}`)} ẩn, vậy số chiều của không gian nghiệm là ${m(`n - r(A) = ${cols} - ${r} = ${dim}`)}.`,
          "Lỗi hay gặp: trả lời bằng $r(A)$, hoặc lấy số ẩn trừ số phương trình mà không tính hạng.",
        ],
      };
    }
    const [r1, r2, r3] = distinctInts(rng, 3, -4, 4);
    if (r1 === 0 || r1 === -r2 || r1 === -r3) return null;
    const c = (lo = -2, hi = 2) => constant(rng.int(lo, hi));
    const first = [constant(1), c(), c(), c()];
    const second = [constant(0), constant(rng.sign()), c(), c()];
    const third = [constant(0), constant(0), fromRoots([r1, r2]), fromRoots([r1, r3])];
    const mix = toPolyMatrix(matrix([[1, 0, 0], [rng.nonZero(-2, 2), 1, 0], [rng.nonZero(-1, 1), rng.nonZero(-1, 1), 1]]));
    const A = multiplyPolyMatrix(mix, [first, second, third]);
    if (maxPolyCoefficient(A) > 16) return null;
    return {
      stem: `Cho hệ phương trình tuyến tính thuần nhất ${m("AX = 0")} với ${dm(`A = ${pmatrixParam(A, "m")}.`)} Không gian nghiệm của hệ có số chiều bằng ${m("2")} khi và chỉ khi`,
      correct: m(`m = ${r1}`),
      distractors: [m(`m \\in ${setText([r1, r2, r3])}`), ...rng.shuffle([m(`m = ${r2}`), m(`m = ${r3}`), m(`m = ${-r1}`)])],
      solution: [
        `Hệ có 4 ẩn nên số chiều của không gian nghiệm là ${m("4 - r(A)")}; yêu cầu bài toán tương đương ${m("r(A) = 2")}.`,
        `Khử dưới các trụ của cột 1 và cột 2, ma trận trở thành ${dm(pmatrixParam([first, second, third], "m"))} với hàng cuối là ${m(`(0,\\; 0,\\; ${factored([r1, r2], "m")},\\; ${factored([r1, r3], "m")})`)}.`,
        `${m("r(A) = 2")} khi và chỉ khi **cả hai** phần tử cuối cùng bằng 0, tức ${m(`m = ${r1}`)}. Với ${m(`m = ${r2}`)} hoặc ${m(`m = ${r3}`)} chỉ một phần tử bằng 0 nên ${m("r(A) = 3")}.`,
      ],
    };
  },
);

const generalSolution = defineMcq(
  { templateId: "p1_general_solution", title: "Nghiệm tổng quát của hệ vô số nghiệm", chapter: "linear_system" },
  (rng, hard) => {
    const free = hard ? 2 : 1;
    const n = 2 + free;
    const names = hard ? indexed("x", 4) : [...XYZ];
    const params = hard ? ["s", "t"] : ["t"];
    // Dạng bậc thang rút gọn [I | F | p]: ẩn cơ sở = p - F·(ẩn tự do).
    const F = randomMatrix(rng, 2, free, -3, 3);
    const p = [rng.nonZero(-3, 4), rng.nonZero(-3, 4)];
    if (F.some((r) => r.some((x) => x.isZero()))) return null;
    const reduced = matrix(F.map((r, i) => [i === 0 ? 1 : 0, i === 1 ? 1 : 0, ...r, p[i]]));
    const mix = randomMatrix(rng, 3, 2, -2, 3);
    const augmented = multiply(mix, reduced);
    if (classifySystem(augmented).rankA !== 2 || maxAbs(augmented) > 12 || augmented.some(isZeroVector)) return null;
    if (mix.some((r) => r.some((x) => x.isZero()))) return null;
    const show = (constants: readonly number[], coefs: Matrix) =>
      m(
        `(${names.join(", ")}) = ${tupleText([
          ...constants.map((c, i) => formatTerms([{ coef: c }, ...coefs[i].map((f, j) => ({ coef: f, body: params[j] }))])),
          ...params,
        ])}`,
      );
    const direction = scale(F, -1);
    const correct = show(p, direction);
    return {
      stem: `Nghiệm tổng quát của hệ phương trình ${dm(systemText(augmented.map((r) => r.slice(0, n)), augmented.map((r) => r[n]), names))} là (với ${m(`${params.join(", ")} \\in \\mathbb{R}`)})`,
      correct,
      distractors: rng.shuffle([show(p, F), show(p.map((x) => -x), direction), show([p[1], p[0]], [direction[1], direction[0]]), show([0, 0], direction)]),
      solution: [
        `Đưa ma trận bổ sung về dạng bậc thang rút gọn: ${dm(`${augmentedMatrix(augmented)} \\longrightarrow ${augmentedMatrix([...reduced, reduced[0].map(() => Rational.ZERO)])}`)}`,
        `${m(`r(A) = r(\\bar{A}) = 2 < ${n}`)} nên hệ có vô số nghiệm phụ thuộc ${m(String(free))} tham số. Đặt ${m(params.map((t, i) => `${names[2 + i]} = ${t}`).join(",\\; "))}, chuyển vế (nhớ **đổi dấu**) để tìm ${m(names.slice(0, 2).join(", "))}.`,
        `Kết quả: ${correct}.`,
      ],
    };
  },
);

// =============================================================================
// Không gian vectơ
// =============================================================================

const coordinates = defineMcq(
  { templateId: "p1_coordinates", title: "Tọa độ của vectơ trong một cơ sở", chapter: "vector_space" },
  (rng, hard) => {
    const B = randomUnimodular(rng, 3, { maxEntry: 2, maxInverseEntry: 5 });
    const x = randomVector(rng, 3, -3, 4);
    if (x.some((v) => v.isZero()) || vectorEquals(x, multiplyVector(B, x))) return null;
    const u = multiplyVector(B, x);
    const vectors = transpose(B);
    const names = hard ? indexed("p", 3) : indexed("v", 3);
    const polynomial = (v: Vector) => formatTerms([{ coef: v[2], body: "x^2" }, { coef: v[1], body: "x" }, { coef: v[0] }]);
    const wrong = [
      multiplyVector(B, u),
      multiplyVector(transpose(inverse(B)), u),
      x.map((v, i) => (i === 1 ? v.neg() : v)),
      [x[2], x[1], x[0]],
      x.map((v) => v.neg()),
    ];
    const target = hard ? "q(x)" : "u";
    return {
      stem: hard
        ? `Trong không gian ${m("P_2[x]")} các đa thức bậc không quá 2, cho cơ sở ${m("\\mathcal{B} = \\{p_1, p_2, p_3\\}")} với ${vectors.map((v, i) => m(`p_${i + 1} = ${polynomial(v)}`)).join(", ")}. Tọa độ của ${m(`q = ${polynomial(u)}`)} trong cơ sở ${m("\\mathcal{B}")} (theo đúng thứ tự ${m("p_1, p_2, p_3")}) là`
        : `Trong ${m("\\mathbb{R}^3")} cho cơ sở ${m("\\mathcal{B} = \\{v_1, v_2, v_3\\}")} với ${listVectors("v", vectors)}. Tọa độ của vectơ ${m(`u = ${tuple(u)}`)} trong cơ sở ${m("\\mathcal{B}")} là`,
      correct: m(tuple(x)),
      distractors: rng.shuffle(wrong).map((v) => m(tuple(v))),
      solution: [
        `Tìm ${m("a, b, c")} sao cho ${m(`${hard ? "q" : "u"} = a${names[0]} + b${names[1]} + c${names[2]}`)}.`,
        hard ? `Đồng nhất hệ số của ${m("1, x, x^2")} ở hai vế ta được hệ:` : "So sánh từng thành phần ta được hệ:",
        `${dm(systemText(B, u, ["a", "b", "c"]))}`,
        echelonAugmentedStep(B.map((r, i) => [...r, u[i]])),
        `Suy ra ${m(`a = ${num(x[0])},\\; b = ${num(x[1])},\\; c = ${num(x[2])}`)}. Vậy tọa độ của ${m(target)} trong ${m("\\mathcal{B}")} là ${m(tuple(x))}.`,
      ],
    };
  },
);

const transitionMatrix = defineMcq(
  { templateId: "p1_transition_matrix", title: "Ma trận chuyển cơ sở", chapter: "vector_space" },
  (rng, hard) => {
    const n = hard ? 3 : 2;
    const B = randomUnimodular(rng, n, { maxEntry: 3, maxInverseEntry: 5 });
    const T = randomUnimodular(rng, n, { maxEntry: 3, maxInverseEntry: 5 });
    const C = multiply(B, T);
    if (maxAbs(C) > 9) return null;
    const inv = inverse(B);
    const wrong = [inverse(T), transpose(T), multiply(C, inv), multiply(B, C)];
    if (wrong.some((W) => equals(W, T))) return null;
    return {
      stem: `Trong ${m(`\\mathbb{R}^${n}`)} cho hai cơ sở ${m(`\\mathcal{B} = \\{${indexed("v", n).join(", ")}\\}`)} và ${m(`\\mathcal{B}' = \\{${indexed("w", n).join(", ")}\\}`)} với ${listVectors("v", transpose(B))} và ${listVectors("w", transpose(C))}. Ma trận chuyển cơ sở từ ${m("\\mathcal{B}")} sang ${m("\\mathcal{B}'")} (cột thứ ${m("j")} là tọa độ của ${m("w_j")} trong ${m("\\mathcal{B}")}) là`,
      correct: m(pmatrix(T)),
      distractors: [m(pmatrix(wrong[0])), ...rng.shuffle(wrong.slice(1)).map((W) => m(pmatrix(W)))],
      solution: [
        `Gọi ${m("B, C")} là các ma trận có cột lần lượt là các vectơ của ${m("\\mathcal{B}")} và ${m("\\mathcal{B}'")}. Vì ${m("w_j = B \\cdot [w_j]_{\\mathcal{B}}")} nên ${m("C = BP")}, do đó ${m("P = B^{-1}C")}.`,
        `Ta có ${dm(`B = ${pmatrix(B)}, \\quad B^{-1} = ${pmatrix(inv)}, \\quad C = ${pmatrix(C)}.`)}`,
        `Vậy ${dm(`P = B^{-1}C = ${pmatrix(T)}.`)}`,
        `Kiểm tra: ${m(combination("w_1", transpose(T)[0], "v"))}. Ma trận ${m("P^{-1}")} là ma trận chuyển theo chiều ngược lại, từ ${m("\\mathcal{B}'")} sang ${m("\\mathcal{B}")}.`,
      ],
    };
  },
);

const paramRank = defineMcq(
  { templateId: "p1_param_rank", title: "Hạng / sự phụ thuộc tuyến tính của họ vectơ chứa tham số", chapter: "vector_space" },
  (rng, hard) => {
    const [r1, r2] = distinctInts(rng, 2, -4, 5);
    if (r1 + r2 === 0) return null;
    const list = (A: PolyMatrix) =>
      A.map((r, i) => m(`v_${i + 1} = (${r.map((p) => paramText(p, "m")).join(", ")})`)).join(", ");
    if (!hard) {
      const pm = paramMatrixFromDiagonal(rng, [constant(1), affine1(1, -r1), affine1(1, -r2)], 2);
      if (!pm) return null;
      const show = (values: number[]) => m(`m \\in ${setText(values)}`);
      return {
        stem: `Trong ${m("\\mathbb{R}^3")} cho họ vectơ ${list(pm.A)}. Tất cả các giá trị của ${m("m")} để họ vectơ này phụ thuộc tuyến tính là`,
        correct: show([r1, r2]),
        distractors: rng.shuffle([show([-r1, -r2]), m(`m \\notin ${setText([r1, r2])}`), show([r1]), show([r2])]),
        solution: [
          `Ba vectơ của ${m("\\mathbb{R}^3")} phụ thuộc tuyến tính khi và chỉ khi định thức của ma trận ${m("A")} có các hàng là tọa độ của chúng bằng 0.`,
          expandDeterminant(pm.A, "m"),
          `${m("\\det A = 0")} khi và chỉ khi ${show([r1, r2])}.`,
        ],
      };
    }
    // Hạng 1 tại r1, hạng 2 tại r2: "det = 0" là chưa đủ.
    const first = [constant(1), constant(rng.nonZero(-2, 2)), constant(rng.nonZero(-2, 2))];
    const second = [constant(0), affine1(1, -r1), fromRoots([r1], rng.nonZero(-2, 2))];
    const third = [constant(0), constant(0), fromRoots([r1, r2])];
    const mix = toPolyMatrix(matrix([[1, 0, 0], [rng.nonZero(-2, 2), 1, 0], [rng.nonZero(-2, 2), rng.nonZero(-1, 1), 1]]));
    const A = multiplyPolyMatrix(mix, [first, second, third]);
    if (maxPolyCoefficient(A) > 14 || countParametric(A) < 3) return null;
    const at = (r: number) => evalPolyMatrix(A, r);
    return {
      stem: `Trong ${m("\\mathbb{R}^3")} cho họ vectơ ${list(A)}. Hạng của họ vectơ bằng ${m("2")} khi và chỉ khi`,
      correct: m(`m = ${r2}`),
      distractors: [m(`m \\in ${setText([r1, r2])}`), m(`m = ${r1}`), ...rng.shuffle([m(`m \\notin ${setText([r1, r2])}`), m(`m \\ne ${r1}`)])],
      solution: [
        `Xếp các vectơ thành hàng của ma trận ${m("A")}. ${expandDeterminant(A, "m")}`,
        `• ${m(`m \\notin ${setText([r1, r2])}`)}: ${m("\\det A \\ne 0")}, hạng bằng 3.`,
        `• ${m(`m = ${r1}`)}: ${echelonStep(at(r1))} hạng chỉ bằng 1.`,
        `• ${m(`m = ${r2}`)}: ${echelonStep(at(r2))} hạng bằng 2.`,
        `Vậy hạng bằng 2 khi và chỉ khi ${m(`m = ${r2}`)}. Bẫy: ${m("\\det A = 0")} chỉ cho biết hạng nhỏ hơn 3.`,
      ],
    };
  },
);

// =============================================================================
// Ánh xạ tuyến tính – Trị riêng – Chéo hóa
// =============================================================================

const eigenPolynomial = defineMcq(
  { templateId: "p1_eigen_polynomial", title: "Trị riêng của đa thức ma trận", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const eigen = distinctInts(rng, 3, -3, 4, [0]);
    const p = rng.nonZero(-3, 3);
    const q = rng.int(-3, 4);
    const g = poly([1, p, q]);
    const values = eigen.map((t) => evalPoly(g, t));
    if (values.some((v) => v.isZero())) return null;
    const d = productOf(eigen);
    const gText = formatTerms([{ coef: 1, body: "A^2" }, { coef: p, body: "A" }, { coef: q, body: "I" }]);
    const charPoly = fromRoots(eigen, -1);
    const given = hard
      ? `có đa thức đặc trưng ${m(`\\det(A - \\lambda I) = ${paramText(charPoly, "\\lambda")}`)}`
      : `có các giá trị riêng là ${m(rng.shuffle(eigen).join(";\\; "))}`;
    const start = hard ? `Phân tích ${m(`${paramText(charPoly, "\\lambda")} = ${factored(eigen, "\\lambda", -1)}`)}, nên các giá trị riêng của ${m("A")} là ${m(setText(eigen))}.` : "";
    if (hard && rng.bool()) {
      const k = rng.nonZero(-4, 4);
      const each = eigen.map((t) => rat(t * t).add(rat(k, t)));
      const value = sum(each);
      const trace = sum(eigen);
      const expr = formatTerms([{ coef: 1, body: "A^2" }, { coef: k, body: "A^{-1}" }]);
      return {
        stem: `Cho ma trận ${m("A")} vuông cấp 3 ${given}. Vết của ma trận ${m(expr)} bằng`,
        correct: m(num(value)),
        distractors: rng
          .shuffle([
            trace.mul(trace).add(trace.isZero() ? k : rat(k).div(trace)),
            productOf(each),
            sum(eigen.map((t) => t * t)).add(rat(k).div(d)),
            sum(eigen.map((t) => t * t + k * t)),
            value.neg(),
          ])
          .map((v) => m(num(v))),
        solution: [
          start,
          `${m("\\det A \\ne 0")} nên ${m("A^{-1}")} tồn tại. Nếu ${m("\\lambda")} là giá trị riêng của ${m("A")} thì ${m(`\\lambda^2 ${k < 0 ? "-" : "+"} \\dfrac{${Math.abs(k)}}{\\lambda}`)} là giá trị riêng của ${m(expr)}.`,
          `Các giá trị riêng tương ứng: ${m(eigen.map((t, i) => `\\lambda = ${t} \\Rightarrow ${num(each[i])}`).join(";\\; "))}.`,
          `Vết bằng tổng các giá trị riêng: ${m(`${sumText(each)} = ${num(value)}`)}.`,
        ],
      };
    }
    const value = productOf(values);
    return {
      stem: `Cho ma trận ${m("A")} vuông cấp 3 ${given}. Giá trị của ${m(`\\det\\left(${gText}\\right)`)} bằng`,
      correct: m(num(value)),
      distractors: rng.shuffle([sum(values), value.neg(), evalPoly(g, d), d.mul(d).add(d.mul(p)).add(rat(q).pow(3)), evalPoly(g, sum(eigen))]).map((v) => m(num(v))),
      solution: [
        start,
        `Nếu ${m("\\lambda")} là giá trị riêng của ${m("A")} thì ${m(`g(\\lambda) = ${paramText(g, "\\lambda")}`)} là giá trị riêng của ${m(gText)}.`,
        `Ta có ${m(eigen.map((t, i) => `g(${t}) = ${num(values[i])}`).join(",\\; "))}.`,
        `Định thức bằng tích các giá trị riêng: ${m(`${productText(values)} = ${num(value)}`)}.`,
        "Lưu ý: định thức của một tổng không bằng tổng các định thức.",
      ],
    };
  },
);

const linearMapImage = defineMcq(
  { templateId: "p1_linear_map_image", title: "Ảnh của vectơ qua ánh xạ tuyến tính", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const n = hard ? 3 : 2;
    const target = hard ? 2 : 3;
    const V = randomUnimodular(rng, n, { maxEntry: 3, maxInverseEntry: 4 });
    const W = randomMatrix(rng, n, target, -3, 4);
    const c = Array.from({ length: n }, () => rng.nonZero(-3, 3));
    if (W.some(isZeroVector)) return null;
    const vectors = transpose(V);
    const u = multiplyVector(V, c);
    const image = linearCombination(c, W);
    const wrong = [
      ...c.map((x, i) => linearCombination(c.map((y, j) => (i === j ? -x : y)), W)),
      linearCombination([...c].reverse(), W),
      linearCombination(c.map(() => 1), W),
    ];
    return {
      stem: `Cho ánh xạ tuyến tính ${m(`f: \\mathbb{R}^${n} \\to \\mathbb{R}^${target}`)} thỏa mãn ${vectors.map((v, i) => m(`f${tuple(v)} = ${tuple(W[i])}`)).join(", ")}. Khi đó ${m(`f${tuple(u)}`)} bằng`,
      correct: m(tuple(image)),
      distractors: rng.shuffle(wrong).map((v) => m(tuple(v))),
      solution: [
        `Đặt ${listVectors("v", vectors)}. Biểu diễn ${m(`u = ${tuple(u)}`)} theo ${m(indexed("v", n).join(", "))}: giải hệ ${echelonAugmentedStep(V.map((r, i) => [...r, u[i]]))}`,
        `Được ${m(combination("u", c, "v"))}.`,
        `Do ${m("f")} tuyến tính: ${dm(`f(u) = ${linear(c, indexed("v", n).map((v) => `f(${v})`))} = ${tuple(image)}.`)}`,
      ],
    };
  },
);

const eigenvector = defineMcq(
  { templateId: "p1_eigenvector", title: "Vectơ riêng và ma trận làm chéo hóa", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const eigen = distinctInts(rng, 3, -3, 4);
    const { A, P } = randomSimilar(rng, diagonal(eigen));
    const vectors = transpose(P);
    const charText = `\\det(A - \\lambda I) = ${factored(eigen, "\\lambda", -1)}`;
    const findVectors = eigen.map((t, i) => `${m(`\\lambda = ${t}`)}: giải ${m(`(${formatTerms([{ coef: 1, body: "A" }, { coef: -t, body: "I" }])})v = 0`)} được ${m(`v = ${tuple(vectors[i])}`)} (sai khác hằng số khác 0).`);
    if (!hard) {
      const i = rng.int(0, 2);
      const others = [0, 1, 2].filter((j) => j !== i);
      const mixed = vectorAdd(vectors[i], vectors[others[0]]);
      return {
        stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Vectơ nào sau đây là vectơ riêng của ${m("A")} ứng với giá trị riêng ${m(`\\lambda = ${eigen[i]}`)}?`,
        correct: m(tuple(vectors[i])),
        distractors: [...others.map((j) => vectors[j]), mixed].map((v) => m(tuple(v))),
        solution: [
          `Vectơ riêng ứng với ${m(`\\lambda = ${eigen[i]}`)} là nghiệm khác 0 của ${m(`(${formatTerms([{ coef: 1, body: "A" }, { coef: -eigen[i], body: "I" }])})v = 0`)}: ${echelonStep(sub(A, scale(identity(3), eigen[i])))}`,
          `Kiểm tra: ${dm(`A${columnVector(vectors[i])} = ${columnVector(multiplyVector(A, vectors[i]))} = ${eigen[i] === 0 ? `0 \\cdot ${columnVector(vectors[i])}` : formatTerms([{ coef: eigen[i], body: columnVector(vectors[i]) }])}.`)}`,
          `Vậy vectơ cần chọn là ${m(tuple(vectors[i]))}. Các vectơ ${others.map((j) => m(tuple(vectors[j]))).join(", ")} ứng với giá trị riêng khác; tổng của hai vectơ riêng ứng với hai giá trị riêng khác nhau không phải là vectơ riêng.`,
        ],
      };
    }
    const reorder = (order: number[]) => transpose(order.map((j) => vectors[j]));
    const wrong = [reorder([1, 0, 2]), reorder([1, 2, 0]), reorder([2, 1, 0]), transpose(P), inverse(P)];
    const D = diagonal(eigen);
    const works = (Q: Matrix) => equals(multiply(A, Q), multiply(Q, D));
    if (wrong.some(works)) return null;
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Ma trận ${m("P")} nào sau đây thỏa mãn ${m(`P^{-1}AP = ${pmatrix(D)}`)}?`,
      correct: m(pmatrix(P)),
      distractors: rng.shuffle(wrong).map((Q) => m(pmatrix(Q))),
      solution: [
        `Đa thức đặc trưng: ${m(charText)}.`,
        ...findVectors,
        `Cột thứ ${m("j")} của ${m("P")} phải là vectơ riêng ứng với phần tử thứ ${m("j")} trên đường chéo, **đúng thứ tự** ${m(eigen.join(";\\; "))}: ${dm(`P = ${pmatrix(P)}.`)}`,
        `Kiểm tra: ${m(`AP = PD = ${pmatrix(multiply(A, P))}`)}.`,
      ],
    };
  },
);

const diagonalizableParam = defineMcq(
  { templateId: "p1_diagonalizable_param", title: "Tham số để ma trận chéo hóa được", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const [a, b] = distinctInts(rng, 2, -3, 4);
    const p = rng.nonZero(-3, 3);
    const s = rng.nonZero(-3, 3);
    // T = [[a, p, m], [0, b, s], [0, 0, a]] chéo hóa được ⇔ r(T - aI) = 1 ⇔ ps = m(b - a).
    if ((p * s) % (b - a) !== 0) return null;
    const m0 = (p * s) / (b - a);
    const T: PolyMatrix = toPolyMatrix(matrix([[a, p, 0], [0, b, s], [0, 0, a]]));
    T[0][2] = affine1(1, 0);
    let A = T;
    if (hard) {
      const S = randomUpper(rng, [1, 1, 1], 1);
      const lower = transpose(S);
      A = multiplyPolyMatrix(multiplyPolyMatrix(toPolyMatrix(lower), T), toPolyMatrix(inverse(lower)));
      if (maxPolyCoefficient(A) > 9 || countParametric(A) < 2) return null;
    }
    const shifted = A.map((r, i) => r.map((x, j) => (i === j ? poly([...x.slice(0, -1), x[x.length - 1].sub(a)]) : x)));
    const wrong = [m(`m = ${-m0}`), m("m = 0"), m(`m \\ne ${m0}`), m(`m = ${p * s}`), m(`m = ${m0 + 1}`)];
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrixParam(A, "m")}.`)} ${m("A")} chéo hóa được trên ${m("\\mathbb{R}")} khi và chỉ khi`,
      correct: m(`m = ${m0}`),
      distractors: [wrong[2], ...wrong.filter((_, i) => i !== 2)],
      solution: [
        `Đa thức đặc trưng (không phụ thuộc ${m("m")}): ${m(`\\det(A - \\lambda I) = ${factored([a, a, b], "\\lambda", -1)}`)}. Giá trị riêng ${m(`\\lambda = ${b}`)} là nghiệm đơn, ${m(`\\lambda = ${a}`)} là nghiệm kép.`,
        `${m("A")} chéo hóa được khi và chỉ khi không gian riêng ứng với ${m(`\\lambda = ${a}`)} có số chiều 2, tức ${m(`r(${formatTerms([{ coef: 1, body: "A" }, { coef: -a, body: "I" }])}) = 1`)}, với ${dm(`${formatTerms([{ coef: 1, body: "A" }, { coef: -a, body: "I" }])} = ${pmatrixParam(shifted, "m")}.`)}`,
        hard ? `Bằng các phép biến đổi sơ cấp trên hàng và cột, ma trận này có cùng hạng với ${m(pmatrixParam([[constant(0), constant(p), affine1(1, 0)], [constant(0), constant(b - a), constant(s)], [constant(0), constant(0), constant(0)]], "m"))}.` : "",
        `Hạng bằng 1 khi và chỉ khi hai hàng ${m(`(0, ${p}, m)`)} và ${m(`(0, ${b - a}, ${s})`)} tỉ lệ: ${m(`${p} \\cdot ${signed(s)} = ${signed(b - a)} \\cdot m \\Leftrightarrow m = ${m0}`)}.`,
        `Vậy ${m("A")} chéo hóa được khi và chỉ khi ${m(`m = ${m0}`)}.`,
      ],
    };
  },
);

export const PART1_TEMPLATES: readonly QuestionTemplate<McqItem>[] = [
  detScaling,
  inverseMatrix,
  singularParam,
  matrixPower,
  polynomialInverse,
  systemParam,
  systemCombo,
  homogeneousDimension,
  generalSolution,
  coordinates,
  transitionMatrix,
  paramRank,
  eigenPolynomial,
  linearMapImage,
  eigenvector,
  diagonalizableParam,
];
