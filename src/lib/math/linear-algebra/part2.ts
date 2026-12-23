/**
 * Phần II — 8 template Đúng/Sai (phạm vi mặc định, không có Euclid).
 *
 * Mỗi template dựng một đề gốc và một KHO mệnh đề; khung bốc 4 ý, chọn ngẫu nhiên mẫu
 * Đúng/Sai rồi yêu cầu từng mệnh đề tự tính giá trị chân lý từ dữ kiện.
 */
import { formatTerms } from "../latexFormat";
import {
  affine1,
  constant,
  det,
  diagonal,
  distinctInts,
  equals,
  evalPoly,
  evalPolyMatrix,
  factored,
  identity,
  inverse,
  isZeroVector,
  linear,
  linearCombination,
  matrix,
  maxAbs,
  maxPolyCoefficient,
  fromRoots,
  multiply,
  multiplyPolyMatrix,
  multiplyVector,
  nullspace,
  num,
  paramSystemText,
  paramText,
  pmatrix,
  pmatrixParam,
  powerBase,
  randomMatrixOfRank,
  randomSimilar,
  randomUnimodular,
  randomVector,
  rank,
  scale,
  setText,
  signed,
  solveLinearSystem,
  sub,
  toPolyMatrix,
  transpose,
  tuple,
  tupleText,
  vectorAdd,
  vectorEquals,
  vectorScale,
  type Matrix,
  type PolyMatrix,
  type Vector,
} from "./matrix-utils";
import {
  XYZ,
  combination,
  echelonAugmentedStep,
  echelonStep,
  expandDeterminant,
  explainSystemAt,
  indexed,
  classifySystem,
  listVectors,
  paramMatrixFromDiagonal,
  randomParamSystem,
  sum,
  sumText,
} from "./builders";
import { commonDenominator } from "../matrix";
import { rat } from "./rational";
import { claimFact, claimNumber, claimText, defineTrueFalse, dm, m, type Rng, type StatementMaker } from "./template-kit";
import type { QuestionTemplate, TrueFalseItem } from "./types";

const minus = (name: string, k: number): string => formatTerms([{ coef: 1, body: name }, { coef: -k, body: "I" }]);

// =============================================================================
// Ma trận & Định thức
// =============================================================================

const detProperties = defineTrueFalse(
  { templateId: "p2_det_properties", title: "Tính chất định thức và ma trận nghịch đảo", chapter: "matrix_determinant" },
  (rng, hard) => {
    const n = hard ? rng.pick([3, 4]) : 3;
    const a = rng.sign() * rng.int(2, hard ? 4 : 5);
    const b = rng.sign() * rng.int(2, 5);
    if (Math.abs(a) === Math.abs(b)) return null;
    const k = rng.pick([-2, 2, 3, -3]);
    const kn = rat(k).pow(n);
    const adj = rat(a).pow(n - 1);
    const pool: StatementMaker[] = [
      claimNumber(kn.mul(a), rng.shuffle([rat(k * a), kn.mul(-a)]), (v) => `${m(`\\det(${k}A) = ${v}`)}.`, `${m(`\\det(${k}A) = ${powerBase(k)}^${n}\\det A = ${num(kn)} \\cdot ${signed(a)} = ${num(kn.mul(a))}`)}.`),
      claimNumber(rat(b, a), rng.shuffle([rat(a * b), rat(a, b), rat(-b, a)]), (v) => `${m(`\\det(A^{-1}B^T) = ${v}`)}.`, `${m(`\\det(A^{-1}B^T) = \\dfrac{\\det B}{\\det A} = ${num(rat(b, a))}`)} vì ${m("\\det(B^T) = \\det B")}.`),
      claimNumber(adj, rng.shuffle([rat(a).pow(n), rat(a), adj.neg()]), (v) => `Ma trận phụ hợp ${m("A^*")} của ${m("A")} có ${m(`\\det(A^*) = ${v}`)}.`, `Từ ${m("AA^* = (\\det A)I")} suy ra ${m(`\\det(A^*) = (\\det A)^{n-1} = ${powerBase(a)}^${n - 1} = ${num(adj)}`)}.`),
      claimText("B^{-1}A^{-1}", ["A^{-1}B^{-1}"], (v) => `Với mọi ma trận ${m("A, B")} thỏa mãn giả thiết, ta có ${m(`(AB)^{-1} = ${v}`)}.`, `${m("(AB)(B^{-1}A^{-1}) = A(BB^{-1})A^{-1} = I")} nên ${m("(AB)^{-1} = B^{-1}A^{-1}")}; nói chung ${m("A^{-1}B^{-1} \\ne B^{-1}A^{-1}")}.`),
      claimNumber(n, [n - 1], (v) => `Hạng của ma trận ${m("AB")} bằng ${m(v)}.`, `${m(`\\det(AB) = ${a} \\cdot ${signed(b)} = ${a * b} \\ne 0`)} nên ${m("AB")} khả nghịch và ${m(`r(AB) = ${n}`)}.`),
      claimFact(false, `Với mọi ma trận ${m("A, B")} thỏa mãn giả thiết, ta có ${m(`\\det(A + B) = ${a + b}`)}.`, `Giả thiết đã cho chưa đủ để xác định giá trị của ${m("\\det(A + B)")}.`, `Định thức không có tính chất cộng: ${m("\\det(A+B)")} thay đổi theo từng cặp ${m("A, B")}, không suy ra được từ ${m("\\det A, \\det B")}.`),
    ];
    if (hard) {
      const value = kn.mul(rat(a).pow(2)).mul(rat(a).pow(n - 1)).div(b);
      pool.push(
        claimNumber(value, rng.shuffle([rat(k).mul(rat(a).pow(n + 1)).div(b), kn.mul(rat(a).pow(n + 2)).div(b), value.neg()]), (v) => `${m(`\\det(${k}A^2A^*B^{-1}) = ${v}`)}, trong đó ${m("A^*")} là ma trận phụ hợp của ${m("A")}.`, `${m(`\\det(${k}A^2A^*B^{-1}) = ${powerBase(k)}^${n} \\cdot (\\det A)^2 \\cdot (\\det A)^${n - 1} \\cdot \\dfrac{1}{\\det B} = ${num(value)}`)}.`),
        claimText(formatTerms([{ coef: rat(1, a), body: "A" }]), [`${a}A`], (v) => `Ma trận phụ hợp ${m("A^*")} của ${m("A")} khả nghịch và ${m(`(A^*)^{-1} = ${v}`)}.`, `Từ ${m(`AA^* = (\\det A)I = ${formatTerms([{ coef: a, body: "I" }])}`)} suy ra ${m(`\\left(${formatTerms([{ coef: rat(1, a), body: "A" }])}\\right)A^* = I`)}.`),
      );
    }
    return {
      stem: `Cho ${m("A, B")} là hai ma trận vuông cấp ${m(String(n))} thỏa mãn ${m(`\\det A = ${a}`)} và ${m(`\\det B = ${b}`)}. Xét tính đúng sai của các mệnh đề sau:`,
      intro: [`Cấp của ma trận là ${m(`n = ${n}`)}; cả ${m("A")} và ${m("B")} đều khả nghịch vì có định thức khác 0.`],
      pool,
    };
  },
);

const paramMatrix = defineTrueFalse(
  { templateId: "p2_param_matrix", title: "Ma trận vuông chứa tham số m", chapter: "matrix_determinant" },
  (rng, hard) => {
    const roots = distinctInts(rng, hard ? 3 : 2, -4, 4);
    if (roots.length === 2 && roots[0] + roots[1] === 0) return null;
    if (roots.reduce((s, r) => s + r, 0) === 0) return null;
    const diagonalEntries = roots.map((r) => affine1(1, -r));
    if (!hard) diagonalEntries.push(constant(rng.sign()));
    const pm = paramMatrixFromDiagonal(rng, rng.shuffle(diagonalEntries));
    if (!pm) return null;
    const [t0, t1] = distinctInts(rng, 2, -3, 4, roots);
    const d0 = evalPoly(pm.det, t0);
    const d1 = evalPoly(pm.det, t1);
    if (d0.abs().compare(60) > 0 || d1.abs().compare(60) > 0) return null;
    const root = rng.pick(roots);
    const rootRank = rank(evalPolyMatrix(pm.A, root));
    const singular = rng.bool() ? root : t0;
    const lo = -rng.int(4, 6);
    const hi = rng.int(4, 6);
    const count = hi - lo + 1 - roots.length;
    const all = setText(roots);
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrixParam(pm.A, "m")}`)} với ${m("m")} là tham số thực. Xét tính đúng sai của các mệnh đề sau:`,
      intro: [expandDeterminant(pm.A, "m")],
      pool: [
        claimNumber(d0, rng.shuffle([d0.neg(), d0.add(2)]), (v) => `Với ${m(`m = ${t0}`)} thì ${m(`\\det A = ${v}`)}.`, `Thay ${m(`m = ${t0}`)} vào biểu thức định thức: ${m(`\\det A = ${num(d0)}`)}.`),
        claimText(all, rng.shuffle([setText(roots.map((r) => -r)), setText(roots.slice(1))]), (v) => `Ma trận ${m("A")} khả nghịch khi và chỉ khi ${m(`m \\notin ${v}`)}.`, `${m("A")} khả nghịch ${m("\\Leftrightarrow \\det A \\ne 0 \\Leftrightarrow")} ${m(`m \\notin ${all}`)}.`),
        claimNumber(rootRank, rootRank === 2 ? rng.shuffle([1, 3]) : [2], (v) => `Với ${m(`m = ${root}`)} thì hạng của ma trận ${m("A")} bằng ${m(v)}.`, `Với ${m(`m = ${root}`)}: ${echelonStep(evalPolyMatrix(pm.A, root))} nên ${m(`r(A) = ${rootRank}`)}.`),
        claimNumber(count, [count + 1, count - 1], (v) => `Có đúng ${m(v)} giá trị nguyên của ${m("m")} thuộc đoạn ${m(`[${lo}; ${hi}]`)} để ma trận ${m("A")} khả nghịch.`, `Đoạn ${m(`[${lo}; ${hi}]`)} có ${hi - lo + 1} số nguyên, phải loại ${roots.length} giá trị thuộc ${m(all)}, còn lại ${m(String(count))} giá trị.`),
        claimNumber(sum(roots), [sum(roots).neg(), sum(roots).add(1)], (v) => `Tổng tất cả các giá trị của ${m("m")} để ma trận ${m("A")} suy biến bằng ${m(v)}.`, `${m(`\\det A = 0 \\Leftrightarrow m \\in ${all}`)}, tổng là ${m(`${sumText(roots)} = ${num(sum(roots))}`)}.`),
        claimNumber(rat(8).div(d1), rng.shuffle([rat(2).div(d1), d1.mul(8), rat(-8).div(d1)]), (v) => `Với ${m(`m = ${t1}`)} thì ${m(`\\det(2A^{-1}) = ${v}`)}.`, `Với ${m(`m = ${t1}`)}: ${m(`\\det A = ${num(d1)}`)} nên ${m(`\\det(2A^{-1}) = \\dfrac{2^3}{\\det A} = ${num(rat(8).div(d1))}`)}.`),
        claimFact(singular === root, `Với ${m(`m = ${singular}`)}, hệ thuần nhất ${m("AX = 0")} có nghiệm không tầm thường.`, `Với ${m(`m = ${singular}`)}, hệ thuần nhất ${m("AX = 0")} chỉ có nghiệm tầm thường.`, `Với ${m(`m = ${singular}`)} thì ${m(`\\det A = ${num(evalPoly(pm.det, singular))}`)}; hệ ${m("AX = 0")} có nghiệm không tầm thường khi và chỉ khi ${m("\\det A = 0")}.`),
      ],
    };
  },
);

// =============================================================================
// Hệ phương trình tuyến tính
// =============================================================================

const systemLambda = defineTrueFalse(
  { templateId: "p2_system_lambda", title: "Biện luận hệ phương trình chứa tham số λ", chapter: "linear_system" },
  (rng, hard) => {
    const L = "\\lambda";
    const sys = randomParamSystem(rng, hard);
    if (!sys || sys.infinite + sys.none === 0) return null;
    const { rows, infinite, none } = sys;
    const both = setText([infinite, none]);
    // Một giá trị thường của λ cho nghiệm duy nhất đủ đẹp để kiểm tra.
    const solved = distinctInts(rng, 7, -4, 5, [infinite, none])
      .map((t) => {
        const augmented = evalPolyMatrix(rows, t);
        const s = solveLinearSystem(augmented.map((r) => r.slice(0, 3)), augmented.map((r) => r[3]));
        return s.kind === "unique" ? { t, x: s.solution, augmented } : null;
      })
      .find((s) => s !== null && commonDenominator(s.x) <= 3 && maxAbs(s.x) <= 15 && !s.x[0].isZero());
    if (!solved) return null;
    const wrongSolution = [solved.x[0].neg(), solved.x[1], solved.x[2]];
    const special = rng.pick([infinite, none]);
    const { rankA, rankAugmented } = classifySystem(evalPolyMatrix(rows, special));
    const ranks = (p: number, q: number) => `r(A) = ${p},\\; r(\\bar{A}) = ${q}`;
    return {
      stem: `Cho hệ phương trình (ẩn ${m("x, y, z")}, tham số thực ${m(L)}) ${dm(paramSystemText(rows, XYZ, L))} Gọi ${m("A")} là ma trận hệ số và ${m("\\bar{A}")} là ma trận bổ sung của hệ. Xét tính đúng sai của các mệnh đề sau:`,
      intro: [expandDeterminant(sys.coefficients, L), explainSystemAt(rows, infinite, L), explainSystemAt(rows, none, L)],
      pool: [
        claimText(both, rng.shuffle([setText([-infinite, -none]), setText([infinite]), setText([none])]), (v) => `Hệ có nghiệm duy nhất khi và chỉ khi ${m(`${L} \\notin ${v}`)}.`, `Hệ có nghiệm duy nhất ${m(`\\Leftrightarrow \\det A \\ne 0 \\Leftrightarrow ${L} \\notin ${both}`)}.`),
        // Giá trị đặc biệt còn lại (giá trị `special` đã có ý riêng về hạng).
        special === none
          ? claimFact(true, `Với ${m(`${L} = ${infinite}`)}, hệ có vô số nghiệm.`, `Với ${m(`${L} = ${infinite}`)}, hệ vô nghiệm.`, `Với ${m(`${L} = ${infinite}`)}: ${m("r(A) = r(\\bar{A}) < 3")} nên hệ có vô số nghiệm.`)
          : claimFact(true, `Với ${m(`${L} = ${none}`)}, hệ vô nghiệm.`, `Với ${m(`${L} = ${none}`)}, hệ có vô số nghiệm.`, `Với ${m(`${L} = ${none}`)}: ${m("r(A) < r(\\bar{A})")} nên hệ vô nghiệm.`),
        claimText(tuple(solved.x), [tuple(wrongSolution)], (v) => `Với ${m(`${L} = ${solved.t}`)}, hệ có nghiệm duy nhất ${m(`(x, y, z) = ${v}`)}.`, `Với ${m(`${L} = ${solved.t}`)}: ${echelonAugmentedStep(solved.augmented)} Giải ngược được ${m(`(x, y, z) = ${tuple(solved.x)}`)}.`),
        claimText(ranks(rankA, rankAugmented), [special === infinite ? ranks(rankA, rankA + 1) : ranks(rankA, rankA)], (v) => `Với ${m(`${L} = ${special}`)} thì ${m(v)}.`, `Từ dạng bậc thang ở trên, với ${m(`${L} = ${special}`)} ta có ${m(ranks(rankA, rankAugmented))}.`),
        claimNumber(2, [1, 3], (v) => `Có đúng ${m(v)} giá trị của ${m(L)} để hệ **không** có nghiệm duy nhất.`, `Hệ không có nghiệm duy nhất khi và chỉ khi ${m(`\\det A = 0 \\Leftrightarrow ${L} \\in ${both}`)}: có 2 giá trị.`),
      ],
    };
  },
);

const independenceClaim = (dim: number, rng: Rng): StatementMaker => {
  const k = rng.pick([dim, dim + 1]);
  return claimFact(
    k > dim,
    `Mọi họ gồm ${m(String(k))} nghiệm của hệ đều phụ thuộc tuyến tính.`,
    `Tồn tại ${m(String(k))} nghiệm của hệ độc lập tuyến tính.`,
    `Không gian nghiệm có số chiều ${m(String(dim))}, nên số nghiệm độc lập tuyến tính nhiều nhất là ${m(String(dim))}.`,
  );
};

const homogeneousSystem = defineTrueFalse(
  { templateId: "p2_homogeneous_system", title: "Hệ thuần nhất và không gian nghiệm", chapter: "linear_system" },
  (rng, hard) => {
    /** Nghiệm nguyên và một vectơ gần đúng nhưng không phải nghiệm. */
    const solutionPair = (A: Matrix): [Vector, Vector] | null => {
      const basis = nullspace(A).map((v) => vectorScale(v, commonDenominator(v)));
      const v = linearCombination(basis.map(() => rng.nonZero(-2, 2)), basis);
      const i = rng.int(0, v.length - 1);
      const w = v.map((x, j) => (j === i ? x.add(1) : x));
      return maxAbs(v) > 9 || isZeroVector(multiplyVector(A, w)) ? null : [v, w];
    };
    if (!hard) {
      const [rows, cols, r] = rng.pick([[3, 4, 2], [3, 4, 3], [4, 4, 2], [4, 4, 3], [3, 5, 3], [3, 5, 2]]);
      const A = randomMatrixOfRank(rng, rows, cols, r);
      const dim = cols - r;
      const pair = solutionPair(A);
      if (!pair) return null;
      const [v, w] = pair;
      return {
        stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}`)} và hệ phương trình tuyến tính thuần nhất ${m("AX = 0")}. Xét tính đúng sai của các mệnh đề sau:`,
        intro: [`Đưa ${m("A")} về dạng bậc thang: ${echelonStep(A)} Suy ra ${m(`r(A) = ${r}`)} và không gian nghiệm có số chiều ${m(`${cols} - ${r} = ${dim}`)}.`],
        pool: [
          claimNumber(r, rng.shuffle([r - 1, r + 1]), (s) => `Hạng của ma trận ${m("A")} bằng ${m(s)}.`, `Dạng bậc thang có ${r} hàng khác 0 nên ${m(`r(A) = ${r}`)}.`),
          claimNumber(dim, [r === dim ? dim + 1 : r, dim + 1], (s) => `Không gian nghiệm của hệ có số chiều bằng ${m(s)}.`, `Số chiều của không gian nghiệm là số ẩn trừ hạng: ${m(`${cols} - ${r} = ${dim}`)}.`),
          claimText(tuple(v), [tuple(w)], (s) => `Vectơ ${m(`v = ${s}`)} là một nghiệm của hệ.`, `Thay trực tiếp: ${m(`v = ${tuple(v)}`)} cho ${m("Av = 0")}, còn ${m(`v = ${tuple(w)}`)} cho ${m(`Av = ${tuple(multiplyVector(A, w))} \\ne 0`)}.`),
          claimFact(r === rows, `Hệ ${m("AX = b")} có nghiệm với mọi ${m(`b \\in \\mathbb{R}^${rows}`)}.`, `Tồn tại ${m(`b \\in \\mathbb{R}^${rows}`)} để hệ ${m("AX = b")} vô nghiệm.`, `Hệ ${m("AX = b")} có nghiệm với mọi ${m("b")} khi và chỉ khi ${m("r(A)")} bằng số hàng của ${m("A")}. Ở đây ${m(`r(A) = ${r}`)}, số hàng là ${rows}.`),
          independenceClaim(dim, rng),
          claimFact(dim > 0, "Hệ có vô số nghiệm.", "Hệ chỉ có nghiệm tầm thường.", `${m(`r(A) = ${r} < ${cols}`)} (số ẩn) nên hệ thuần nhất có vô số nghiệm.`),
        ],
      };
    }
    const [r1, r2, r3] = distinctInts(rng, 3, -3, 4);
    const c = (lo = -2, hi = 2) => constant(rng.int(lo, hi));
    const reduced: PolyMatrix = [
      [constant(1), c(), c(), c()],
      [constant(0), constant(rng.sign()), c(), c()],
      [constant(0), constant(0), affine1(1, -r1), rng.bool() ? affine1(rng.nonZero(-2, 2), 0) : fromRoots([r1, r2])],
    ];
    // Nếu phần tử cuối không triệt tiêu tại r1 thì hạng luôn bằng 3.
    const last = reduced[2][3];
    const drops = evalPoly(last, r1).isZero();
    const mix = toPolyMatrix(matrix([[1, 0, 0], [rng.nonZero(-2, 2), 1, 0], [rng.nonZero(-2, 2), rng.nonZero(-1, 1), 1]]));
    const A = multiplyPolyMatrix(mix, reduced);
    if (maxPolyCoefficient(A) > 12) return null;
    const at = rng.pick([r1, r2, r3]);
    const special = evalPolyMatrix(A, r1);
    const specialRank = rank(special);
    const atRank = rank(evalPolyMatrix(A, at));
    const pair = solutionPair(special);
    if (!pair) return null;
    const [v, w] = pair;
    const lastRow = `(${reduced[2].map((p) => paramText(p, "m")).join(",\\; ")})`;
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrixParam(A, "m")}`)} với tham số thực ${m("m")}, và hệ phương trình tuyến tính thuần nhất ${m("AX = 0")}. Xét tính đúng sai của các mệnh đề sau:`,
      intro: [
        `Khử dưới các trụ của cột 1 và cột 2, hai hàng đầu luôn có trụ khác 0 và hàng thứ ba trở thành ${m(lastRow)}.`,
        drops
          ? `Hàng này bằng 0 khi và chỉ khi ${m(`m = ${r1}`)}. Vậy ${m("r(A) = 2")} nếu ${m(`m = ${r1}`)} và ${m("r(A) = 3")} nếu ${m(`m \\ne ${r1}`)}.`
          : `Hai phần tử cuối không đồng thời bằng 0 với bất kỳ giá trị nào của ${m("m")}, nên ${m("r(A) = 3")} với mọi ${m("m")}.`,
      ],
      pool: [
        claimNumber(atRank, [atRank === 3 ? 2 : 3], (s) => `Với ${m(`m = ${at}`)} thì hạng của ma trận ${m("A")} bằng ${m(s)}.`, `Thay ${m(`m = ${at}`)}: ${echelonStep(evalPolyMatrix(A, at))} nên ${m(`r(A) = ${atRank}`)}.`),
        claimNumber(4 - specialRank, [specialRank === 3 ? 2 : 1], (s) => `Với ${m(`m = ${r1}`)}, không gian nghiệm của hệ có số chiều bằng ${m(s)}.`, `Với ${m(`m = ${r1}`)}: ${m(`r(A) = ${specialRank}`)}, hệ có 4 ẩn nên số chiều là ${m(`4 - ${specialRank} = ${4 - specialRank}`)}.`),
        claimText(tuple(v), [tuple(w)], (s) => `Với ${m(`m = ${r1}`)}, vectơ ${m(`v = ${s}`)} là một nghiệm của hệ.`, `Với ${m(`m = ${r1}`)}: ${m(`v = ${tuple(v)}`)} cho ${m("Av = 0")}, còn ${m(`v = ${tuple(w)}`)} cho ${m(`Av = ${tuple(multiplyVector(special, w))} \\ne 0`)}.`),
        claimFact(true, `Với mọi giá trị của ${m("m")}, hệ luôn có nghiệm không tầm thường.`, `Tồn tại giá trị của ${m("m")} để hệ chỉ có nghiệm tầm thường.`, `Hệ có 3 phương trình, 4 ẩn: ${m("r(A) \\le 3 < 4")} nên luôn có nghiệm không tầm thường.`),
        claimFact(drops, `Tồn tại giá trị của ${m("m")} để không gian nghiệm của hệ có số chiều bằng ${m("2")}.`, `Với mọi giá trị của ${m("m")}, không gian nghiệm của hệ có số chiều khác ${m("2")}.`, drops ? `Tại ${m(`m = ${r1}`)} thì ${m("r(A) = 2")}, số chiều bằng ${m("4 - 2 = 2")}.` : `${m("r(A) = 3")} với mọi ${m("m")} nên số chiều luôn bằng 1.`),
        claimFact(!drops, `Với mọi ${m("m")} và mọi ${m("b \\in \\mathbb{R}^3")}, hệ ${m("AX = b")} có nghiệm.`, `Tồn tại ${m("m")} và ${m("b \\in \\mathbb{R}^3")} để hệ ${m("AX = b")} vô nghiệm.`, `Hệ ${m("AX = b")} có nghiệm với mọi ${m("b")} khi và chỉ khi ${m("r(A) = 3")}; ${drops ? `điều này không xảy ra khi ${m(`m = ${r1}`)}` : `điều này đúng với mọi ${m("m")}`}.`),
      ],
    };
  },
);

// =============================================================================
// Không gian vectơ
// =============================================================================

const vectorFamily = defineTrueFalse(
  { templateId: "p2_vector_family", title: "Họ vectơ chứa tham số: độc lập tuyến tính, cơ sở, hạng", chapter: "vector_space" },
  (rng, hard) => {
    const roots = distinctInts(rng, hard ? 2 : 1, -4, 4, [0]);
    if (hard && roots[0] + roots[1] === 0) return null;
    const pm = paramMatrixFromDiagonal(rng, [constant(1), hard ? affine1(1, -roots[1]) : constant(rng.sign()), affine1(1, -roots[0])], hard ? 2 : 1);
    if (!pm) return null;
    const root = rng.pick(roots);
    const atRoot = evalPolyMatrix(pm.A, root);
    const rootRank = rank(atRoot);
    const t = distinctInts(rng, 1, -3, 4, roots)[0];
    const atT = evalPolyMatrix(pm.A, t);
    const check = rng.pick([root, t]);
    const coefs = Array.from({ length: 3 }, () => rng.nonZero(-3, 3));
    const u = linearCombination(coefs, atT);
    // u₀ thuộc hoặc không thuộc không gian con sinh bởi họ vectơ tại m = root.
    const inside = linearCombination([rng.nonZero(-2, 2), rng.nonZero(-2, 2), rng.nonZero(-1, 1)], atRoot);
    const u0 = rng.bool() ? inside : vectorAdd(inside, [0, 0, rng.nonZero(-2, 2)]);
    if (isZeroVector(u0) || maxAbs(u) > 25 || maxAbs(u0) > 20) return null;
    const u0Inside = rank([...atRoot, u0]) === rootRank;
    const wrongCoefs = coefs.map((c, i) => (i === 1 ? -c : c));
    const all = setText(roots);
    const family = pm.A.map((r, i) => m(`v_${i + 1} = ${tupleText(r.map((p) => paramText(p, "m")))}`)).join(", ");
    const w = randomVector(rng, 3, -3, 4);
    if (isZeroVector(w)) return null;
    return {
      stem: `Trong ${m("\\mathbb{R}^3")} cho họ vectơ ${family} với ${m("m")} là tham số thực. Xét tính đúng sai của các mệnh đề sau:`,
      intro: [`Gọi ${m("A")} là ma trận có các hàng là ${m("v_1, v_2, v_3")}. ${expandDeterminant(pm.A, "m")}`],
      pool: [
        claimText(all, rng.shuffle([setText(roots.map((r) => -r)), setText(roots.map((r) => r + 1))]), (s) => `Họ ${m("\\{v_1, v_2, v_3\\}")} là một cơ sở của ${m("\\mathbb{R}^3")} khi và chỉ khi ${m(`m \\notin ${s}`)}.`, `Ba vectơ tạo thành cơ sở của ${m("\\mathbb{R}^3")} khi và chỉ khi ${m("\\det A \\ne 0")}, tức ${m(`m \\notin ${all}`)}.`),
        claimFact(roots.includes(check), `Với ${m(`m = ${check}`)}, họ ${m("\\{v_1, v_2, v_3\\}")} phụ thuộc tuyến tính.`, `Với ${m(`m = ${check}`)}, họ ${m("\\{v_1, v_2, v_3\\}")} độc lập tuyến tính.`, `Với ${m(`m = ${check}`)}: ${m(`\\det A = ${num(evalPoly(pm.det, check))}`)}; họ phụ thuộc tuyến tính khi và chỉ khi định thức bằng 0.`),
        claimNumber(rootRank, rootRank === 2 ? [3, 1] : [2], (s) => `Với ${m(`m = ${root}`)}, hạng của họ vectơ ${m("\\{v_1, v_2, v_3\\}")} bằng ${m(s)}.`, `Với ${m(`m = ${root}`)}: ${echelonStep(atRoot)} nên hạng bằng ${m(String(rootRank))}.`),
        claimText(tuple(coefs), [tuple(wrongCoefs)], (s) => `Với ${m(`m = ${t}`)}, vectơ ${m(`u = ${tuple(u)}`)} có tọa độ ${m(s)} trong cơ sở ${m("\\{v_1, v_2, v_3\\}")}.`, `Với ${m(`m = ${t}`)}: ${listVectors("v", atT)}; giải hệ được ${m(combination("u", coefs, "v"))}.`),
        claimFact(u0Inside, `Với ${m(`m = ${root}`)}, vectơ ${m(`w = ${tuple(u0)}`)} biểu diễn tuyến tính được qua ${m("v_1, v_2, v_3")}.`, `Với ${m(`m = ${root}`)}, vectơ ${m(`w = ${tuple(u0)}`)} không biểu diễn tuyến tính được qua ${m("v_1, v_2, v_3")}.`, `Với ${m(`m = ${root}`)}, thêm ${m("w")} vào họ: ${echelonStep([...atRoot, u0])} hạng ${u0Inside ? `vẫn bằng ${rootRank} nên ${m("w")} biểu diễn được` : `tăng từ ${rootRank} lên ${rootRank + 1} nên ${m("w")} không biểu diễn được`}.`),
        claimFact(true, `Với mọi ${m("m")}, họ ${m(`\\{v_1, v_2, v_3, w_0\\}`)} với ${m(`w_0 = ${tuple(w)}`)} phụ thuộc tuyến tính.`, `Tồn tại ${m("m")} để họ ${m(`\\{v_1, v_2, v_3, w_0\\}`)} với ${m(`w_0 = ${tuple(w)}`)} độc lập tuyến tính.`, `Mọi họ có 4 vectơ trong ${m("\\mathbb{R}^3")} đều phụ thuộc tuyến tính vì số vectơ lớn hơn số chiều.`),
      ],
    };
  },
);

const basisChange = defineTrueFalse(
  { templateId: "p2_basis_change", title: "Chuyển cơ sở và công thức đổi tọa độ", chapter: "vector_space" },
  (rng, hard) => {
    const n = hard ? 3 : 2;
    const B = randomUnimodular(rng, n, { maxEntry: 3, maxInverseEntry: 5 });
    const P = randomUnimodular(rng, n, { maxEntry: 3, maxInverseEntry: 6 });
    const C = multiply(B, P);
    if (maxAbs(C) > 9 || equals(multiply(P, P), identity(n)) || equals(P, transpose(P))) return null;
    const inv = inverse(P);
    const x = randomVector(rng, n, -3, 4);
    const y = randomVector(rng, n, -3, 4);
    const image = multiplyVector(P, y);
    const reversed = multiplyVector(inv, y);
    if (isZeroVector(x) || isZeroVector(y) || vectorEquals(image, reversed)) return null;
    const u = multiplyVector(B, x);
    if (vectorEquals(x, u)) return null;
    const Bs = "\\mathcal{B}";
    const Cs = "\\mathcal{B}'";
    const formula = `[x]_{${Bs}} = P[x]_{${Cs}}`;
    const detP = det(P);
    return {
      stem: `Trong ${m(`\\mathbb{R}^${n}`)} cho hai cơ sở ${m(`${Bs} = \\{${indexed("v", n).join(", ")}\\}`)} và ${m(`${Cs} = \\{${indexed("w", n).join(", ")}\\}`)} với ${listVectors("v", transpose(B))} và ${listVectors("w", transpose(C))}. Gọi ${m("P")} là ma trận chuyển cơ sở từ ${m(Bs)} sang ${m(Cs)} (cột thứ ${m("j")} của ${m("P")} là tọa độ của ${m("w_j")} trong ${m(Bs)}). Xét tính đúng sai của các mệnh đề sau:`,
      intro: [
        `Đặt ${m("B, C")} là các ma trận cột của hai cơ sở. Ta có ${m("C = BP")} nên ${dm(`P = B^{-1}C = ${pmatrix(inverse(B))}${pmatrix(C)} = ${pmatrix(P)}.`)}`,
      ],
      pool: [
        claimText(pmatrix(P), rng.shuffle([pmatrix(inv), pmatrix(transpose(P))]), (s) => `${m(`P = ${s}`)}.`, `${m(`P = B^{-1}C = ${pmatrix(P)}`)}.`),
        claimText(pmatrix(inv), [pmatrix(P)], (s) => `Ma trận chuyển cơ sở từ ${m(Cs)} sang ${m(Bs)} là ${m(s)}.`, `Ma trận chuyển theo chiều ngược lại là ${m(`P^{-1} = ${pmatrix(inv)}`)}.`),
        claimNumber(detP, [detP.neg()], (s) => `${m(`\\det P = ${s}`)}.`, `Tính trực tiếp từ ${m(`P = ${pmatrix(P)}`)}: ${m(`\\det P = ${num(detP)}`)}.`),
        claimText(tuple(x), [tuple(u)], (s) => `Vectơ ${m(`u = ${tuple(u)}`)} có tọa độ ${m(s)} trong cơ sở ${m(Bs)}.`, `${m(`[u]_{${Bs}} = B^{-1}u = ${tuple(x)}`)}, kiểm tra: ${m(`${combination("u", x, "v")}`)}.`),
        claimText(tuple(image), [tuple(reversed)], (s) => `Nếu vectơ ${m("x")} có tọa độ ${m(tuple(y))} trong cơ sở ${m(Cs)} thì ${m("x")} có tọa độ ${m(s)} trong cơ sở ${m(Bs)}.`, `${m(`[x]_{${Bs}} = P[x]_{${Cs}} = ${tuple(image)}`)} (nhân với ${m("P")}, không phải ${m("P^{-1}")}).`),
        claimText(formula, [`[x]_{${Cs}} = P[x]_{${Bs}}`], (s) => `Với mọi vectơ ${m(`x \\in \\mathbb{R}^${n}`)}, ta có ${m(s)}.`, `${m(`x = C[x]_{${Cs}} = BP[x]_{${Cs}}`)} nên ${m(formula)}.`),
      ],
    };
  },
);

// =============================================================================
// Trị riêng – Vectơ riêng – Chéo hóa – Ánh xạ tuyến tính
// =============================================================================

const eigenDiagonalization = defineTrueFalse(
  { templateId: "p2_eigen_diagonalization", title: "Giá trị riêng, vectơ riêng và chéo hóa", chapter: "linear_map_eigen" },
  (rng, hard) => {
    // Khó: giá trị riêng kép, có thể chéo hóa được hoặc không.
    const [a, b, c] = distinctInts(rng, 3, -3, 4, [0]);
    const eigen = hard ? [a, a, b] : [a, b, c];
    const jordan = hard && rng.bool();
    const D = diagonal(eigen);
    if (jordan) D[0][1] = rat(1);
    const { A, P } = randomSimilar(rng, D);
    const vectors = transpose(P);
    const distinct = hard ? [a, b] : eigen;
    const geometric = (t: number) => 3 - rank(sub(A, scale(identity(3), t)));
    const dimA = geometric(a);
    const outside = distinctInts(rng, 1, -4, 5, [...distinct, 0])[0];
    // Vectơ riêng ứng với a (cột 1) hoặc b (cột cuối ở mức khó, cột 2 ở mức chuẩn).
    const good = rng.pick([vectors[0], hard ? vectors[2] : vectors[1]]);
    const bad = vectorAdd(vectors[0], hard ? vectors[2] : vectors[1]);
    const goodValue = vectorEquals(good, vectors[0]) ? a : b;
    const k = rng.int(2, 3);
    const powers = eigen.map((t) => rat(t).pow(k));
    const shift = rng.nonZero(-3, 3);
    const mapped = a * a + shift;
    const targets = distinct.map((t) => t * t + shift);
    const wrongMapped = [2 * a + shift, a * a - shift, a + shift, mapped + 1].filter((v) => !targets.includes(v));
    if (wrongMapped.length === 0) return null;
    const tr = sum(eigen);
    const dA = det(A);
    const poly2 = formatTerms([{ coef: 1, body: "A^2" }, { coef: shift, body: "I" }]);
    return {
      stem: `Cho ma trận ${dm(`A = ${pmatrix(A)}.`)} Xét tính đúng sai của các mệnh đề sau:`,
      intro: [
        `Đa thức đặc trưng: ${m(`\\det(A - \\lambda I) = ${factored(eigen, "\\lambda", -1)}`)}, nên các giá trị riêng (kể cả bội) là ${m(eigen.join(";\\; "))}.`,
      ],
      pool: [
        claimNumber(a, [outside], (s) => `${m(`\\lambda = ${s}`)} là một giá trị riêng của ${m("A")}.`, `Tập giá trị riêng của ${m("A")} là ${m(setText(eigen))}.`),
        claimText(tuple(good), [tuple(bad)], (s) => `${m(`v = ${s}`)} là một vectơ riêng của ${m("A")}.`, `${m(`v = ${tuple(good)}`)}: ${m(`Av = ${tuple(multiplyVector(A, good))} = ${formatTerms([{ coef: goodValue, body: "v" }])}`)}, là vectơ riêng. Còn ${m(`v = ${tuple(bad)}`)}: ${m(`Av = ${tuple(multiplyVector(A, bad))}`)} không tỉ lệ với ${m("v")}.`),
        claimFact(!jordan, `Ma trận ${m("A")} chéo hóa được trên ${m("\\mathbb{R}")}.`, `Ma trận ${m("A")} không chéo hóa được trên ${m("\\mathbb{R}")}.`, hard ? `Giá trị riêng kép ${m(`\\lambda = ${a}`)}: ${m(`r(${minus("A", a)}) = ${3 - dimA}`)} nên không gian riêng có số chiều ${dimA}. ${jordan ? "Số chiều này nhỏ hơn bội 2 nên $A$ không chéo hóa được." : "Số chiều này bằng bội 2 nên $A$ chéo hóa được."}` : `${m("A")} cấp 3 có 3 giá trị riêng phân biệt nên chéo hóa được.`),
        claimNumber(dimA, [dimA === 1 ? 2 : 1], (s) => `Không gian riêng của ${m("A")} ứng với giá trị riêng ${m(`\\lambda = ${a}`)} có số chiều bằng ${m(s)}.`, `${echelonStep(sub(A, scale(identity(3), a)))} nên ${m(`r(${minus("A", a)}) = ${3 - dimA}`)} và số chiều bằng ${m(`3 - ${3 - dimA} = ${dimA}`)}.`),
        claimNumber(dA, [dA.neg(), dA.mul(2)], (s) => `${m(`\\det A = ${s}`)}.`, `Định thức bằng tích các giá trị riêng (kể cả bội): ${m(`${eigen.map((t, i) => (i ? signed(t) : t)).join(" \\cdot ")} = ${num(dA)}`)}.`),
        claimNumber(sum(powers), rng.shuffle([tr.pow(k), sum(powers).neg(), sum(distinct.map((t) => rat(t).pow(k)))]), (s) => `Vết của ma trận ${m(`A^${k}`)} bằng ${m(s)}.`, `Các giá trị riêng của ${m(`A^${k}`)} là ${m(powers.map(num).join(";\\; "))}, nên vết bằng ${m(`${sumText(powers)} = ${num(sum(powers))}`)}.`),
        claimNumber(mapped, wrongMapped, (s) => `${m(`\\mu = ${s}`)} là một giá trị riêng của ma trận ${m(poly2)}.`, `Các giá trị riêng của ${m(poly2)} là ${m(`\\lambda^2 ${shift < 0 ? "-" : "+"} ${Math.abs(shift)}`)} với ${m(`\\lambda \\in ${setText(eigen)}`)}, tức tập ${m(setText(targets))}.`),
      ],
    };
  },
);

const linearMap = defineTrueFalse(
  { templateId: "p2_linear_map", title: "Ánh xạ tuyến tính: nhân, ảnh, đơn ánh, toàn ánh", chapter: "linear_map_eigen" },
  (rng, hard) => {
    const cols = hard ? 4 : 3;
    const r = rng.pick([2, 3]);
    const A = randomMatrixOfRank(rng, 3, cols, r, 6);
    const names = hard ? indexed("x", 4) : [...XYZ];
    const dim = cols - r;
    const u = randomVector(rng, cols, -2, 3);
    const image = multiplyVector(A, u);
    const wrongImage = image.map((x, i) => (i === 2 ? x.add(rng.nonZero(-2, 2)) : x));
    if (isZeroVector(u)) return null;
    // Vectơ thử cho Ker f.
    const basis = nullspace(A).map((v) => vectorScale(v, commonDenominator(v)));
    const kernelVector = basis.length > 0 ? linearCombination(basis.map(() => rng.nonZero(-2, 2)), basis) : null;
    const outside = randomVector(rng, cols, -3, 3);
    if (kernelVector && maxAbs(kernelVector) > 12) return null;
    if (isZeroVector(multiplyVector(A, outside)) || isZeroVector(outside)) return null;
    // w thuộc hay không thuộc Im f.
    const w = rng.bool() ? multiplyVector(A, randomVector(rng, cols, -2, 2)) : randomVector(rng, 3, -4, 5);
    if (isZeroVector(w)) return null;
    const wInside = rank(A.map((row, i) => [...row, w[i]])) === r;
    const j = rng.int(0, 2);
    const column = transpose(A)[j];
    const wrongColumn = A[j].slice(0, 3);
    const formula = tupleText(A.map((row) => linear(row, names)));
    const pool: StatementMaker[] = [
      claimNumber(dim, [r === dim ? dim + 1 : r, dim + 1], (s) => `${m(`\\dim(\\operatorname{Ker} f) = ${s}`)}.`, `${m(`\\dim(\\operatorname{Ker} f) = ${cols} - r(A) = ${cols} - ${r} = ${dim}`)}.`),
      claimText(tuple(image), [tuple(wrongImage)], (s) => `${m(`f${tuple(u)} = ${s}`)}.`, `Thay trực tiếp vào công thức: ${m(`f${tuple(u)} = ${tuple(image)}`)}.`),
      claimFact(dim === 0, `Ánh xạ ${m("f")} là đơn ánh.`, `Ánh xạ ${m("f")} không là đơn ánh.`, `${m("f")} đơn ánh khi và chỉ khi ${m("\\operatorname{Ker} f = \\{0\\}")}; ở đây ${m(`\\dim(\\operatorname{Ker} f) = ${dim}`)}.`),
      claimFact(r === 3, `Ánh xạ ${m("f")} là toàn ánh.`, `Ánh xạ ${m("f")} không là toàn ánh.`, `${m("f")} toàn ánh khi và chỉ khi ${m("r(A) = \\dim \\mathbb{R}^3 = 3")}; ở đây ${m(`r(A) = ${r}`)}.`),
      claimFact(wInside, `Vectơ ${m(`w = ${tuple(w)}`)} thuộc ${m("\\operatorname{Im} f")}.`, `Vectơ ${m(`w = ${tuple(w)}`)} không thuộc ${m("\\operatorname{Im} f")}.`, `Xét hệ ${m("AX = w")}: ${echelonAugmentedStep(A.map((row, i) => [...row, w[i]]))} Hệ ${wInside ? "có nghiệm" : "vô nghiệm"} nên ${m(`w ${wInside ? "\\in" : "\\notin"} \\operatorname{Im} f`)}.`),
      claimText(tuple(column), [tuple(vectorEquals(wrongColumn, column) ? column.map((x) => x.add(1)) : wrongColumn)], (s) => `Cột thứ ${m(String(j + 1))} của ma trận của ${m("f")} trong các cơ sở chính tắc là ${m(s)} (viết theo hàng).`, `Cột thứ ${j + 1} là ${m(`f(e_${j + 1}) = ${tuple(column)}`)}, gồm các hệ số của ${m(names[j])}.`),
    ];
    if (kernelVector) {
      pool.push(claimText(tuple(kernelVector), [tuple(outside)], (s) => `Vectơ ${m(`v = ${s}`)} thuộc ${m("\\operatorname{Ker} f")}.`, `${m(`f${tuple(kernelVector)} = (0, 0, 0)`)}, còn ${m(`f${tuple(outside)} = ${tuple(multiplyVector(A, outside))}`)}.`));
    }
    return {
      stem: `Cho ánh xạ tuyến tính ${m(`f: \\mathbb{R}^${cols} \\to \\mathbb{R}^3`)} xác định bởi ${dm(`f(${names.join(", ")}) = ${formula}.`)} Xét tính đúng sai của các mệnh đề sau:`,
      intro: [`Ma trận của ${m("f")} trong các cơ sở chính tắc và dạng bậc thang của nó: ${echelonStep(A)} nên ${m(`r(A) = \\dim(\\operatorname{Im} f) = ${r}`)}.`],
      pool,
    };
  },
);

export const PART2_TEMPLATES: readonly QuestionTemplate<TrueFalseItem>[] = [
  detProperties,
  paramMatrix,
  systemLambda,
  homogeneousSystem,
  vectorFamily,
  basisChange,
  eigenDiagonalization,
  linearMap,
];
