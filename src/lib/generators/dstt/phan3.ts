/**
 * Đại số tuyến tính — PHẦN III: TRẢ LỜI NGẮN (Dạng III.1 → III.5)
 * theo docs/specs/cau_truc_sinh_de_dai_so_tuyen_tinh.md.
 *
 * Phủ đủ 5 kiểu ô nhập: SCALAR (III.1), MATRIX (III.2), VECTOR (III.3),
 * CONDITION (III.4), PARAMETRIC (III.5). Đáp án dựng ngược từ số "đẹp":
 * ma trận det = ±1 hoặc det nhỏ (phân số mẫu nhỏ), nghiệm nguyên, giá trị riêng nguyên.
 */
import { formatTerms, poly as polyTex } from "../../math/latexFormat";
import * as M from "../../math/matrix";
import type { Matrix, Vector } from "../../math/matrix";
import { evaluate, rationalRoots, type Poly } from "../../math/polynomial";
import { Rational, type RationalLike } from "../../math/rational";
import type { ConditionClause } from "../../types/question";
import type { Rng } from "../random";
import { GeneratorError } from "../types";
import {
  augTex,
  colv,
  defineShortAnswer,
  distinctInts,
  dm,
  echelonLine,
  eigenPair,
  evalParam,
  factoredTex,
  intMatrix,
  intVector,
  jordanAAB,
  lin,
  lines,
  m,
  matrixWithRank,
  nonZeroCount,
  num,
  paramDet,
  paramMatrix,
  paramSystemTex,
  paramTex,
  pmat,
  pmatTex,
  pn,
  retry,
  setTex,
  signedCharPoly,
  similarTo,
  systemTex,
  tex,
  toNum,
  toNumMatrix,
  toNums,
  tup,
  unimodular,
  uniqueSorted,
  vars,
  vmat,
  vmatTex,
  withDet,
  type Fact,
  type ShortAnswerDraft,
} from "./helpers";

const R = (x: RationalLike) => Rational.from(x);
const lam = tex`\lambda`;

const FRACTION_HINT = "Phần tử không nguyên nhập dạng phân số a/b, ví dụ 3/10 hoặc -2/3.";

/** Ma trận có phân số: hiển thị dạng (1/d)·(ma trận nguyên) cho gọn. */
function scaledMatrixTex(A: Matrix): string {
  const d = M.commonDenominator(A);
  if (d === 1) return pmat(A);
  return tex`\dfrac{1}{${d}}${pmat(M.scale(A, d))}`;
}

/** Khai triển Laplace theo hàng/cột có nhiều số 0 nhất (lời giải tính định thức). */
function laplaceSolution(A: Matrix, name = "A"): string {
  const n = A.length;
  const zerosIn = (line: Rational[]) => line.filter((x) => x.isZero()).length;
  let best = { byRow: true, index: 0, zeros: -1 };
  for (let i = 0; i < n; i++) {
    const zr = zerosIn(A[i]);
    if (zr > best.zeros) best = { byRow: true, index: i, zeros: zr };
  }
  for (let j = 0; j < n; j++) {
    const zc = zerosIn(M.column(A, j));
    if (zc > best.zeros) best = { byRow: false, index: j, zeros: zc };
  }
  const terms = Array.from({ length: n }, (_, k) => {
    const [i, j] = best.byRow ? [best.index, k] : [k, best.index];
    const minor = M.minorMatrix(A, i, j);
    const coef = A[i][j].mul((i + j) % 2 === 0 ? 1 : -1);
    return { coef, minor, value: M.det(minor) };
  }).filter((t) => !t.coef.isZero());
  const expansion = formatTerms(terms.map((t) => ({ coef: t.coef, body: vmat(t.minor) })));
  const numeric = terms
    .map((t, k) => {
      const sign = t.coef.sign < 0 ? (k === 0 ? "-" : " - ") : k === 0 ? "" : " + ";
      return `${sign}${num(t.coef.abs())} \\cdot ${pn(t.value)}`;
    })
    .join("");
  const where = best.byRow ? `hàng ${best.index + 1}` : `cột ${best.index + 1}`;
  return lines(
    `Khai triển theo ${where}${best.zeros > 0 ? ` (có ${best.zeros} phần tử bằng 0)` : ""}:`,
    dm(`\\det ${name} = ${terms.length > 0 ? expansion : "0"}`),
    terms.length > 0 ? dm(`= ${numeric} = ${num(M.det(A))}`) : "",
  );
}

/** Dòng đa thức đặc trưng det(A − λI) dạng khai triển và dạng tích. */
function charPolyText(A: Matrix): { line: string; monic: Rational[]; roots: Rational[] } {
  const monic = M.characteristicPolynomial(A);
  const roots = rationalRoots(monic);
  const signed = signedCharPoly(monic);
  const factored = roots.length === A.length ? ` = ${factoredTex(roots, lam, signed[0])}` : "";
  return { line: m(tex`\det(A - \lambda I) = ${polyTex(signed, lam)}${factored}`), monic, roots };
}

/** Ma trận bổ sung mà cột vế phải là chuỗi LaTeX tùy ý (chứa tham số). */
function augStrTex(A: Matrix, right: readonly string[]): string {
  const spec = `${"c".repeat(A[0].length)}|c`;
  const rows = A.map((r, i) => [...r.map(num), right[i]].join(" & "));
  return tex`\left(\begin{array}{${spec}} ${rows.join(tex` \\ `)} \end{array}\right)`;
}

/** Ba giá trị riêng nguyên: phân biệt, bội 2 chéo hóa được, hoặc bội 2 không chéo hóa được. */
type EigenKind = "distinct" | "doubleDiag" | "doubleDefective";
function eigenCore(rng: Rng, kind: EigenKind, lo = -3, hi = 6): { values: number[]; core: Matrix } {
  if (kind === "distinct") {
    const values = retry(() => {
      const v = distinctInts(rng, 3, lo, hi).sort((p, q) => p - q);
      return v[2] - v[0] <= 6 ? v : null;
    }, "ba giá trị riêng");
    return { values, core: M.diagonal(values) };
  }
  const [a, b] = eigenPair(rng, lo, hi, 4);
  const values = [a, a, b];
  return { values, core: kind === "doubleDiag" ? M.diagonal(values) : jordanAAB(a, b) };
}

// =============================================================================
// Dạng III.1 — [SCALAR] định thức, hạng, đếm giá trị tham số, λ duy nhất, r(A − λI)
// =============================================================================

const scalarSpec = { subtype: "scalar" } as const;
const scalarKey = (v: RationalLike) => ({ subtype: "scalar" as const, value: toNum(v) });

function detScalar(rng: Rng): ShortAnswerDraft {
  const n = rng.pick([3, 4, 4]);
  const A = retry(() => {
    if (n === 3) {
      const A = intMatrix(rng, 3, 3, -3, 4);
      if (nonZeroCount(A) < 7) return null;
      const d = Math.abs(M.det(A).toNumber());
      return d !== 0 && d <= 90 ? A : null;
    }
    const A = intMatrix(rng, 4, 4, -3, 3);
    const i = rng.int(0, 3);
    const [j1, j2] = distinctInts(rng, 2, 0, 3);
    A[i][j1] = R(0);
    A[i][j2] = R(0);
    // Chỉ một hàng có 2 số 0 (hàng dùng để khai triển); các hàng khác gần như đầy đủ.
    if (A.some((r, k) => k !== i && r.filter((x) => x.isZero()).length > 1)) return null;
    if (M.column(A, j1).filter((x) => x.isZero()).length > 2) return null;
    const d = Math.abs(M.det(A).toNumber());
    return d !== 0 && d <= 150 ? A : null;
  }, `ma trận cấp ${n}`);
  const D = M.det(A);
  return {
    stem: `Tính định thức của ma trận ${dm(`A = ${pmat(A)}`)}`,
    spec: scalarSpec,
    answerKey: scalarKey(D),
    solution: lines(laplaceSolution(A), `Vậy ${m(`\\det A = ${num(D)}`)}.`),
    difficulty: n === 4 ? 2 : 1,
    facts: [{ kind: "det", A, value: D }],
  };
}

function rankCount(rng: Rng): ShortAnswerDraft {
  const kind = rng.pick<EigenKind>(["distinct", "distinct", "doubleDiag", "doubleDefective"]);
  const { core } = eigenCore(rng, kind, -4, 5);
  const { A: A0 } = similarTo(rng, core, 8);
  const PM = paramMatrix(A0, [
    [0, 0],
    [1, 1],
    [2, 2],
  ]);
  const p = paramDet(PM);
  const roots = rationalRoots(p);
  const distinct = uniqueSorted(roots);
  const ranks = distinct.map((x) => M.rank(evalParam(PM, x)));
  const answer = ranks.filter((r) => r === 2).length;
  const shown = pmatTex(paramTex(PM, "x"));
  const facts: Fact[] = distinct.map((x, k): Fact => ({ kind: "rank", A: evalParam(PM, x), value: ranks[k] }));
  const probe = distinct.at(-1)!.add(1);
  facts.push({ kind: "det", A: evalParam(PM, probe), value: evaluate(p, probe) });
  const rootLines = distinct.map((x, k) => {
    const Ax = evalParam(PM, x);
    const mult = roots.filter((r) => r.equals(x)).length;
    return `• ${m(`x = ${num(x)}`)}${mult > 1 ? ` (nghiệm bội ${mult})` : ""}: ${m(`A = ${pmat(Ax)}`)} có ${m(`r(A) = ${ranks[k]}`)}${ranks[k] === 1 ? " (các hàng tỷ lệ với nhau)" : " (có định thức con cấp 2 khác 0)"}.`;
  });

  return {
    stem: `Có bao nhiêu giá trị thực của ${m("x")} để ma trận ${dm(`A = ${shown}`)} có hạng bằng ${m("2")}?`,
    spec: { subtype: "scalar", hint: "Nhập một số nguyên (số giá trị của x)." },
    answerKey: scalarKey(answer),
    solution: lines(
      `Nếu ${m(tex`\det A \ne 0`)} thì ${m("r(A) = 3")}. Ta có`,
      dm(`\\det A = ${vmatTex(paramTex(PM, "x"))} = ${polyTex(p, "x")} = ${factoredTex(roots, "x", p[0])}`),
      `nên ${m("\\det A = 0")} khi và chỉ khi ${m(`x \\in ${setTex(distinct)}`)}. Xét từng giá trị:`,
      ...rootLines,
      `Vậy có ${m(String(answer))} giá trị của ${m("x")} để ${m("r(A) = 2")}.`,
    ),
    difficulty: 3,
    facts,
  };
}

function rankNumeric(rng: Rng): ShortAnswerDraft {
  if (rng.bool(0.35)) {
    // Ma trận có các phần tử lập thành cấp số cộng theo thứ tự đọc (Bài 2.33): hạng 2.
    const rows = rng.int(4, 5);
    const cols = rng.int(5, 6);
    const a = rng.int(-3, 3);
    const d = rng.nonZero(-2, 3);
    const A = M.matrix(Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => a + d * (i * cols + j))));
    const step = d * cols;
    return {
      stem: `Tìm hạng của ma trận ${dm(`A = ${pmat(A)}`)}`,
      spec: scalarSpec,
      answerKey: scalarKey(2),
      solution: lines(
        `Các phần tử của ${m("A")} lập thành cấp số cộng công sai ${m(String(d))} theo thứ tự đọc từng hàng, nên mỗi hàng bằng hàng trước cộng thêm ${m(`${step}\\cdot(1, 1, \\dots, 1)`)}.`,
        `Thực hiện ${m(tex`R_i \to R_i - R_{i-1}`)} lần lượt từ hàng cuối lên hàng 2: các hàng 2 đến ${rows} đều trở thành ${m(`(${Array(cols).fill(step).join(", ")})`)}; trừ tiếp cho nhau chỉ còn lại hàng 1 và một hàng ${m(`(${Array(cols).fill(step).join(", ")})`)}.`,
        `Hai hàng ${m(tup(A[0]))} và ${m(`(${Array(cols).fill(step).join(", ")})`)} không tỷ lệ (vì công sai khác 0), nên ${m("r(A) = 2")}.`,
      ),
      difficulty: 2,
      facts: [{ kind: "rank", A, value: 2 }],
    };
  }
  const tall = rng.bool();
  const [rows, cols] = tall ? [5, 4] : [4, 5];
  const r = rng.pick([2, 3, 3]);
  const A = matrixWithRank(rng, rows, cols, r, 10);
  return {
    stem: `Tìm hạng của ma trận ${dm(`A = ${pmat(A)}`)}`,
    spec: scalarSpec,
    answerKey: scalarKey(r),
    solution: lines(
      `Biến đổi sơ cấp theo hàng đưa ${m("A")} về dạng bậc thang:`,
      echelonLine(A),
      `Ma trận bậc thang có ${r} hàng khác 0 nên ${m(`r(A) = ${r}`)}.`,
    ),
    difficulty: 2,
    facts: [{ kind: "rank", A, value: r }],
  };
}

function consistencyLambda(rng: Rng): ShortAnswerDraft {
  const { A, b12, p, q } = retry(() => {
    const r1 = intVector(rng, 4, -3, 4);
    const r2 = intVector(rng, 4, -3, 4);
    if (nonZeroCount([r1, r2]) < 7 || M.rank([r1, r2]) < 2) return null;
    const p = rng.nonZero(-2, 3);
    const q = rng.nonZero(-2, 3);
    const r3 = M.linearCombination([p, q], [r1, r2]);
    if (M.maxAbs(r3) > 12 || nonZeroCount([r3]) < 3) return null;
    const b12 = intVector(rng, 2, -6, 8);
    return { A: [r1, r2, r3], b12, p, q };
  }, "hệ 3 phương trình 4 ẩn");
  const value = b12[0].mul(p).add(b12[1].mul(q));
  const names = vars(4);
  const right = [num(b12[0]), num(b12[1]), lam];
  const combo = formatTerms([
    { coef: p, body: "R_1" },
    { coef: q, body: "R_2" },
  ]);
  const at = (v: Rational) => M.augment(A, [b12[0], b12[1], v]);

  return {
    stem: `Cho hệ phương trình ${dm(systemTex(A, right.map((s, i) => (i < 2 ? b12[i] : s)), names))} Với giá trị nào của ${m(lam)} thì hệ có nghiệm?`,
    spec: { subtype: "scalar", hint: "Nhập giá trị duy nhất của λ (số nguyên hoặc phân số a/b)." },
    answerKey: scalarKey(value),
    solution: lines(
      `Ma trận bổ sung ${m(`\\bar{A} = ${augStrTex(A, right)}`)}.`,
      `Nhận thấy hàng 3 của ma trận hệ số bằng ${m(combo)}. Thực hiện ${m(tex`R_3 \to R_3 - (${combo})`)}:`,
      dm(augStrTex([A[0], A[1], [R(0), R(0), R(0), R(0)]], [right[0], right[1], tex`\lambda - ${pn(value)}`])),
      `Hai hàng đầu không tỷ lệ nên ${m("r(A) = 2")}. Theo định lý Kronecker–Capelli, hệ có nghiệm khi và chỉ khi ${m(tex`r(\bar{A}) = r(A) = 2`)}, tức ${m(`\\lambda - ${pn(value)} = 0`)}.`,
      `Vậy ${m(`\\lambda = ${num(value)}`)}.`,
    ),
    difficulty: 2,
    facts: [
      { kind: "rank", A, value: 2 },
      { kind: "rank", A: at(value), value: 2 },
      { kind: "rank", A: at(value.add(1)), value: 3 },
    ],
  };
}

function rankAtDoubleEigen(rng: Rng): ShortAnswerDraft {
  const kind = rng.pick<EigenKind>(["doubleDiag", "doubleDefective"]);
  const { values, core } = eigenCore(rng, kind, -4, 6);
  const { A, P } = similarTo(rng, core, 9);
  const [a, , b] = values;
  const shifted = M.affine(A, 1, -a);
  const r = M.rank(shifted);
  const { line, monic, roots } = charPolyText(A);

  return {
    stem: `Cho ma trận vuông ${dm(`A = ${pmat(A)}`)} Với ${m(lam)} là giá trị riêng bội ${m("2")} của ${m("A")}, hãy cho biết ${m(tex`r(A - \lambda I)`)} bằng bao nhiêu?`,
    spec: scalarSpec,
    answerKey: scalarKey(r),
    solution: lines(
      `Đa thức đặc trưng: ${line}.`,
      `Giá trị riêng bội 2 là ${m(`\\lambda = ${a}`)} (giá trị riêng còn lại ${m(`\\lambda = ${b}`)} là nghiệm đơn).`,
      `Ta có ${m(`A - ${pn(a)}I = ${pmat(shifted)}`)}. Biến đổi sơ cấp:`,
      echelonLine(shifted),
      `Vậy ${m(`r(A - ${pn(a)}I) = ${r}`)}${r === 1 ? ` (không gian riêng 2 chiều, ${m("A")} chéo hóa được)` : ` (không gian riêng chỉ 1 chiều, ${m("A")} không chéo hóa được)`}.`,
    ),
    difficulty: 3,
    facts: [
      { kind: "similar", A, P, D: core },
      { kind: "rank", A: shifted, value: r },
      { kind: "eigenvalues", A, values: roots },
      { kind: "charpoly", A, monic },
    ],
  };
}

export const dsttIII1 = defineShortAnswer({
  id: "dstt-III.1",
  code: "III.1",
  title: "Định thức, hạng ma trận, đếm giá trị tham số và tìm λ duy nhất",
  topic: "Định thức – Hạng ma trận",
  difficulty: 2,
  variants: { detScalar, rankCount, rankNumeric, consistencyLambda, rankAtDoubleEigen },
});

// =============================================================================
// Dạng III.2 — [MATRIX] phương trình ma trận, chuyển cơ sở, ma trận ánh xạ, ma trận chéo D
// =============================================================================

const matrixSpec = (n: number, hint?: string) => ({ subtype: "matrix" as const, rows: n, cols: n, ...(hint ? { hint } : {}) });

/** Ma trận nghịch đảo trình bày qua ma trận phụ hợp: A⁻¹ = (1/det)·adj(A). */
function inverseLine(A: Matrix, name: string): string {
  const d = M.det(A);
  const adj = M.adjugate(A);
  const body = d.equals(1)
    ? pmat(adj)
    : d.equals(-1)
      ? pmat(M.scale(adj, -1))
      : tex`\dfrac{1}{${num(d)}}${pmat(adj)}`;
  const inv = M.inverse(A);
  const reduced = !d.abs().equals(1) && M.commonDenominator(inv) < d.abs().toNumber() ? ` = ${scaledMatrixTex(inv)}` : "";
  return `${m(`\\det ${name} = ${num(d)} \\ne 0`)}, ${m(`${name}^{-1} = \\dfrac{1}{\\det ${name}}\\operatorname{adj}(${name}) = ${body}${reduced}`)}`;
}

function matrixEquation(rng: Rng): ShortAnswerDraft {
  const left = rng.bool();
  const { A, B, X } = retry(() => {
    const A = withDet(rng, 3, [1, -1, 2, -2, 4, -4, 5, -5, 10, -10], -3, 3);
    const B = intMatrix(rng, 3, 3, -3, 4);
    if (nonZeroCount(B) < 7) return null;
    const Ainv = M.inverse(A);
    const X = left ? M.multiply(Ainv, B) : M.multiply(B, Ainv);
    if (M.commonDenominator(X) > 10 || M.maxAbs(M.scale(X, M.commonDenominator(X))) > 40) return null;
    return { A, B, X };
  }, "phương trình ma trận");
  const d = M.det(A);
  const adj = M.adjugate(A);
  const raw = left ? M.multiply(adj, B) : M.multiply(B, adj);
  const eq = left ? `${pmat(A)}X = ${pmat(B)}` : `X${pmat(A)} = ${pmat(B)}`;
  const formula = left ? "X = A^{-1}B" : "X = BA^{-1}";
  const productTex = left ? tex`\operatorname{adj}(A)\,B` : tex`B\,\operatorname{adj}(A)`;

  return {
    stem: `Cho phương trình ma trận ${dm(eq)} Hãy cho biết nghiệm ${m("X")} của phương trình.`,
    spec: matrixSpec(3, FRACTION_HINT),
    answerKey: { subtype: "matrix", value: toNumMatrix(X) },
    solution: lines(
      `Đặt ${m(`A = ${pmat(A)}`)}, ${m(`B = ${pmat(B)}`)}. Phương trình có dạng ${m(left ? "AX = B" : "XA = B")}.`,
      `${inverseLine(A, "A")}.`,
      `Nhân ${left ? "bên trái" : "bên phải"} hai vế với ${m("A^{-1}")}: ${m(d.abs().equals(1) ? formula : tex`${formula} = \dfrac{1}{${num(d)}}${productTex}`)}, trong đó ${m(`${productTex} = ${pmat(raw)}`)}.`,
      `Vậy ${m(`X = ${scaledMatrixTex(X)} = ${pmat(X)}`)}.`,
    ),
    difficulty: 2,
    facts: [
      { kind: "inverse", A, inverse: M.inverse(A) },
      left ? { kind: "product", left: A, right: X, result: B } : { kind: "product", left: X, right: A, result: B },
    ],
  };
}

function basisTransition(rng: Rng): ShortAnswerDraft {
  const fromA = rng.bool();
  const { Pa, Pb, T } = retry(() => {
    const Pa = withDet(rng, 3, [1, -1, 2, -2, 3, -3, 4, -4, 5, -5], -2, 3, 6);
    const Pb = withDet(rng, 3, [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6], -2, 3, 6);
    const T = fromA ? M.multiply(M.inverse(Pa), Pb) : M.multiply(M.inverse(Pb), Pa);
    const den = M.commonDenominator(T);
    if (den > 10 || M.maxAbs(M.scale(T, den)) > 30 || M.isIdentity(T)) return null;
    return { Pa, Pb, T };
  }, "hai cơ sở của R^3");
  const [X, Y] = fromA ? ["a", "b"] : ["b", "a"];
  const [PX, PY] = fromA ? [Pa, Pb] : [Pb, Pa];
  const listing = (name: string, P: Matrix) =>
    [0, 1, 2].map((j) => `${name}_${j + 1} = ${tup(M.column(P, j))}`).join(tex`, \quad `);

  return {
    stem: `Trong không gian tuyến tính ${m("\\mathbb{R}^3")} cho hai cơ sở ${m("(a) = \\{a_1, a_2, a_3\\}")} và ${m("(b) = \\{b_1, b_2, b_3\\}")} với ${dm(listing("a", Pa))} ${dm(listing("b", Pb))} Hãy xác định ma trận chuyển cơ sở từ ${m(`(${X})`)} sang ${m(`(${Y})`)}.`,
    spec: matrixSpec(3, FRACTION_HINT),
    answerKey: { subtype: "matrix", value: toNumMatrix(T) },
    solution: lines(
      `Gọi ${m("(e)")} là cơ sở chính tắc. Ma trận chuyển cơ sở từ ${m("(e)")} sang mỗi cơ sở có các CỘT là tọa độ các vectơ của cơ sở đó:`,
      dm(`T_{e${X}} = ${pmat(PX)}, \\qquad T_{e${Y}} = ${pmat(PY)}`),
      `Vì ${m(`T_{e${Y}} = T_{e${X}}\\,T_{${X}${Y}}`)} nên ${m(`T_{${X}${Y}} = T_{e${X}}^{-1}\\,T_{e${Y}}`)}.`,
      `${inverseLine(PX, `T_{e${X}}`)}.`,
      `Vậy ${m(`T_{${X}${Y}} = ${scaledMatrixTex(M.inverse(PX))}${pmat(PY)} = ${pmat(T)}`)}.`,
      `Lưu ý: cột thứ ${m("j")} của ${m(`T_{${X}${Y}}`)} là tọa độ của ${m(`${Y}_j`)} theo cơ sở ${m(`(${X})`)} (không xếp theo hàng).`,
    ),
    difficulty: 3,
    facts: [
      { kind: "product", left: PX, right: T, result: PY },
      { kind: "inverse", A: PX, inverse: M.inverse(PX) },
    ],
  };
}

function mapMatrixInBasis(rng: Rng): ShortAnswerDraft {
  const { A, P, F } = retry(() => {
    let P: Matrix;
    if (rng.bool(0.4)) {
      // Cơ sở dạng "hoán vị có hệ số" như Bài 5.37: a₁ = (0, 2, 0), a₂ = (−2, 0, 0), a₃ = (0, 0, 3).
      const perm = rng.shuffle([0, 1, 2]);
      const s = [0, 1, 2].map(() => rng.pick([1, -1, 2, -2, 3, -3]));
      if (s.every((x) => Math.abs(x) === 1)) return null;
      P = M.matrix([0, 1, 2].map((i) => [0, 1, 2].map((j) => (perm[j] === i ? s[j] : 0))));
    } else {
      P = withDet(rng, 3, [1, -1, 2, -2, 3, -3], -2, 2, 6);
    }
    const A = intMatrix(rng, 3, 3, -3, 4);
    if (nonZeroCount(A) < 7) return null;
    const F = M.product(M.inverse(P), A, P);
    const den = M.commonDenominator(F);
    if (den > 6 || M.maxAbs(M.scale(F, den)) > 40 || M.equals(F, A)) return null;
    return { A, P, F };
  }, "ma trận ánh xạ theo cơ sở");
  const names = vars(3);
  const AP = M.multiply(A, P);
  const formula = `f(x) = \\left(${A.map((r) => lin(r, names)).join(",\\ ")}\\right)`;
  const basis = [0, 1, 2].map((j) => `a_${j + 1} = ${tup(M.column(P, j))}`).join(", ");

  return {
    stem: `Cho ánh xạ tuyến tính ${m("f: \\mathbb{R}^3 \\to \\mathbb{R}^3")} xác định bởi ${dm(formula)} với mọi ${m("x = (x_1, x_2, x_3) \\in \\mathbb{R}^3")}. Hãy xác định ma trận của ${m("f")} trên cơ sở ${m("(a) = \\{a_1, a_2, a_3\\}")}, biết ${m(basis)}.`,
    spec: matrixSpec(3, FRACTION_HINT),
    answerKey: { subtype: "matrix", value: toNumMatrix(F) },
    solution: lines(
      `Ma trận của ${m("f")} theo cơ sở chính tắc: ${m(`A = ${pmat(A)}`)}. Ma trận chuyển từ cơ sở chính tắc sang ${m("(a)")}: ${m(`P = ${pmat(P)}`)}.`,
      `Cột thứ ${m("j")} của ${m("[f]_a")} là tọa độ của ${m("f(a_j)")} theo ${m("(a)")}, nên ${m("[f]_a = P^{-1}AP")}.`,
      `Các ảnh ${m("f(a_j)")} là các cột của ${m(`AP = ${pmat(AP)}`)}.`,
      `${inverseLine(P, "P")}.`,
      `Vậy ${m(`[f]_a = P^{-1}(AP) = ${pmat(F)}`)}.`,
    ),
    difficulty: 3,
    facts: [
      { kind: "product", left: P, right: F, result: AP },
      { kind: "inverse", A: P, inverse: M.inverse(P) },
    ],
  };
}

function diagonalSimilar(rng: Rng): ShortAnswerDraft {
  const kind = rng.pick<EigenKind>(["distinct", "doubleDiag"]);
  const { values, core } = eigenCore(rng, kind, -3, 7);
  const { A, P } = similarTo(rng, core, 9);
  const { line, monic, roots } = charPolyText(A);
  const facts: Fact[] = [
    { kind: "similar", A, P, D: core },
    { kind: "eigenvalues", A, values: roots },
    { kind: "charpoly", A, monic },
  ];
  let analysis: string;
  if (kind === "distinct") {
    analysis = `${m("A")} có ba giá trị riêng phân biệt ${m(setTex(values))} nên chéo hóa được.`;
  } else {
    const [a, , b] = values;
    const shifted = M.affine(A, 1, -a);
    facts.push({ kind: "rank", A: shifted, value: 1 });
    analysis = `Giá trị riêng ${m(`\\lambda = ${a}`)} (bội 2) và ${m(`\\lambda = ${b}`)} (đơn). Với ${m(`\\lambda = ${a}`)}: ${m(`A - ${pn(a)}I = ${pmat(shifted)}`)} có hạng 1 (các hàng tỷ lệ), nên ${m(`\\dim E_{${a}} = 3 - 1 = 2`)} bằng bội đại số. Do đó ${m("A")} chéo hóa được.`;
  }

  return {
    stem: `Hãy xác định ma trận đường chéo đồng dạng với ma trận ${dm(`A = ${pmat(A)}`)}`,
    spec: {
      ...matrixSpec(
        3,
        "Nhập các giá trị riêng (kể cả bội) trên đường chéo chính theo thứ tự bất kỳ; các phần tử ngoài đường chéo bằng 0 (có thể bỏ trống).",
      ),
      diagonal: true,
    },
    answerKey: { subtype: "matrix", value: toNumMatrix(core), unorderedDiagonal: true },
    solution: lines(
      `Đa thức đặc trưng: ${line}.`,
      analysis,
      `Lấy ${m("P")} có các cột là các vectơ riêng tương ứng: ${m(`P = ${pmat(P)}`)}, khi đó ${m(`P^{-1}AP = D = ${pmat(core)}`)}.`,
      `Ma trận đường chéo đồng dạng với ${m("A")} là ${m(`D = ${pmat(core)}`)} (thứ tự các giá trị riêng trên đường chéo có thể hoán đổi).`,
    ),
    difficulty: 3,
    facts,
  };
}

export const dsttIII2 = defineShortAnswer({
  id: "dstt-III.2",
  code: "III.2",
  title: "Phương trình ma trận, ma trận chuyển cơ sở, ma trận ánh xạ và ma trận đường chéo đồng dạng",
  topic: "Ma trận – Cơ sở – Chéo hóa",
  difficulty: 3,
  variants: { matrixEquation, basisTransition, mapMatrixInBasis, diagonalSimilar },
});

// =============================================================================
// Dạng III.3 — [VECTOR] hệ Cramer 4 ẩn, tọa độ theo cơ sở, ảnh của vectơ
// =============================================================================

const vectorSpec = (n: number, labels?: string[]) => ({
  subtype: "vector" as const,
  dimension: n,
  ...(labels ? { labels } : {}),
});

/** Giải hệ vuông Ax = b bằng Gauss: hiển thị ma trận bổ sung → bậc thang. */
function gaussSolveLines(A: Matrix, b: Vector, x: Vector, names: string[]): string {
  return lines(
    `Biến đổi sơ cấp theo hàng ma trận bổ sung của hệ:`,
    echelonLine(M.augment(A, b), 1),
    `Giải ngược từ phương trình cuối lên ta được ${names.map((v, i) => m(`${v} = ${num(x[i])}`)).join(", ")}.`,
  );
}

function cramer4(rng: Rng): ShortAnswerDraft {
  const { A, x, b } = retry(() => {
    const x = intVector(rng, 4, -5, 5);
    if (nonZeroCount([x]) < 3) return null;
    const A = intMatrix(rng, 4, 4, -2, 5);
    if (nonZeroCount(A) < 13) return null;
    const d = Math.abs(M.det(A).toNumber());
    if (d === 0 || d > 80) return null;
    const b = M.multiplyVector(A, x);
    return M.maxAbs(b) <= 40 ? { A, x, b } : null;
  }, "hệ Cramer 4 ẩn");
  const names = vars(4);
  return {
    stem: `Cho hệ Cramer ${dm(systemTex(A, b, names))} Nghiệm của hệ là gì?`,
    spec: vectorSpec(4, names),
    answerKey: { subtype: "vector", value: toNums(x) },
    solution: lines(
      `Hệ có ${m(`\\det A = ${num(M.det(A))} \\ne 0`)} nên có nghiệm duy nhất.`,
      gaussSolveLines(A, b, x, names),
      `Vậy nghiệm của hệ là ${m(tup(x))}.`,
    ),
    difficulty: 2,
    facts: [{ kind: "unique-solution", A, b, x }],
  };
}

function coordinatesInBasis(rng: Rng): ShortAnswerDraft {
  const n = rng.pick([3, 4]);
  const { P, c, x } = retry(() => {
    const P = unimodular(rng, n, 3, 12);
    const c = intVector(rng, n, -4, 4);
    if (nonZeroCount([c]) < n - 1) return null;
    const x = M.multiplyVector(P, c);
    return M.maxAbs(x) <= 20 && nonZeroCount([x]) >= n - 1 ? { P, c, x } : null;
  }, "tọa độ theo cơ sở");
  const listing = Array.from({ length: n }, (_, j) => `a_${j + 1} = ${tup(M.column(P, j))}`).join(tex`, \quad `);
  const coef = vars(n, "c");
  const basisSet = Array.from({ length: n }, (_, j) => `a_${j + 1}`).join(", ");

  return {
    stem: `Trong không gian tuyến tính ${m(`\\mathbb{R}^${n}`)} cho cơ sở ${m(`(a) = \\{${basisSet}\\}`)} gồm các phần tử ${dm(listing)} Tọa độ của phần tử ${m(`x = ${tup(x)}`)} theo cơ sở ${m("(a)")} là gì?`,
    spec: vectorSpec(n),
    answerKey: { subtype: "vector", value: toNums(c) },
    solution: lines(
      `Giả sử ${m(`x = ${lin(Array(n).fill(1), coef.map((ci, i) => `${ci}a_${i + 1}`))}`)}. So sánh từng tọa độ được hệ ${m("Ac = x")} với ma trận ${m("A")} có các cột là ${m(basisSet)}:`,
      gaussSolveLines(P, x, c, coef),
      `Vậy ${m(`[x]_a = ${tup(c)}`)}.`,
    ),
    difficulty: 2,
    facts: [{ kind: "unique-solution", A: P, b: x, x: c }],
  };
}

function imageFromBasisImages(rng: Rng): ShortAnswerDraft {
  const n = rng.pick([3, 3, 4]);
  const target = rng.pick([3, 4]);
  const { P, W, c, v, fv } = retry(() => {
    const P = unimodular(rng, n, 2, 8);
    const W = intMatrix(rng, target, n, -3, 4);
    if (nonZeroCount(W) < target * n - n) return null;
    const c = intVector(rng, n, -3, 3);
    if (nonZeroCount([c]) < n - 1) return null;
    const v = M.multiplyVector(P, c);
    const fv = M.multiplyVector(W, c);
    if (M.maxAbs(v) > 12 || M.maxAbs(fv) > 30 || M.isZeroVector(fv)) return null;
    return { P, W, c, v, fv };
  }, "ánh xạ tuyến tính từ ảnh của cơ sở");
  const conditions = Array.from({ length: n }, (_, j) => `f${tup(M.column(P, j))} = ${tup(M.column(W, j))}`).join(tex`, \\ `);
  const coef = vars(n, "c");
  const combination = formatTerms(c.map((ci, j) => ({ coef: ci, body: `f(a_${j + 1})` })));

  return {
    stem: `Cho ánh xạ tuyến tính ${m(`f: \\mathbb{R}^${n} \\to \\mathbb{R}^${target}`)} thỏa mãn ${dm(tex`\begin{gathered} ${conditions} \end{gathered}`)} Hãy tính ${m(`f${tup(v)}`)}.`,
    spec: vectorSpec(target),
    answerKey: { subtype: "vector", value: toNums(fv) },
    solution: lines(
      `Đặt ${Array.from({ length: n }, (_, j) => m(`a_${j + 1} = ${tup(M.column(P, j))}`)).join(", ")}. Ma trận có các cột ${m("a_j")} có định thức ${m(num(M.det(P)))} khác 0 nên ${m(`\\{a_j\\}`)} là cơ sở của ${m(`\\mathbb{R}^${n}`)}.`,
      `Viết ${m(`v = ${tup(v)} = ${lin(Array(n).fill(1), coef.map((ci, i) => `${ci}a_${i + 1}`))}`)}:`,
      gaussSolveLines(P, v, c, coef),
      `Do ${m("f")} tuyến tính: ${m(`f(v) = ${combination} = ${tup(fv)}`)}.`,
    ),
    difficulty: 2,
    facts: [
      { kind: "unique-solution", A: P, b: v, x: c },
      { kind: "product", left: W, right: M.columnMatrix(c), result: M.columnMatrix(fv) },
    ],
  };
}

export const dsttIII3 = defineShortAnswer({
  id: "dstt-III.3",
  code: "III.3",
  title: "Nghiệm hệ Cramer, tọa độ vectơ theo cơ sở và ảnh của vectơ",
  topic: "Hệ phương trình – Cơ sở – Ánh xạ tuyến tính",
  difficulty: 2,
  variants: { cramer4, coordinatesInBasis, imageFromBasisImages },
});

// =============================================================================
// Dạng III.4 — [CONDITION] điều kiện tham số, nghiệm phương trình định thức, tập giá trị riêng
// =============================================================================

function conditionDraft(variable: string, clauses: ConditionClause[], combinator: "and" | "or", hint: string) {
  return {
    spec: { subtype: "condition" as const, variable, maxClauses: Math.max(3, clauses.length), hint },
    answerKey: { subtype: "condition" as const, clauses, combinator },
  };
}

const NE_HINT = "Mỗi điều kiện «khác» nhập một dòng (chọn dấu ≠), nối bằng «và».";
const EQ_HINT = "Mỗi giá trị nhập một dòng (chọn dấu =), nối bằng «hoặc»; giá trị không nguyên nhập dạng a/b.";

function uniqueSolutionCondition(rng: Rng): ShortAnswerDraft {
  const { PM, i, j, cof, d0, root } = retry(() => {
    const A0 = intMatrix(rng, 4, 4, -3, 4);
    if (nonZeroCount(A0) < 13) return null;
    const i = rng.int(0, 3);
    const j = rng.int(0, 3);
    A0[i][j] = R(0);
    const cof = M.cofactor(A0, i, j);
    if (cof.isZero()) return null;
    const d0 = M.det(A0);
    const root = d0.neg().div(cof);
    if (root.den > 20 || Math.abs(root.toNumber()) > 20) return null;
    return { PM: paramMatrix(A0, [[i, j]]), i, j, cof, d0, root };
  }, "hệ 4 ẩn chứa tham số");
  const b = intVector(rng, 4, -4, 8);
  const names = vars(4);
  const minor = M.minorMatrix(evalParam(PM, 0), i, j);
  const sign = (i + j) % 2 === 0 ? "" : "-";
  const detPoly: Poly = [cof, d0];
  const probe = root.add(1);

  return {
    stem: `Cho hệ phương trình ${dm(paramSystemTex(PM, b.map(num), names, lam))} Với điều kiện nào của ${m(lam)} thì hệ có nghiệm duy nhất?`,
    ...conditionDraft(lam, [{ op: "!=", value: toNum(root) }], "and", NE_HINT),
    solution: lines(
      `Hệ 4 phương trình 4 ẩn có nghiệm duy nhất khi và chỉ khi ${m(tex`\det A \ne 0`)}, với ${m("A")} là ma trận hệ số.`,
      `Định thức là hàm bậc nhất theo phần tử ${m(lam)} ở hàng ${i + 1}, cột ${j + 1}. Khai triển theo hàng ${i + 1}:`,
      dm(tex`\det A = \lambda \cdot A_{${i + 1}${j + 1}} + \det A\big|_{\lambda = 0}, \qquad A_{${i + 1}${j + 1}} = ${sign}${vmat(minor)} = ${num(cof)}`),
      `Tính trực tiếp ${m(tex`\det A\big|_{\lambda = 0} = ${num(d0)}`)}, nên ${m(tex`\det A = ${polyTex(detPoly, lam)}`)}.`,
      `${m(tex`\det A \ne 0`)} khi và chỉ khi ${m(`\\lambda \\ne ${num(root)}`)}.`,
    ),
    difficulty: 3,
    facts: [
      { kind: "det", A: evalParam(PM, root), value: R(0) },
      { kind: "det", A: evalParam(PM, probe), value: evaluate(detPoly, probe) },
    ],
  };
}

function basisCondition(rng: Rng): ShortAnswerDraft {
  const { PM, p, roots } = retry(() => {
    const A0 = intMatrix(rng, 4, 4, -2, 3);
    if (nonZeroCount(A0) < 12) return null;
    const [r1, r2] = distinctInts(rng, 2, 0, 3);
    const [c1, c2] = distinctInts(rng, 2, 0, 3);
    A0[r1][c1] = R(0);
    A0[r2][c2] = R(0);
    const PM = paramMatrix(A0, [
      [r1, c1],
      [r2, c2],
    ]);
    const p = paramDet(PM);
    if (p.length !== 3) return null;
    const roots = rationalRoots(p);
    if (roots.length !== 2 || roots[0].equals(roots[1])) return null;
    if (!roots.every((r) => r.isInteger() && Math.abs(r.toNumber()) <= 6)) return null;
    return { PM, p, roots };
  }, "hệ 4 vectơ chứa tham số");
  const shown = paramTex(PM, lam);
  const listing = shown.map((r, k) => `a_${k + 1} = (${r.join(", ")})`).join(tex`, \quad `);
  const [r1, r2] = roots;
  const probe = r2.add(1);

  return {
    stem: `Trong không gian tuyến tính ${m("\\mathbb{R}^4")} cho các phần tử ${dm(listing)} Xác định điều kiện của ${m(lam)} sao cho hệ ${m("(a) = \\{a_1, a_2, a_3, a_4\\}")} là cơ sở của ${m("\\mathbb{R}^4")}.`,
    ...conditionDraft(
      lam,
      [
        { op: "!=", value: toNum(r1) },
        { op: "!=", value: toNum(r2) },
      ],
      "and",
      NE_HINT,
    ),
    solution: lines(
      `Bốn vectơ trong ${m("\\mathbb{R}^4")} (không gian 4 chiều) là cơ sở khi và chỉ khi chúng độc lập tuyến tính, tức định thức của ma trận có các hàng ${m("a_1, a_2, a_3, a_4")} khác 0:`,
      dm(`D = ${vmatTex(shown)} = ${polyTex(p, lam)} = ${factoredTex(roots, lam, p[0])}`),
      `${m(tex`D \ne 0`)} khi và chỉ khi ${m(`\\lambda \\ne ${num(r1)}`)} và ${m(`\\lambda \\ne ${num(r2)}`)}, tức ${m(`\\lambda \\notin ${setTex(roots)}`)}.`,
    ),
    difficulty: 3,
    facts: [
      { kind: "det", A: evalParam(PM, r1), value: R(0) },
      { kind: "det", A: evalParam(PM, r2), value: R(0) },
      { kind: "det", A: evalParam(PM, probe), value: evaluate(p, probe) },
    ],
  };
}

function detEquationRoots(rng: Rng): ShortAnswerDraft {
  const n = rng.pick([3, 3, 4]);
  const params = retry(() => {
    const ps = distinctInts(rng, n - 1, -4, 5);
    const s = -ps.reduce((acc, x) => acc + x, 0);
    return ps.includes(s) || Math.abs(s) > 9 ? null : ps;
  }, "tham số phương trình định thức");
  // Hàng i: các phần tử trước đường chéo là params[0..i-1], sau đường chéo là params[i..].
  const base = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (j === i ? 0 : j < i ? params[j] : params[j - 1])),
  );
  const PM = paramMatrix(M.matrix(base), Array.from({ length: n }, (_, k) => [k, k] as [number, number]));
  const sum = params.reduce((acc, x) => acc + x, 0);
  const rootValues = uniqueSorted([-sum, ...params]);
  const shown = vmatTex(paramTex(PM, "x"));
  const xSum = formatTerms([
    { coef: 1, body: "x" },
    { coef: sum, body: "" },
  ]);
  const factors = params.map((a) => tex`\left(${formatTerms([{ coef: 1, body: "x" }, { coef: -a, body: "" }])}\right)`).join("");
  const p = paramDet(PM);
  const probe = rootValues.at(-1)!.add(1);

  return {
    stem: `Tìm tất cả các giá trị của ${m("x")} thỏa mãn phương trình ${dm(`${shown} = 0`)}`,
    ...conditionDraft(
      "x",
      rootValues.map((r) => ({ op: "=" as const, value: toNum(r) })),
      "or",
      EQ_HINT,
    ),
    solution: lines(
      `Tổng các phần tử trên mỗi hàng đều bằng ${m(xSum)}. Cộng tất cả các cột vào cột 1 rồi đưa nhân tử chung ${m(xSum)} ra ngoài (cột 1 trở thành toàn số 1); sau đó lấy ${n === 3 ? "hàng 2 và hàng 3" : "các hàng 2, 3, 4"} trừ đi hàng 1 và khai triển theo cột 1, ta được định thức của một ma trận tam giác dưới với đường chéo ${m(params.map((a) => formatTerms([{ coef: 1, body: "x" }, { coef: -a, body: "" }])).join(", "))}, nên`,
      dm(tex`\det = \left(${xSum}\right)${factors}`),
      `Phương trình tương đương ${m(`x \\in ${setTex(rootValues)}`)}.`,
    ),
    difficulty: 2,
    facts: [
      ...rootValues.map((r): Fact => ({ kind: "det", A: evalParam(PM, r), value: R(0) })),
      { kind: "det", A: evalParam(PM, probe), value: evaluate(p, probe) },
    ],
  };
}

function eigenvalueSet(rng: Rng): ShortAnswerDraft {
  const kind = rng.pick<EigenKind>(["distinct", "distinct", "doubleDiag", "doubleDefective"]);
  const { values, core } = eigenCore(rng, kind, -4, 6);
  const { A, P } = similarTo(rng, core, 9);
  const { line, monic, roots } = charPolyText(A);
  const distinct = uniqueSorted(values);

  return {
    stem: `Tìm tất cả các giá trị riêng của ma trận ${dm(`A = ${pmat(A)}`)}`,
    ...conditionDraft(
      lam,
      distinct.map((r) => ({ op: "=" as const, value: toNum(r) })),
      "or",
      "Mỗi giá trị riêng phân biệt nhập một dòng (chọn dấu =, không lặp lại giá trị bội), nối bằng «hoặc».",
    ),
    solution: lines(
      `Giá trị riêng là nghiệm của phương trình đặc trưng ${m(tex`\det(A - \lambda I) = 0`)}.`,
      `${line}.`,
      `Vậy các giá trị riêng của ${m("A")} là ${m(`\\lambda \\in ${setTex(distinct)}`)}${kind === "distinct" ? "" : ` (trong đó ${m(`\\lambda = ${values[0]}`)} là nghiệm bội 2)`}.`,
    ),
    difficulty: 2,
    facts: [
      { kind: "similar", A, P, D: core },
      { kind: "eigenvalues", A, values: roots },
      { kind: "charpoly", A, monic },
    ],
  };
}

export const dsttIII4 = defineShortAnswer({
  id: "dstt-III.4",
  code: "III.4",
  title: "Điều kiện tham số, tập nghiệm phương trình định thức và tập giá trị riêng",
  topic: "Điều kiện tham số – Giá trị riêng",
  difficulty: 2,
  variants: { uniqueSolutionCondition, basisCondition, detEquationRoots, eigenvalueSet },
});

// =============================================================================
// Dạng III.5 — [PARAMETRIC] nghiệm tổng quát, tập biểu diễn tuyến tính, không gian con
// =============================================================================

interface GeneralSolution {
  point: Vector;
  directions: Vector[];
  text: string;
}

/** Nghiệm tổng quát qua dạng bậc thang rút gọn; ẩn tự do thứ k đặt bằng params[k]. */
function generalSolution(A: Matrix, b: Vector, names: readonly string[], params: readonly string[]): GeneralSolution {
  const n = A[0].length;
  const sol = M.solveLinearSystem(A, b);
  if (sol.kind !== "infinite" || sol.free.length !== params.length) {
    throw new GeneratorError("Hệ không có đúng số ẩn tự do mong muốn");
  }
  const aug = M.augment(A, b);
  const reduced = M.rref(aug, n).matrix;
  const homogeneous = b.every((x) => x.isZero());
  const show = (X: Matrix) => (homogeneous ? pmat(X.map((r) => r.slice(0, n))) : augTex(X, 1));
  const freeLines = sol.free.map((f, k) => m(`${names[f]} = ${params[k]}`));
  const pivotLines = names
    .map((name, idx) => ({ name, idx }))
    .filter(({ idx }) => !sol.free.includes(idx))
    .map(({ name, idx }) =>
      m(
        `${name} = ${formatTerms([
          { coef: sol.particular[idx], body: "" },
          ...sol.basis.map((v, k) => ({ coef: v[idx], body: params[k] })),
        ])}`,
      ),
    );
  const vectorForm = [
    sol.particular.every((x) => x.isZero()) ? "" : colv(sol.particular),
    ...sol.basis.map((v, k) => `${params[k]}${colv(v)}`),
  ]
    .filter(Boolean)
    .join(" + ");
  const text = lines(
    `Biến đổi sơ cấp theo hàng đưa ${homogeneous ? "ma trận hệ số" : "ma trận bổ sung"} về dạng bậc thang rút gọn:`,
    dm(tex`${show(aug)} \longrightarrow ${show(reduced)}`),
    `${m(homogeneous ? `r(A) = ${sol.rank}` : tex`r(A) = r(\bar{A}) = ${sol.rank}`)} nhỏ hơn số ẩn ${n}, nên hệ có vô số nghiệm phụ thuộc ${n - sol.rank} tham số. Đặt ${freeLines.join(", ")} (${m(`${params.join(", ")} \\in \\mathbb{R}`)}), ta được ${pivotLines.join(", ")}.`,
    `Nghiệm tổng quát: ${dm(`X = ${vectorForm}`)}`,
  );
  return { point: sol.particular, directions: sol.basis, text };
}

function parametricDraft(
  variables: readonly string[],
  params: readonly string[],
  g: GeneralSolution,
): Pick<ShortAnswerDraft, "spec" | "answerKey"> {
  return {
    spec: { subtype: "parametric", variables: [...variables], parameters: [...params] },
    answerKey: { subtype: "parametric", point: toNums(g.point), directions: g.directions.map(toNums), mode: "affine" },
  };
}

/** Hệ 3 phương trình, 3 + k ẩn, hạng 3: A = [B | −B·W], X₀ = (p, 0…0), nghiệm dựng ngược. */
function systemWithFree(rng: Rng, free: number): { A: Matrix; b: Vector } {
  return retry(() => {
    const B = unimodular(rng, 3, 3, 12);
    const W = intMatrix(rng, 3, free, -3, 3);
    if (nonZeroCount(W) < 2 * free) return null;
    const extra = M.scale(M.multiply(B, W), -1);
    const A = B.map((r, i) => [...r, ...extra[i]]);
    if (M.maxAbs(A) > 9 || nonZeroCount(A) < A.length * A[0].length - 3) return null;
    const p = intVector(rng, 3, -4, 5);
    if (nonZeroCount([p]) < 2) return null;
    const b = M.multiplyVector(B, p);
    if (M.maxAbs(b) > 25) return null;
    // Trộn thứ tự phương trình cho bớt lộ cấu trúc.
    const order = rng.shuffle([0, 1, 2]);
    return { A: order.map((k) => A[k]), b: order.map((k) => b[k]) };
  }, `hệ có ${free} ẩn tự do`);
}

function oneFreeVariable(rng: Rng): ShortAnswerDraft {
  const { A, b } = systemWithFree(rng, 1);
  const names = vars(4);
  const params = ["t"];
  const g = generalSolution(A, b, names, params);
  return {
    stem: `Cho hệ phương trình ${dm(systemTex(A, b, names))} Hãy đưa ra nghiệm tổng quát của hệ.`,
    ...parametricDraft(names, params, g),
    solution: g.text,
    difficulty: 2,
    facts: [{ kind: "affine", A, b, point: g.point, directions: g.directions }],
  };
}

function twoFreeVariables(rng: Rng): ShortAnswerDraft {
  const { A, b } = systemWithFree(rng, 2);
  const names = vars(5);
  const params = ["t_1", "t_2"];
  const g = generalSolution(A, b, names, params);
  return {
    stem: `Cho hệ phương trình ${dm(systemTex(A, b, names))} Hãy đưa ra nghiệm tổng quát của hệ.`,
    ...parametricDraft(names, params, g),
    solution: g.text,
    difficulty: 3,
    facts: [{ kind: "affine", A, b, point: g.point, directions: g.directions }],
  };
}

function linearRepresentations(rng: Rng): ShortAnswerDraft {
  const { A, x } = retry(() => {
    const B = unimodular(rng, 3, 3, 10);
    const w = intVector(rng, 3, -2, 2);
    if (nonZeroCount([w]) < 2) return null;
    const a4 = M.multiplyVector(B, w);
    const c = intVector(rng, 3, -3, 3);
    if (nonZeroCount([c]) < 2) return null;
    const x = M.multiplyVector(B, c);
    if (M.maxAbs(a4) > 9 || M.maxAbs(x) > 15 || M.isZeroVector(x)) return null;
    return { A: B.map((r, i) => [...r, a4[i]]), x };
  }, "hệ 4 vectơ trong R^3");
  const coef = vars(4, "c");
  const params = ["t"];
  const listing = [0, 1, 2, 3].map((j) => `a_${j + 1} = ${tup(M.column(A, j))}`).join(tex`, \quad `);
  const g = generalSolution(A, x, coef, params);
  return {
    stem: `Trong không gian tuyến tính ${m("\\mathbb{R}^3")} cho hệ ${m("\\{a_1, a_2, a_3, a_4\\}")} với ${dm(listing)} Hãy tìm tất cả các biểu diễn tuyến tính ${m("x = c_1a_1 + c_2a_2 + c_3a_3 + c_4a_4")} của phần tử ${m(`x = ${tup(x)}`)} (nhập bộ hệ số ${m("(c_1, c_2, c_3, c_4)")} dưới dạng tham số).`,
    ...parametricDraft(coef, params, g),
    solution: lines(
      `So sánh từng tọa độ của ${m("x = c_1a_1 + c_2a_2 + c_3a_3 + c_4a_4")} được hệ 3 phương trình 4 ẩn ${m("c_1, \\dots, c_4")} với ma trận hệ số có các cột là ${m("a_1, \\dots, a_4")}:`,
      dm(systemTex(A, x, coef)),
      g.text,
    ),
    difficulty: 3,
    facts: [{ kind: "affine", A, b: x, point: g.point, directions: g.directions }],
  };
}

function subspaceGeneral(rng: Rng): ShortAnswerDraft {
  const equations = rng.pick([1, 2]);
  const A = retry(() => {
    if (equations === 1) {
      const row = intVector(rng, 4, -3, 4);
      if (nonZeroCount([row]) < 3) return null;
      // Hệ số đầu tiên khác 0 (ẩn trụ) bằng ±1 để nghiệm tổng quát nguyên.
      const lead = row.find((x) => !x.isZero());
      return lead && lead.abs().equals(1) ? [row] : null;
    }
    const A = intMatrix(rng, 2, 4, -3, 4);
    if (nonZeroCount(A) < 6 || M.rank(A) < 2) return null;
    const reduced = M.rref(A).matrix;
    return M.isIntegerMatrix(reduced) && M.maxAbs(reduced) <= 6 ? A : null;
  }, "không gian con của R^4");
  const names = vars(4);
  const params = equations === 1 ? ["t_1", "t_2", "t_3"] : ["t_1", "t_2"];
  const zero = [R(0), R(0), R(0), R(0)].slice(0, A.length);
  const g = generalSolution(A, zero, names, params);
  const conditions = A.map((r) => `${lin(r, names)} = 0`).join(tex`, \ `);

  return {
    stem: `Trong ${m("\\mathbb{R}^4")} cho không gian con ${dm(tex`W = \{x = (x_1, x_2, x_3, x_4) \in \mathbb{R}^4 \mid ${conditions}\}`)} Hãy viết dạng tổng quát (theo tham số) của các phần tử thuộc ${m("W")}.`,
    ...parametricDraft(names, params, g),
    solution: lines(
      `${m("W")} là không gian nghiệm của hệ thuần nhất ${m(equations === 1 ? `${conditions}` : tex`\begin{cases} ${A.map((r) => `${lin(r, names)} = 0`).join(tex` \\ `)} \end{cases}`)}.`,
      g.text,
      `Các vectơ ${g.directions.map((v) => m(tup(v))).join(", ")} lập thành một cơ sở của ${m("W")}, ${m(`\\dim W = ${params.length}`)}.`,
    ),
    difficulty: 2,
    facts: [{ kind: "affine", A, b: zero, point: g.point, directions: g.directions }],
  };
}

export const dsttIII5 = defineShortAnswer({
  id: "dstt-III.5",
  code: "III.5",
  title: "Nghiệm tổng quát có ẩn tự do, tập biểu diễn tuyến tính và cơ sở không gian con",
  topic: "Hệ phương trình tuyến tính – Không gian con",
  difficulty: 3,
  variants: { oneFreeVariable, twoFreeVariables, linearRepresentations, subspaceGeneral },
});
