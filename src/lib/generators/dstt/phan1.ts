/**
 * Đại số tuyến tính — PHẦN I: TRẮC NGHIỆM NHIỀU LỰA CHỌN (8 câu, Dạng I.1 → I.8)
 * theo docs/specs/cau_truc_sinh_de_dai_so_tuyen_tinh.md.
 *
 * Nguyên tắc: chọn đáp án "đẹp" trước rồi dựng ngược đề (ma trận det = ±1, nghiệm
 * nguyên, giá trị riêng nguyên...). Phương án nhiễu lấy từ các lỗi sai phổ biến
 * (quên chuyển vị, nhầm dấu, xếp hàng thay vì cột...), kèm phương án dự phòng.
 */
import { formatTerms, monomial, poly as polyTex, powerOf } from "../../math/latexFormat";
import * as M from "../../math/matrix";
import type { Matrix, Vector } from "../../math/matrix";
import { degree, evaluate, rationalRoots } from "../../math/polynomial";
import { Rational, type RationalLike } from "../../math/rational";
import type { Rng } from "../random";
import {
  affineTex,
  defineMcq,
  distinctInts,
  dm,
  eigenPair,
  echelonLine,
  factoredTex,
  intMatrix,
  intVector,
  invertible,
  jordanAAB,
  lin,
  lines,
  m,
  matrixWithRank,
  nonZeroCount,
  nonZeroVector,
  num,
  paramDet,
  paramMatrix,
  paramSystemTex,
  paramTex,
  pmat,
  pmatTex,
  pn,
  retry,
  rowv,
  colv,
  scaledName,
  setTex,
  signedCharPoly,
  similarTo,
  systemTex,
  tex,
  tup,
  unimodular,
  vmat,
  vmatTex,
  withDet,
  type Fact,
  type McqDraft,
} from "./helpers";

const R = (x: RationalLike) => Rational.from(x);
const dotTex = (a: readonly RationalLike[], b: readonly RationalLike[]) =>
  a.map((x, i) => `${pn(x)} \\cdot ${pn(b[i])}`).join(" + ");
const multisetKey = (values: readonly RationalLike[]) =>
  values
    .map(R)
    .sort((a, b) => a.compare(b))
    .map(String)
    .join(",");

/** Lọc các ma trận đường chéo nhiễu: khác multiset đáp án đúng và khác nhau đôi một (theo multiset). */
function diagonalDistractors(correct: Rational[], candidates: Rational[][]): Rational[][] {
  const seen = new Set([multisetKey(correct)]);
  const out: Rational[][] = [];
  for (const c of candidates) {
    const key = multisetKey(c);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}

const diagOption = (values: readonly RationalLike[]) => m(pmat(M.diagonal(values)));

// =============================================================================
// Dạng I.1 — Phép toán ma trận, chuyển vị và lũy thừa Aⁿ
// =============================================================================

function rank1Power(rng: Rng): McqDraft {
  const t = rng.pick([2, -2, 3, -3, 4, -4]);
  const n = rng.pick([2, 3]);
  const { u, v, A } = retry(() => {
    const u = nonZeroVector(rng, n, -2, 2);
    const v = nonZeroVector(rng, n, -2, 2);
    if (!M.dot(v, u).equals(t)) return null;
    const A = M.multiply(M.columnMatrix(u), [v]);
    return nonZeroCount(A) >= n + 1 ? { u, v, A } : null;
  }, "ma trận hạng 1");
  const A2 = M.multiply(A, A);
  const form = (base: number, exp: string, tail = "A") => m(`A^n = ${powerOf(base, exp)}${tail}`);

  return {
    stem: `Xét ma trận ${dm(`A = ${pmat(A)}`)} Biểu thức tổng quát của ${m("A^n")} (với ${m(tex`n \ge 1`)}) là:`,
    correct: form(t, "n-1"),
    distractors: [
      form(t, "n"),
      m(`A^n = ${formatTerms([{ coef: t, body: "A" }])}`),
      form(-t, "n-1"),
      form(t, "n-1", "I"),
      "Không có phương án nào ở trên đúng.",
    ],
    solution: lines(
      `Nhận xét ${m(`A = ${colv(u)}${rowv(v)} = uv^T`)} là ma trận hạng 1, với ${m(`u = ${tup(u)}`)}, ${m(`v = ${tup(v)}`)}.`,
      `Do đó ${m(tex`A^2 = u\left(v^Tu\right)v^T = \left(v^Tu\right)A`)}, trong đó ${m(`v^Tu = ${dotTex(v, u)} = ${t}`)} (chính là vết ${m(tex`\operatorname{tr}A = ${t}`)}).`,
      `Kiểm tra trực tiếp: ${m(`A^2 = ${pmat(A2)} = ${formatTerms([{ coef: t, body: "A" }])}`)}.`,
      `Quy nạp: nếu ${m(`A^k = ${powerOf(t, "k-1")}A`)} thì ${m(`A^{k+1} = ${powerOf(t, "k-1")}A^2 = ${powerOf(t, "k")}A`)}. Vậy ${m(`A^n = ${powerOf(t, "n-1")}A`)}.`,
    ),
    facts: [{ kind: "product", left: A, right: A, result: M.scale(A, t) }],
  };
}

function jordanPower(rng: Rng): McqDraft {
  const lam = rng.pick([-4, -3, -2, -1, 2, 3, 4]);
  const n = rng.pick([3, 4, 5]);
  const J = M.matrix([
    [lam, 1, 0],
    [0, lam, 1],
    [0, 0, lam],
  ]);
  const P = M.power(J, n);
  const L = R(lam);
  const c2 = (n * (n - 1)) / 2;
  const tri = (a: RationalLike, b: RationalLike, c: RationalLike) =>
    M.matrix([
      [a, b, c],
      [0, a, b],
      [0, 0, a],
    ]);
  const N = M.sub(J, M.scale(M.identity(3), lam));
  const opt = (X: Matrix) => m(`A^${n} = ${pmat(X)}`);

  return {
    stem: `Cho ma trận ${dm(`A = ${pmat(J)}`)} Ma trận ${m(`A^${n}`)} là:`,
    correct: opt(P),
    distractors: [
      opt(tri(L.pow(n), L.pow(n - 1).mul(n), L.pow(n - 2))),
      opt(tri(L.pow(n), L.pow(n - 1), L.pow(n - 2))),
      opt(tri(L.pow(n), 1, 0)),
      opt(tri(L.pow(n), L.pow(n - 1).mul(n), L.pow(n - 2).mul(n))),
      opt(tri(L.pow(n), n, c2)),
      opt(tri(L.pow(n), L.pow(n - 1).mul(n), 0)),
    ],
    solution: lines(
      `Viết ${m(`A = ${formatTerms([{ coef: lam, body: "I" }, { coef: 1, body: "N" }])}`)} với ${m(`N = ${pmat(N)}`)}, ${m(`N^2 = ${pmat(M.multiply(N, N))}`)} và ${m("N^3 = 0")}.`,
      `Vì ${m("I")} giao hoán với ${m("N")} nên áp dụng khai triển nhị thức: ${m(tex`A^${n} = \lambda^${n}I + ${n}${monomial(tex`\lambda`, n - 1)} N + ${c2}${monomial(tex`\lambda`, n - 2)} N^2`)} với ${m(`\\lambda = ${lam}`)}.`,
      `Ta có ${m(tex`\lambda^${n} = ${num(L.pow(n))}`)}, ${m(tex`${n}${monomial(tex`\lambda`, n - 1)} = ${num(L.pow(n - 1).mul(n))}`)}, ${m(tex`${c2}${monomial(tex`\lambda`, n - 2)} = ${num(L.pow(n - 2).mul(c2))}`)}.`,
      `Vậy ${m(`A^${n} = ${pmat(P)}`)}.`,
    ),
    facts: [{ kind: "product", left: M.power(J, n - 1), right: J, result: P }],
  };
}

function transposeProduct(rng: Rng): McqDraft {
  const { A, B, X } = retry(() => {
    const A = intMatrix(rng, 2, 3, -3, 4);
    const B = intMatrix(rng, 2, 3, -3, 4);
    if (nonZeroCount(A) < 5 || nonZeroCount(B) < 5) return null;
    const X = M.multiply(A, M.transpose(B));
    return M.isSymmetric(X) ? null : { A, B, X };
  }, "cặp ma trận 2×3");
  const Bt = M.transpose(B);
  const bumped = X.map((r, i) => r.map((x, j) => (i === 0 && j === 1 ? x.add(1) : x)));

  return {
    stem: `Cho ${m(`A = ${pmat(A)}`)} và ${m(`B = ${pmat(B)}`)}. Ma trận ${m("AB^T")} là:`,
    correct: m(pmat(X)),
    distractors: [
      m(pmat(M.transpose(X))),
      m(pmat(M.multiply(M.transpose(A), B))),
      `Không tồn tại vì ${m("A")} và ${m("B^T")} không nhân được với nhau.`,
      m(pmat(bumped)),
      m(pmat(M.scale(X, -1))),
    ],
    solution: lines(
      `${m("A")} có cỡ ${m(tex`2 \times 3`)}, ${m(`B^T = ${pmat(Bt)}`)} có cỡ ${m(tex`3 \times 2`)} nên ${m("AB^T")} tồn tại và có cỡ ${m(tex`2 \times 2`)}.`,
      `Phần tử ${m("(AB^T)_{ij}")} bằng tích vô hướng của hàng ${m("i")} của ${m("A")} với hàng ${m("j")} của ${m("B")}:`,
      [0, 1]
        .flatMap((i) => [0, 1].map((j) => m(`(AB^T)_{${i + 1}${j + 1}} = ${dotTex(A[i], B[j])} = ${num(X[i][j])}`)))
        .join("; "),
      `Vậy ${m(`AB^T = ${pmat(X)}`)}.`,
    ),
    facts: [{ kind: "product", left: A, right: Bt, result: X }],
  };
}

function transposeExpression(rng: Rng): McqDraft {
  const p = rng.pick([2, 3, -1, -2]);
  const q = rng.pick([2, 1, -1, 3]);
  const { A, B, C } = retry(() => {
    const A = intMatrix(rng, 2, 2, -3, 3);
    const B = intMatrix(rng, 2, 2, -3, 3);
    const C = intMatrix(rng, 2, 2, -3, 3);
    if ([A, B, C].some((X) => nonZeroCount(X) < 3)) return null;
    if (M.equals(M.multiply(A, B), M.multiply(B, A)) || M.isSymmetric(C)) return null;
    return { A, B, C };
  }, "bộ ba ma trận 2×2");
  const T = M.transpose;
  const AtBt = M.multiply(T(A), T(B));
  const result = M.add(M.scale(AtBt, p), M.scale(T(C), q));
  const expr = formatTerms([
    { coef: p, body: "A^TB^T" },
    { coef: q, body: "C^T" },
  ]);
  const combo = (X: Matrix, Y: Matrix, a: number, b: number) => m(pmat(M.add(M.scale(X, a), M.scale(Y, b))));

  return {
    stem: `Cho các ma trận ${m(`A = ${pmat(A)}`)}, ${m(`B = ${pmat(B)}`)} và ${m(`C = ${pmat(C)}`)}. Ma trận ${m(`X = ${expr}`)} là:`,
    correct: m(pmat(result)),
    distractors: [
      combo(T(M.multiply(A, B)), T(C), p, q),
      combo(AtBt, C, p, q),
      combo(M.multiply(A, B), C, p, q),
      combo(AtBt, T(C), 1, q),
      combo(AtBt, T(C), p, -q),
    ],
    solution: lines(
      `Ta có ${m(`A^T = ${pmat(T(A))}`)}, ${m(`B^T = ${pmat(T(B))}`)}, ${m(`C^T = ${pmat(T(C))}`)}.`,
      `${m(`A^TB^T = ${pmat(AtBt)}`)} (lưu ý ${m("A^TB^T = (BA)^T")}, khác ${m("(AB)^T = B^TA^T")}).`,
      `Vậy ${m(`X = ${formatTerms([{ coef: p, body: pmat(AtBt) }, { coef: q, body: pmat(T(C)) }])} = ${pmat(result)}`)}.`,
    ),
    facts: [{ kind: "product", left: T(A), right: T(B), result: AtBt }],
  };
}

export const dsttI1 = defineMcq({
  id: "dstt-I.1",
  code: "I.1",
  title: "Phép toán ma trận, chuyển vị và lũy thừa ma trận",
  topic: "Ma trận và các phép toán",
  difficulty: 2,
  levels: { transposeProduct: 1, rank1Power: 2, transposeExpression: 2, jordanPower: 3 },
  variants: { rank1Power, jordanPower, transposeProduct, transposeExpression },
});

// =============================================================================
// Dạng I.2 — Tính định thức và giải phương trình định thức
// =============================================================================

function symmetricDetEquation(rng: Rng): McqDraft {
  const a = rng.int(-3, 3);
  const b = rng.nonZero(-3, 3);
  const d = affineTex(1, -a, "x");
  const at = (x: RationalLike) =>
    M.matrix([
      [R(x).sub(a), b, b],
      [b, R(x).sub(a), b],
      [b, b, R(x).sub(a)],
    ]);
  const r1 = a + b;
  const r2 = a - 2 * b;
  const rows = [
    [d, String(b), String(b)],
    [String(b), d, String(b)],
    [String(b), String(b), d],
  ];
  const sum = affineTex(1, -a + 2 * b, "x");
  const diff = affineTex(1, -(a + b), "x");
  const set = (vals: number[]) => m(`x \\in ${setTex(vals)}`);

  return {
    stem: `Tập nghiệm của phương trình ${dm(`${vmatTex(rows)} = 0`)} là:`,
    correct: set([r1, r2]),
    distractors: [
      set([a - b, a + 2 * b]),
      set([-r1, -r2]),
      set([r1, a + 2 * b]),
      set([a - b, r2]),
      set([r1]),
      set([r2]),
      set([a, a + 3 * b]),
    ],
    solution: lines(
      `Cộng cột 2 và cột 3 vào cột 1: mọi phần tử của cột 1 trở thành ${m(sum)}. Đưa nhân tử chung ra ngoài:`,
      dm(
        `D = \\left(${sum}\\right)${vmatTex([
          ["1", String(b), String(b)],
          ["1", d, String(b)],
          ["1", String(b), d],
        ])}`,
      ),
      `Lấy hàng 2 và hàng 3 trừ đi hàng 1:`,
      dm(
        `D = \\left(${sum}\\right)${vmatTex([
          ["1", String(b), String(b)],
          ["0", diff, "0"],
          ["0", "0", diff],
        ])} = \\left(${sum}\\right)\\left(${diff}\\right)^2`,
      ),
      `Do đó ${m("D = 0")} khi ${m(`x = ${r2}`)} hoặc ${m(`x = ${r1}`)} (nghiệm kép). Tập nghiệm là ${m(setTex([r1, r2]))}.`,
    ),
    facts: [
      { kind: "det", A: at(r1), value: R(0) },
      { kind: "det", A: at(r2), value: R(0) },
      { kind: "det", A: at(r1 + 1), value: R(r1 + 1 - r2) },
    ],
  };
}

function vandermondeEquation(rng: Rng): McqDraft {
  const [p, q] = retry(() => {
    const [p, q] = distinctInts(rng, 2, -4, 5, [0]);
    return Math.abs(p) === Math.abs(q) ? null : [p, q];
  }, "cặp nút Vandermonde");
  const byRows = rng.bool();
  const rowsAt = (x: string, x2: string) => {
    const base = [
      ["1", "1", "1"],
      [x, String(p), String(q)],
      [x2, String(p * p), String(q * q)],
    ];
    return byRows ? base : base[0].map((_, j) => base.map((r) => r[j]));
  };
  const numeric = (x: number) => M.matrix(rowsAt(String(x), String(x * x)).map((r) => r.map(Number)));
  const set = (vals: number[]) => m(`x \\in ${setTex(vals)}`);

  return {
    stem: `Tập nghiệm của phương trình ${dm(`${vmatTex(rowsAt("x", "x^2"))} = 0`)} là:`,
    correct: set([p, q]),
    distractors: [set([-p, -q]), set([-p, q]), set([p, -q]), set([0, p]), set([0, q]), set([p + q])],
    solution: lines(
      `Đây là định thức Vandermonde với các nút ${m("x")}, ${m(String(p))}, ${m(String(q))}:`,
      dm(`D = \\left(${num(p)} - x\\right)\\left(${num(q)} - x\\right)\\left(${num(q)} - ${pn(p)}\\right) = ${q - p}\\left(${num(p)} - x\\right)\\left(${num(q)} - x\\right)`),
      `(Có thể thấy trực tiếp: khi ${m(`x = ${p}`)} hoặc ${m(`x = ${q}`)} định thức có hai ${byRows ? "cột" : "hàng"} bằng nhau nên bằng 0.)`,
      `Vì ${m(`${q - p} \\ne 0`)} nên ${m("D = 0")} khi và chỉ khi ${m(`x = ${p}`)} hoặc ${m(`x = ${q}`)}. Tập nghiệm là ${m(setTex([p, q]))}.`,
    ),
    facts: [
      { kind: "det", A: numeric(p), value: R(0) },
      { kind: "det", A: numeric(q), value: R(0) },
      { kind: "det", A: numeric(0), value: R(p * q * (q - p)) },
    ],
  };
}

/** Các giá trị sai phổ biến khi tính định thức cấp 3. */
function wrongDets(A: Matrix): Rational[] {
  const minors = [0, 1, 2].map((j) => M.det(M.minorMatrix(A, 0, j)));
  const allPlus = minors.reduce((s, mj, j) => s.add(A[0][j].mul(mj)), R(0));
  const diag = (i: number, sign: 1 | -1) =>
    [0, 1, 2].reduce((p, k) => p.mul(A[k][(i + sign * k + 3) % 3]), R(1));
  const sarrusPlus = [0, 1, 2].reduce((s, i) => s.add(diag(i, 1)).add(diag(i, -1)), R(0));
  const mainDiag = A[0][0].mul(A[1][1]).mul(A[2][2]);
  return [allPlus, sarrusPlus, mainDiag];
}

function detExpansionSolution(A: Matrix): string {
  const minors = [0, 1, 2].map((j) => M.minorMatrix(A, 0, j));
  const values = minors.map((X) => M.det(X));
  const signs = ["", " - ", " + "];
  const expansion = [0, 1, 2].map((j) => `${signs[j]}${pn(A[0][j])}${vmat(minors[j])}`).join("");
  const numeric = [0, 1, 2].map((j) => `${signs[j]}${pn(A[0][j])} \\cdot ${pn(values[j])}`).join("");
  return lines(
    `Khai triển theo hàng 1:`,
    dm(`\\det A = ${expansion}`),
    dm(`= ${numeric} = ${num(M.det(A))}`),
  );
}

function detValue(rng: Rng): McqDraft {
  const A = retry(() => {
    const A = intMatrix(rng, 3, 3, -3, 4);
    if (nonZeroCount(A) < 7) return null;
    const d = Math.abs(M.det(A).toNumber());
    return d !== 0 && d <= 80 ? A : null;
  }, "ma trận cấp 3");
  const D = M.det(A);
  const [allPlus, sarrusPlus, mainDiag] = wrongDets(A);
  const opt = (v: Rational) => m(num(v));
  return {
    stem: `Định thức của ma trận ${dm(`A = ${pmat(A)}`)} bằng`,
    correct: opt(D),
    distractors: [allPlus, D.neg(), sarrusPlus, mainDiag, D.add(2), D.sub(2), D.add(1)].map(opt),
    solution: lines(detExpansionSolution(A), `Vậy ${m(`\\det A = ${num(D)}`)}.`),
    facts: [{ kind: "det", A, value: D }],
  };
}

function arithmeticRowsDet(rng: Rng): McqDraft {
  const { A, r1, d } = retry(() => {
    const r1 = intVector(rng, 3, -3, 5);
    const d = nonZeroVector(rng, 3, -3, 3);
    if (M.rank([r1, d]) < 2) return null;
    const A = [r1, M.vectorAdd(r1, d), M.vectorAdd(r1, M.vectorScale(d, 2))];
    return nonZeroCount(A) >= 7 && M.maxAbs(A) <= 12 ? { A, r1, d } : null;
  }, "ma trận có các hàng lập cấp số cộng");
  const byColumns = rng.bool();
  const shown = byColumns ? M.transpose(A) : A;
  const word = byColumns ? "cột" : "hàng";
  const [allPlus, sarrusPlus, mainDiag] = wrongDets(shown);
  const opt = (v: RationalLike) => m(num(v));
  return {
    stem: `Định thức của ma trận ${dm(`A = ${pmat(shown)}`)} bằng`,
    correct: opt(0),
    distractors: [allPlus, sarrusPlus, mainDiag, R(1), R(-1), R(2)].map(opt),
    solution: lines(
      `Gọi ${m("v_1, v_2, v_3")} là ba ${word} của ${m("A")}. Ta có ${m(`v_2 - v_1 = v_3 - v_2 = ${tup(d)}`)}, tức ba ${word} lập thành cấp số cộng với ${m(`v_1 = ${tup(r1)}`)}.`,
      `Suy ra ${m("v_1 - 2v_2 + v_3 = 0")}: các ${word} phụ thuộc tuyến tính. Thực hiện phép biến đổi ${m("v_3 \\to v_3 - 2v_2 + v_1")} (không đổi định thức) được một ${word} toàn số 0.`,
      `Vậy ${m("\\det A = 0")}.`,
    ),
    facts: [{ kind: "det", A: shown, value: R(0) }],
  };
}

export const dsttI2 = defineMcq({
  id: "dstt-I.2",
  code: "I.2",
  title: "Tính định thức và giải phương trình định thức",
  topic: "Định thức",
  difficulty: 2,
  levels: { detValue: 1, arithmeticRowsDet: 2, vandermondeEquation: 2, symmetricDetEquation: 3 },
  variants: { symmetricDetEquation, vandermondeEquation, detValue, arithmeticRowsDet },
});

// =============================================================================
// Dạng I.3 — Ma trận nghịch đảo, điều kiện khả nghịch và hạng ma trận
// =============================================================================

function inverseEntry(rng: Rng): McqDraft {
  const A = withDet(rng, 3, [1, -1, 2, -2, 5, -5, 10, -10], -3, 3);
  const k = M.det(A);
  const adj = M.adjugate(A);
  const offDiagonal: [number, number][] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) offDiagonal.push([i, j]);
  const good = offDiagonal.filter(([i, j]) => !adj[i][j].equals(adj[j][i]) && !adj[i][j].isZero());
  const [i, j] = rng.pick(good.length > 0 ? good : offDiagonal);
  const alpha = adj[i][j];
  const grid = adj.map((r, a) => r.map((x, b) => (a === i && b === j ? tex`\alpha` : num(x))));
  const label = scaledName(k, "B");
  const opt = (v: Rational) => m(num(v));
  const minor = M.minorMatrix(A, j, i);

  return {
    stem: `Cho ${m(`A = ${pmat(A)}`)} và ${m(`${label} = ${pmatTex(grid)}`)}. Nếu ${m("B")} là ma trận nghịch đảo của ${m("A")} thì ${m(tex`\alpha`)} bằng`,
    correct: opt(alpha),
    distractors: [adj[j][i], alpha.neg(), alpha.add(1), alpha.sub(1), alpha.add(2), alpha.sub(2)].map(opt),
    solution: lines(
      `Ta có ${m(`\\det A = ${num(k)}`)}, nên ${m(`${label} = ${scaledName(k, "A^{-1}")} = \\operatorname{adj}(A)`)}, với ${m("\\operatorname{adj}(A)")} có phần tử hàng ${m("i")}, cột ${m("j")} là phần bù đại số ${m("A_{ji}")}.`,
      `Phần tử ${m(tex`\alpha`)} nằm ở hàng ${i + 1}, cột ${j + 1} nên`,
      dm(tex`\alpha = A_{${j + 1}${i + 1}} = (-1)^{${i + j + 2}}${vmat(minor)} = ${num(alpha)}`),
      `Lưu ý: không nhầm với ${m(`A_{${i + 1}${j + 1}} = ${num(adj[j][i])}`)} (quên chuyển vị khi lập ma trận phụ hợp).`,
    ),
    facts: [{ kind: "inverse", A, inverse: M.scale(adj, k.inv()) }],
  };
}

function rankOfMatrix(rng: Rng): McqDraft {
  const r = rng.pick([2, 3, 3, 4]);
  const A = matrixWithRank(rng, 4, 5, r, 10);
  return {
    stem: `Hạng của ma trận ${dm(`A = ${pmat(A)}`)} là`,
    correct: m(String(r)),
    distractors: [1, 2, 3, 4].map((x) => m(String(x))),
    solution: lines(
      `Biến đổi sơ cấp theo hàng đưa ${m("A")} về dạng bậc thang:`,
      echelonLine(A),
      `Ma trận bậc thang có ${r} hàng khác 0 nên ${m(`r(A) = ${r}`)}.`,
    ),
    facts: [{ kind: "rank", A, value: r }],
  };
}

function invertibleCondition(rng: Rng): McqDraft {
  const { PM, p, roots } = retry(() => {
    const [d1, d2] = distinctInts(rng, 2, 0, 2);
    const A0 = intMatrix(rng, 3, 3, -3, 3);
    if (nonZeroCount(A0) < 6) return null;
    const PM = paramMatrix(A0, [
      [d1, d1],
      [d2, d2],
    ]);
    const p = paramDet(PM);
    if (degree(p) !== 2) return null;
    const roots = rationalRoots(p);
    if (roots.length !== 2 || roots[0].equals(roots[1])) return null;
    if (!roots.every((r) => r.isInteger() && Math.abs(r.toNumber()) <= 6)) return null;
    return { PM, p, roots };
  }, "ma trận chứa tham số có det bậc hai");
  const [r1, r2] = roots.map((r) => r.toNumber());
  const notIn = (vals: number[]) => m(`x \\notin ${setTex(vals)}`);

  return {
    stem: `Cho ma trận ${dm(`A = ${pmatTex(paramTex(PM, "x"))}`)} Ma trận ${m("A")} khả nghịch khi và chỉ khi`,
    correct: notIn([r1, r2]),
    distractors: [
      m(`x \\in ${setTex([r1, r2])}`),
      notIn([-r1, -r2]),
      m(`x \\ne ${r1}`),
      m(`x \\ne ${r2}`),
      notIn([r1, -r2]),
      notIn([-r1, r2]),
    ],
    solution: lines(
      `${m("A")} khả nghịch khi và chỉ khi ${m("\\det A \\ne 0")}. Khai triển định thức:`,
      dm(`\\det A = ${vmatTex(paramTex(PM, "x"))} = ${polyTex(p, "x")} = ${factoredTex(roots, "x", p[0])}`),
      `Do đó ${m("\\det A \\ne 0")} khi và chỉ khi ${m(`x \\ne ${r1}`)} và ${m(`x \\ne ${r2}`)}, tức ${m(`x \\notin ${setTex([r1, r2])}`)}.`,
    ),
    facts: [
      { kind: "det", A: M.matrix(PM.map((r) => r.map((e) => e.c * r1 + e.k))), value: R(0) },
      { kind: "det", A: M.matrix(PM.map((r) => r.map((e) => e.c * r2 + e.k))), value: R(0) },
      { kind: "det", A: M.matrix(PM.map((r) => r.map((e) => e.c * 7 + e.k))), value: evaluate(p, 7) },
    ],
  };
}

export const dsttI3 = defineMcq({
  id: "dstt-I.3",
  code: "I.3",
  title: "Ma trận nghịch đảo, điều kiện khả nghịch và hạng ma trận",
  topic: "Ma trận nghịch đảo – Hạng ma trận",
  difficulty: 2,
  levels: { rankOfMatrix: 1, inverseEntry: 2, invertibleCondition: 2 },
  variants: { inverseEntry, rankOfMatrix, invertibleCondition },
});

// =============================================================================
// Dạng I.4 — Biện luận số nghiệm của hệ phương trình tuyến tính
// =============================================================================

const XYZ3 = ["x", "y", "z"];

function infiniteOrNone(rng: Rng): McqDraft {
  const s = retry(() => {
    const h1 = intVector(rng, 3, -3, 5);
    const h2 = intVector(rng, 3, -3, 5);
    if (nonZeroCount([h1, h2]) < 5 || M.rank([h1, h2]) < 2) return null;
    const p = rng.pick([1, 2, -1, 3]);
    const q = rng.pick([1, 2, -1, 3]);
    const h3 = M.vectorAdd(M.vectorScale(h1, p), M.vectorScale(h2, q));
    if (M.maxAbs(h3) > 15 || nonZeroCount([h3]) < 2) return null;
    const b1 = rng.int(-5, 12);
    const b2 = rng.int(-5, 12);
    const target = p * b1 + q * b2;
    const lam0 = rng.int(-4, 6);
    const c = rng.pick([1, 2, 3, 4, 5, -1, -2]);
    const d = target - c * lam0;
    if (Math.abs(d) > 30) return null;
    return { h1, h2, h3, p, q, b1, b2, target, lam0, c, d };
  }, "hệ có hàng phụ thuộc");
  const { h1, h2, h3, p, q, b1, b2, target, lam0, c, d } = s;
  const A = [h1, h2, h3];
  const b3 = affineTex(c, d, tex`\lambda`);
  const ask = rng.pick(["infinite", "none"] as const);
  const wrong = [(p * b1 - q * b2 - d) / c, (q * b1 + p * b2 - d) / c, -lam0, lam0 + 1, lam0 - 1, lam0 + 2].filter(
    (v) => Number.isInteger(v) && v !== lam0,
  );
  const aug = (lam: number) => M.augment(A, [R(b1), R(b2), R(c * lam + d)]);
  const elim = formatTerms([
    { coef: 1, body: "R_3" },
    { coef: -p, body: "R_1" },
    { coef: -q, body: "R_2" },
  ]);

  const correct = ask === "infinite" ? m(`\\lambda = ${lam0}`) : m(`\\lambda \\ne ${lam0}`);
  const distractors =
    ask === "infinite"
      ? wrong.map((v) => m(`\\lambda = ${v}`))
      : [
          m(`\\lambda = ${lam0}`),
          ...wrong.map((v) => m(`\\lambda \\ne ${v}`)),
          `Không có giá trị nào của ${m(tex`\lambda`)}.`,
        ];

  return {
    stem: `Xét hệ phương trình ${dm(systemTex(A, [R(b1), R(b2), b3], XYZ3))} ${ask === "infinite" ? `Giá trị của ${m(tex`\lambda`)} để hệ có vô số nghiệm là` : `Điều kiện của ${m(tex`\lambda`)} để hệ vô nghiệm là`}`,
    correct,
    distractors,
    solution: lines(
      `Gọi ${m("h_1, h_2, h_3")} là các hàng hệ số. Ta thấy ${m(`h_3 = ${tup(h3)} = ${lin([p, q], ["h_1", "h_2"])}`)}, nên ${m("\\det A = 0")} và ${m("r(A) = 2")}.`,
      `Trên ma trận bổ sung, thực hiện ${m(`R_3 \\to ${elim}`)}: hàng cuối trở thành ${m(tex`\left[\,0 \quad 0 \quad 0 \mid ${affineTex(c, d - target, tex`\lambda`)}\,\right]`)} (vì ${m(`${lin([p, q], ["b_1", "b_2"])} = ${target}`)}).`,
      `• Nếu ${m(`\\lambda = ${lam0}`)}: hàng cuối bằng 0, ${m("r(\\bar{A}) = r(A) = 2 < 3")} nên hệ có vô số nghiệm.`,
      `• Nếu ${m(`\\lambda \\ne ${lam0}`)}: ${m("r(\\bar{A}) = 3 > r(A)")} nên hệ vô nghiệm.`,
      `Vậy hệ ${ask === "infinite" ? `có vô số nghiệm khi và chỉ khi ${m(`\\lambda = ${lam0}`)}` : `vô nghiệm khi và chỉ khi ${m(`\\lambda \\ne ${lam0}`)}`}.`,
    ),
    facts: [
      { kind: "rank", A, value: 2 },
      { kind: "rank", A: aug(lam0), value: 2 },
      { kind: "rank", A: aug(lam0 + 1), value: 3 },
    ],
  };
}

function homogeneousNontrivial(rng: Rng): McqDraft {
  const { PM, p, lam0, i, j, A0 } = retry(() => {
    const A0 = intMatrix(rng, 3, 3, -3, 4);
    const i = rng.int(0, 2);
    const j = rng.int(0, 2);
    A0[i][j] = R(0);
    if (nonZeroCount(A0) < 7) return null;
    const PM = paramMatrix(A0, [[i, j]]);
    const p = paramDet(PM);
    if (degree(p) !== 1) return null;
    const root = p[1].neg().div(p[0]);
    if (!root.isInteger() || root.isZero() || Math.abs(root.toNumber()) > 6) return null;
    return { PM, p, lam0: root.toNumber(), i, j, A0 };
  }, "hệ thuần nhất chứa tham số");
  const lamTex = tex`\lambda`;
  const at = (v: number) => M.matrix(PM.map((r) => r.map((e) => e.c * v + e.k)));

  return {
    stem: `Hệ phương trình thuần nhất ${dm(paramSystemTex(PM, ["0", "0", "0"], XYZ3, lamTex))} có nghiệm không tầm thường khi và chỉ khi`,
    correct: m(`\\lambda = ${lam0}`),
    distractors: [
      m(`\\lambda = ${-lam0}`),
      m(`\\lambda \\ne ${lam0}`),
      m(`\\lambda = ${lam0 + 1}`),
      m(`\\lambda = ${lam0 - 1}`),
      `Hệ có nghiệm không tầm thường với mọi ${m(lamTex)}.`,
    ],
    solution: lines(
      `Hệ thuần nhất vuông có nghiệm không tầm thường khi và chỉ khi định thức ma trận hệ số bằng 0.`,
      `Khai triển theo hàng ${i + 1} (hàng chứa ${m(lamTex)}): hệ số của ${m(lamTex)} là phần bù đại số ${m(`A_{${i + 1}${j + 1}} = ${num(M.cofactor(A0, i, j))}`)}, do đó`,
      dm(`\\det A = ${vmatTex(paramTex(PM, lamTex))} = ${polyTex(p, lamTex)}`),
      `${m("\\det A = 0")} khi và chỉ khi ${m(`\\lambda = ${lam0}`)}.`,
    ),
    facts: [
      { kind: "det", A: at(lam0), value: R(0) },
      { kind: "rank", A: at(lam0), value: 2 },
    ],
  };
}

const COUNT_OPTIONS = {
  unique: "Hệ có nghiệm duy nhất.",
  none: "Hệ vô nghiệm.",
  one: "Hệ có vô số nghiệm, phụ thuộc 1 tham số.",
  two: "Hệ có vô số nghiệm, phụ thuộc 2 tham số.",
} as const;

function solutionCount(rng: Rng): McqDraft {
  const kind = rng.pick(["unique", "none", "one", "two"] as const);
  const x0 = intVector(rng, 3, -3, 3);
  let A: Matrix;
  if (kind === "unique") A = invertible(rng, 3, -3, 4, 40);
  else if (kind === "two") {
    A = retry(() => {
      const h = nonZeroVector(rng, 3, -3, 4);
      if (nonZeroCount([h]) < 2) return null;
      const rows = [1, rng.pick([2, -1, -2, 3]), rng.pick([2, -1, 3, -3])].map((k) => M.vectorScale(h, k));
      return M.maxAbs(rows) <= 12 ? rng.shuffle(rows) : null;
    }, "ma trận hạng 1");
  } else A = matrixWithRank(rng, 3, 3, 2, 12);
  const consistent = M.multiplyVector(A, x0);
  // Hệ vô nghiệm: lệch vế phải một lượng δ ở một phương trình sao cho b ∉ Im(A).
  const b =
    kind === "none"
      ? retry(() => {
          const k = rng.int(0, 2);
          const shifted = consistent.map((x, i) => (i === k ? x.add(rng.nonZero(-3, 3)) : x));
          return M.rank(M.augment(A, shifted)) === 3 ? shifted : null;
        }, "vế phải làm hệ vô nghiệm")
      : consistent;
  const aug = M.augment(A, b);
  const rA = M.rank(A);
  const rAug = M.rank(aug);
  const conclusion = {
    unique: `${m(`r(A) = r(\\bar{A}) = 3`)} bằng số ẩn nên hệ có nghiệm duy nhất.`,
    none: `${m(`r(A) = ${rA} < r(\\bar{A}) = ${rAug}`)} nên hệ vô nghiệm (định lý Kronecker–Capelli).`,
    one: `${m(`r(A) = r(\\bar{A}) = 2 < 3`)} nên hệ có vô số nghiệm, số ẩn tự do là ${m("3 - 2 = 1")}.`,
    two: `${m(`r(A) = r(\\bar{A}) = 1 < 3`)} nên hệ có vô số nghiệm, số ẩn tự do là ${m("3 - 1 = 2")}.`,
  }[kind];

  return {
    stem: `Xét hệ phương trình ${dm(systemTex(A, b, XYZ3))} Khẳng định nào sau đây đúng?`,
    correct: COUNT_OPTIONS[kind],
    distractors: Object.values(COUNT_OPTIONS),
    solution: lines(
      `Biến đổi sơ cấp ma trận bổ sung ${m("\\bar{A} = [A \\mid b]")} về dạng bậc thang:`,
      echelonLine(aug, 1),
      `Suy ra ${m(`r(A) = ${rA}`)}, ${m(`r(\\bar{A}) = ${rAug}`)}. ${conclusion}`,
    ),
    facts: [
      { kind: "rank", A, value: rA },
      { kind: "rank", A: aug, value: rAug },
    ],
  };
}

export const dsttI4 = defineMcq({
  id: "dstt-I.4",
  code: "I.4",
  title: "Biện luận số nghiệm của hệ phương trình tuyến tính",
  topic: "Hệ phương trình tuyến tính",
  difficulty: 2,
  levels: { solutionCount: 1, homogeneousNontrivial: 2, infiniteOrNone: 3 },
  variants: { infiniteOrNone, homogeneousNontrivial, solutionCount },
});

// =============================================================================
// Dạng I.5 — Độc lập tuyến tính, cơ sở, tọa độ vectơ và đổi cơ sở
// =============================================================================

function independenceParam(rng: Rng): McqDraft {
  const { PM, p, k0, pos } = retry(() => {
    const v1 = intVector(rng, 3, -2, 3);
    const v2 = intVector(rng, 3, -2, 3);
    const v3 = intVector(rng, 3, -2, 3);
    if (nonZeroCount([v1, v2]) < 4 || M.rank([v1, v2]) < 2) return null;
    const pos = rng.int(0, 2);
    v3[pos] = R(0);
    const PM = paramMatrix([v1, v2, v3], [[2, pos]], 1);
    const p = paramDet(PM);
    if (degree(p) !== 1) return null;
    const root = p[1].neg().div(p[0]);
    if (!root.isInteger() || root.isZero() || Math.abs(root.toNumber()) > 5) return null;
    return { PM, p, k0: root.toNumber(), pos };
  }, "bộ ba vectơ chứa tham số");
  const shown = PM.map((r) => r.map((e) => affineTex(e.c, e.k, "k")));
  const vec = (i: number) => `(${shown[i].join(", ")})`;
  const ask = rng.pick(["independent", "dependent"] as const);
  const at = (v: number) => M.matrix(PM.map((r) => r.map((e) => e.c * v + e.k)));
  const ne = (v: number) => m(`k \\ne ${v}`);
  const eq = (v: number) => m(`k = ${v}`);

  return {
    stem: `Cho ${m(`u = ${vec(0)}`)}, ${m(`v = ${vec(1)}`)}, ${m(`w = ${vec(2)}`)} là ba vectơ thuộc ${m("\\mathbb{R}^3")}. Với những giá trị nào của ${m("k \\in \\mathbb{R}")} thì ba vectơ này ${ask === "independent" ? "độc lập tuyến tính" : "phụ thuộc tuyến tính"}?`,
    correct: ask === "independent" ? ne(k0) : eq(k0),
    distractors:
      ask === "independent"
        ? [ne(-k0), ne(k0 + 1), ne(k0 - 1), eq(k0), ne(k0 + 2)]
        : [eq(-k0), ne(k0), eq(k0 + 1), eq(k0 - 1)],
    solution: lines(
      `Ba vectơ trong ${m("\\mathbb{R}^3")} độc lập tuyến tính khi và chỉ khi định thức của ma trận lập từ chúng khác 0:`,
      dm(`D = ${vmatTex(shown)} = ${polyTex(p, "k")}`),
      `(khai triển theo hàng 3, phần tử chứa ${m("k")} ở cột ${pos + 1}).`,
      `${m("D = 0")} khi và chỉ khi ${m(`k = ${k0}`)}. Vậy ba vectơ ${ask === "independent" ? `độc lập tuyến tính khi và chỉ khi ${ne(k0)}` : `phụ thuộc tuyến tính khi và chỉ khi ${eq(k0)}`}.`,
    ),
    facts: [
      { kind: "det", A: at(k0), value: R(0) },
      { kind: "det", A: at(k0 + 1), value: evaluate(p, k0 + 1) },
    ],
  };
}

function coordinateChange(rng: Rng): McqDraft {
  const { T, xb, xa } = retry(() => {
    const T = unimodular(rng, 3, 3, 9);
    if (M.isSymmetric(T)) return null;
    const xb = nonZeroVector(rng, 3, -3, 3);
    if (nonZeroCount([xb]) < 2) return null;
    const xa = M.multiplyVector(T, xb);
    return M.maxAbs(xa) <= 15 ? { T, xb, xa } : null;
  }, "ma trận chuyển cơ sở");
  const Tinv = M.inverse(T);
  const a = ["a_1", "a_2", "a_3"];
  const relations = [0, 1, 2].map((j) => `b_${j + 1} &= ${lin(M.column(T, j), a)}`).join(tex` \\ `);
  const opt = (v: Vector) => m(`[x]_b = ${tup(v)}`);
  const flipped = xb.map((x, i) => (i === 0 ? x.neg() : x));

  return {
    stem: `Cho ${m("(a) = \\{a_1, a_2, a_3\\}")} và ${m("(b) = \\{b_1, b_2, b_3\\}")} là hai cơ sở của không gian tuyến tính ${m("U")} sao cho ${dm(tex`\begin{aligned} ${relations} \end{aligned}`)} Cho ${m("x \\in U")} có tọa độ theo cơ sở ${m("(a)")} là ${m(`[x]_a = ${tup(xa)}`)}. Tọa độ của ${m("x")} theo cơ sở ${m("(b)")} là:`,
    correct: opt(xb),
    distractors: [
      opt(M.multiplyVector(T, xa)),
      opt(M.multiplyVector(M.inverse(M.transpose(T)), xa)),
      "Không tính được.",
      opt(M.multiplyVector(M.transpose(T), xa)),
      opt(flipped),
    ],
    solution: lines(
      `Ma trận chuyển cơ sở từ ${m("(a)")} sang ${m("(b)")} có các CỘT là tọa độ của ${m("b_1, b_2, b_3")} theo ${m("(a)")}: ${m(`T_{ab} = ${pmat(T)}`)}.`,
      `Công thức đổi tọa độ: ${m("[x]_a = T_{ab}[x]_b")}, nên ${m("[x]_b = T_{ab}^{-1}[x]_a")}.`,
      `Ta có ${m(`\\det T_{ab} = ${num(M.det(T))}`)} và ${m(`T_{ab}^{-1} = ${pmat(Tinv)}`)}.`,
      `Vậy ${m(`[x]_b = ${pmat(Tinv)}${colv(xa)} = ${colv(xb)}`)}, tức ${m(`[x]_b = ${tup(xb)}`)}.`,
    ),
    facts: [
      { kind: "inverse", A: T, inverse: Tinv },
      { kind: "product", left: T, right: M.columnMatrix(xb), result: M.columnMatrix(xa) },
    ],
  };
}

function basisChoice(rng: Rng): McqDraft {
  // Cả 4 phương án đều chứa chung vectơ u (nêu trong đề) → đề bài thay đổi theo u.
  const u = retry(() => {
    const v = intVector(rng, 3, -2, 3);
    return nonZeroCount([v]) >= 2 ? v : null;
  }, "vectơ chung");
  const good = retry(() => {
    const vs = rng.shuffle([u, intVector(rng, 3, -2, 3), intVector(rng, 3, -2, 3)]);
    if (nonZeroCount(vs) < 6) return null;
    const d = M.det(M.fromColumns(vs));
    return d.isZero() ? null : vs;
  }, "cơ sở của R^3");
  const setText = (vs: Vector[]) => `\\{${vs.map(tup).join(", ")}\\}`;
  const singular: { vs: Vector[]; p: number; q: number; v1: Vector; v2: Vector; v3: Vector }[] = [];
  const seen = new Set([setText(good)]);
  retry(() => {
    const v1 = u;
    const v2 = intVector(rng, 3, -2, 3);
    if (M.rank([v1, v2]) < 2) return null;
    const p = rng.nonZero(-2, 2);
    const q = rng.nonZero(-2, 2);
    const v3 = M.vectorAdd(M.vectorScale(v1, p), M.vectorScale(v2, q));
    if (M.maxAbs(v3) > 6) return null;
    const vs = rng.shuffle([v1, v2, v3]);
    const key = setText(vs);
    if (seen.has(key)) return null;
    seen.add(key);
    singular.push({ vs, p, q, v1, v2, v3 });
    return singular.length === 3 ? true : null;
  }, "hệ vectơ phụ thuộc");
  const d = M.det(M.fromColumns(good));

  return {
    stem: `Các hệ vectơ dưới đây đều chứa vectơ ${m(`u = ${tup(u)}`)}. Hệ vectơ nào là một cơ sở của ${m("\\mathbb{R}^3")}?`,
    correct: m(setText(good)),
    distractors: singular.map((s) => m(setText(s.vs))),
    solution: lines(
      `Ba vectơ của ${m("\\mathbb{R}^3")} lập thành cơ sở khi và chỉ khi chúng độc lập tuyến tính, tức định thức của ma trận có các cột là ba vectơ đó khác 0.`,
      `• ${m(setText(good))}: ${m(`\\det = ${vmat(M.fromColumns(good))} = ${num(d)} \\ne 0`)}, nên đây là một cơ sở.`,
      ...singular.map(
        (s) =>
          `• ${m(setText(s.vs))}: ${m(`${tup(s.v3)} = ${formatTerms([
            { coef: s.p, body: tup(s.v1) },
            { coef: s.q, body: tup(s.v2) },
          ])}`)} nên hệ phụ thuộc tuyến tính (định thức bằng 0).`,
      ),
    ),
    facts: [
      { kind: "det", A: M.fromColumns(good), value: d },
      ...singular.map((s): Fact => ({ kind: "det", A: M.fromColumns(s.vs), value: R(0) })),
    ],
  };
}

export const dsttI5 = defineMcq({
  id: "dstt-I.5",
  code: "I.5",
  title: "Độc lập tuyến tính, cơ sở, tọa độ vectơ và đổi cơ sở",
  topic: "Cơ sở và số chiều của không gian tuyến tính",
  difficulty: 2,
  levels: { basisChoice: 1, independenceParam: 2, coordinateChange: 3 },
  variants: { independenceParam, coordinateChange, basisChoice },
});

// =============================================================================
// Dạng I.6 — Biểu diễn tuyến tính, ánh xạ tuyến tính và ma trận của ánh xạ
// =============================================================================

function linearRepresentation(rng: Rng): McqDraft {
  const { u, v, alpha, beta, x } = retry(() => {
    const u = intVector(rng, 3, -3, 4);
    const v = intVector(rng, 3, -3, 4);
    if (nonZeroCount([u]) < 2 || nonZeroCount([v]) < 2 || M.rank([u, v]) < 2) return null;
    const alpha = rng.nonZero(-6, 6);
    const beta = rng.nonZero(-6, 6);
    const x = M.vectorAdd(M.vectorScale(u, alpha), M.vectorScale(v, beta));
    return M.maxAbs(x) <= 40 ? { u, v, alpha, beta, x } : null;
  }, "biểu diễn tuyến tính");
  const rep = (a: number, b: number) => m(`x = ${lin([a, b], ["u", "v"])}`);
  const A = M.fromColumns([u, v]);
  // Hai phương trình có định thức con cấp 2 khác 0 để giải.
  const [r1, r2] = retry(() => {
    const [r1, r2] = distinctInts(rng, 2, 0, 2).sort((p, q) => p - q);
    return M.det([A[r1], A[r2]]).isZero() ? null : [r1, r2];
  }, "cặp phương trình độc lập");
  const ab = [tex`\alpha`, tex`\beta`];

  return {
    stem: `Trong không gian tuyến tính ${m("\\mathbb{R}^3")} cho hệ ${m("\\{u, v\\}")} gồm hai phần tử ${m(`u = ${tup(u)}`)}, ${m(`v = ${tup(v)}`)}. Biểu diễn tuyến tính của phần tử ${m(`x = ${tup(x)}`)} theo hệ ${m("\\{u, v\\}")} là:`,
    correct: rep(alpha, beta),
    distractors: [rep(beta, alpha), rep(-alpha, beta), rep(alpha, -beta), rep(-alpha, -beta), rep(alpha + 1, beta), rep(alpha, beta - 1)],
    solution: lines(
      `Giả sử ${m(tex`x = \alpha u + \beta v`)}. So sánh từng tọa độ ta được hệ:`,
      dm(systemTex(A, x, ab)),
      `Giải hai phương trình thứ ${r1 + 1} và ${r2 + 1} (định thức ${m(`${vmat([A[r1], A[r2]])} = ${num(M.det([A[r1], A[r2]]))} \\ne 0`)}) được ${m(tex`\alpha = ${alpha}`)}, ${m(tex`\beta = ${beta}`)}; thay vào phương trình còn lại thấy thỏa mãn.`,
      `Vậy ${m(`x = ${lin([alpha, beta], ["u", "v"])}`)}.`,
    ),
    facts: [{ kind: "unique-solution", A, b: x, x: [R(alpha), R(beta)] }],
  };
}

function mapFormula(T: Matrix, variables: string[]): string {
  return `T(${variables.join(", ")}) = \\left(${T.map((r) => lin(r, variables)).join(",\\ ")}\\right)`;
}

function formulaFromBasis(rng: Rng): McqDraft {
  const target = rng.pick([2, 2, 3]);
  const { B, W, T } = retry(() => {
    const B = unimodular(rng, 2, 3, 5);
    const W = intMatrix(rng, target, 2, -3, 4);
    if (nonZeroCount(W) < 2 * target - 1) return null;
    const T = M.multiply(W, M.inverse(B));
    if (M.maxAbs(T) > 12 || M.equals(T, W) || M.isSymmetric(B)) return null;
    return { B, W, T };
  }, "ánh xạ từ ảnh của cơ sở");
  const Binv = M.inverse(B);
  const [b1, b2] = [M.column(B, 0), M.column(B, 1)];
  const [w1, w2] = [M.column(W, 0), M.column(W, 1)];
  const xy = ["x", "y"];
  const opt = (X: Matrix) => m(mapFormula(X, xy));
  const swapXY = M.matrix([
    [0, 1],
    [1, 0],
  ]);
  // Lỗi thường gặp: quên nhân B⁻¹, nhân B thay cho B⁻¹, xếp b₁, b₂ theo hàng, đảo vai trò x và y.
  const candidates = [W, M.multiply(W, B), M.multiply(W, M.transpose(Binv))];
  if (target === 2) candidates.push(M.multiply(Binv, W), M.transpose(T));
  candidates.push(M.multiply(T, swapXY), M.scale(T, -1));

  return {
    stem: `Cho ánh xạ tuyến tính ${m(`T: \\mathbb{R}^2 \\to \\mathbb{R}^${target}`)} thỏa mãn ${m(`T${tup(b1)} = ${tup(w1)}`)} và ${m(`T${tup(b2)} = ${tup(w2)}`)}. Công thức của ${m("T")} là:`,
    correct: opt(T),
    distractors: candidates.map(opt),
    solution: lines(
      `Vì ${m(`\\det(b_1, b_2) = ${vmat(B)} = ${num(M.det(B))} \\ne 0`)} nên ${m("\\{b_1, b_2\\}")} là cơ sở của ${m("\\mathbb{R}^2")}. Viết ${m("(x, y) = c_1b_1 + c_2b_2")}:`,
      dm(tex`\begin{pmatrix} c_1 \\ c_2 \end{pmatrix} = ${pmat(B)}^{-1}\begin{pmatrix} x \\ y \end{pmatrix} = ${pmat(Binv)}\begin{pmatrix} x \\ y \end{pmatrix}`),
      `tức ${m(`c_1 = ${lin(Binv[0], xy)}`)}, ${m(`c_2 = ${lin(Binv[1], xy)}`)}.`,
      `Do ${m("T")} tuyến tính: ${m(`T(x, y) = c_1T(b_1) + c_2T(b_2) = c_1${tup(w1)} + c_2${tup(w2)}`)}.`,
      `Khai triển: ${m(mapFormula(T, xy))} (ma trận chính tắc ${m(`[T] = ${pmat(T)}`)}).`,
    ),
    facts: [{ kind: "product", left: T, right: B, result: W }],
  };
}

function matrixInBasis(rng: Rng): McqDraft {
  const kind = rng.pick(["perm2", "uni2", "tri3"] as const);
  const n = kind === "tri3" ? 3 : 2;
  const P =
    kind === "perm2"
      ? M.matrix([
          [0, 1],
          [1, 0],
        ])
      : kind === "uni2"
        ? unimodular(rng, 2, 2, 3)
        : M.fromColumns(
            rng.shuffle([
              [1, 1, 1],
              [1, 1, 0],
              [1, 0, 0],
            ]),
          );
  const Pinv = M.inverse(P);
  const A = retry(() => {
    const A = n === 2 ? intMatrix(rng, 2, 2, -3, 3) : intMatrix(rng, 3, 3, -2, 2);
    if (nonZeroCount(A) < n * n - 1 || M.isSymmetric(A)) return null;
    const F = M.product(Pinv, A, P);
    return M.equals(F, A) || M.maxAbs(F) > 12 ? null : A;
  }, "ma trận ánh xạ");
  const F = M.product(Pinv, A, P);
  const AP = M.multiply(A, P);
  const names = n === 2 ? ["x", "y"] : ["x", "y", "z"];
  const basis = `\\{${[0, 1, 2].slice(0, n).map((j) => tup(M.column(P, j))).join(", ")}\\}`;
  const opt = (X: Matrix) => m(pmat(X));

  return {
    stem: `Cho ${m(`T: \\mathbb{R}^${n} \\to \\mathbb{R}^${n}`)} xác định bởi ${m(mapFormula(A, names))}. Ma trận của ${m("T")} đối với cơ sở ${m(`B = ${basis}`)} (dùng cho cả miền xác định và miền giá trị) là:`,
    correct: opt(F),
    // Nhiễu: ma trận chính tắc, nhân ngược thứ tự, quên P⁻¹ hoặc quên P, chuyển vị.
    distractors: [A, M.product(P, A, Pinv), AP, M.multiply(Pinv, A), M.transpose(F), M.transpose(A), M.scale(F, -1)].map(opt),
    solution: lines(
      `Ma trận của ${m("T")} theo cơ sở chính tắc là ${m(`A = ${pmat(A)}`)}. Gọi ${m("P")} là ma trận có các cột là các vectơ của ${m("B")}: ${m(`P = ${pmat(P)}`)}, ${m(`P^{-1} = ${pmat(Pinv)}`)}.`,
      `Cột thứ ${m("j")} của ${m("[T]_B")} là tọa độ của ${m("T(b_j)")} theo ${m("B")}, nên ${m("[T]_B = P^{-1}AP")}.`,
      `Các ảnh ${m("T(b_j)")} là các cột của ${m(`AP = ${pmat(AP)}`)}.`,
      `Vậy ${m(`[T]_B = P^{-1}(AP) = ${pmat(F)}`)}.`,
    ),
    facts: [
      { kind: "product", left: P, right: F, result: AP },
      { kind: "inverse", A: P, inverse: Pinv },
    ],
  };
}

export const dsttI6 = defineMcq({
  id: "dstt-I.6",
  code: "I.6",
  title: "Biểu diễn tuyến tính, ánh xạ tuyến tính và ma trận của ánh xạ",
  topic: "Biểu diễn tuyến tính – Ánh xạ tuyến tính",
  difficulty: 2,
  levels: { linearRepresentation: 1, formulaFromBasis: 2, matrixInBasis: 3 },
  variants: { linearRepresentation, formulaFromBasis, matrixInBasis },
});

// =============================================================================
// Dạng I.7 — Đa thức đặc trưng, giá trị riêng và vectơ riêng
// =============================================================================

function charPolyLine(A: Matrix): { line: string; monic: Rational[]; roots: Rational[] } {
  const monic = M.characteristicPolynomial(A);
  const roots = rationalRoots(monic);
  const signed = signedCharPoly(monic);
  const factored = roots.length === A.length ? ` = ${factoredTex(roots, tex`\lambda`, signed[0])}` : "";
  return {
    line: m(tex`\det(A - \lambda I) = ${polyTex(signed, tex`\lambda`)}${factored}`),
    monic,
    roots,
  };
}

function eigenvaluesMultiplicity(rng: Rng): McqDraft {
  const kind = rng.pick(["double", "double", "distinct"] as const);
  let core: Matrix;
  let values: number[];
  if (kind === "double") {
    const [a, b] = eigenPair(rng, -4, 6);
    values = [a, a, b];
    core = rng.bool() ? M.diagonal(values) : jordanAAB(a, b);
  } else {
    values = distinctInts(rng, 3, -3, 6);
    core = M.diagonal(values);
  }
  const { A } = similarTo(rng, core, 9);
  const { line, monic, roots } = charPolyLine(A);
  const lam = (v: number) => m(`\\lambda = ${v}`);
  let correct: string;
  let distractors: string[];
  if (kind === "double") {
    const [a, , b] = values;
    const dbl = (x: number, y: number) => `${lam(x)} (bội hai) và ${lam(y)}`;
    correct = dbl(a, b);
    distractors = [dbl(-a, -b), dbl(b, a), `${lam(a)} (bội ba)`, dbl(a, -b), dbl(-a, b), dbl(a, b + 1)];
  } else {
    const set = (vals: number[]) => m(`\\lambda \\in ${setTex(vals)}`);
    const diagEntries = A.map((r, i) => r[i].toNumber());
    correct = set(values);
    distractors = [
      set(values.map((v) => -v)),
      set(diagEntries),
      set([-values[0], values[1], values[2]]),
      set([values[0], -values[1], values[2]]),
      set([values[0], values[1], values[2] + 1]),
    ];
  }
  const tr = M.trace(A);
  const d = M.det(A);

  return {
    stem: `Các giá trị riêng của ma trận ${dm(`A = ${pmat(A)}`)} là:`,
    correct,
    distractors,
    solution: lines(
      `Đa thức đặc trưng: ${line}.`,
      `Kiểm tra: ${m(`\\operatorname{tr}A = ${num(tr)}`)} bằng tổng các giá trị riêng (tính cả bội), ${m(`\\det A = ${num(d)}`)} bằng tích của chúng.`,
      kind === "double"
        ? `Vậy ${m(`\\lambda = ${values[0]}`)} là giá trị riêng bội hai và ${m(`\\lambda = ${values[2]}`)} là giá trị riêng đơn.`
        : `Vậy ${m("A")} có ba giá trị riêng phân biệt ${m(setTex(values))}.`,
    ),
    facts: [
      { kind: "eigenvalues", A, values: roots },
      { kind: "charpoly", A, monic },
    ],
  };
}

function detFromShifts(rng: Rng): McqDraft {
  const { ks, mu, lams } = retry(() => {
    const ks = distinctInts(rng, 3, -5, 5, [0]);
    const mu = rng.int(-3, 6);
    const lams = ks.map((k) => mu - k);
    const prod = lams.reduce((p, x) => p * x, 1);
    return prod !== 0 && Math.abs(prod) <= 500 ? { ks, mu, lams } : null;
  }, "bộ dịch chuyển");
  const det = lams.reduce((p, x) => p * x, 1);
  const shift = (k: number) => formatTerms([{ coef: 1, body: "A" }, { coef: k, body: "I" }]);
  const opt = (v: number) => m(`\\det A = ${v}`);
  const D = M.diagonal(lams);

  return {
    stem: `Cho ma trận vuông thực cấp ba ${m("A")} sao cho cả ba ma trận ${m(shift(ks[0]))}, ${m(shift(ks[1]))} và ${m(shift(ks[2]))} đều nhận ${m(`\\lambda = ${mu}`)} là một trong các giá trị riêng của chúng. Khi đó định thức của ma trận ${m("A")} là:`,
    correct: opt(det),
    distractors: [
      opt(ks.reduce((p, k) => p * (mu + k), 1)),
      "Không tính được.",
      opt(-det),
      opt(mu ** 3),
      opt(ks.reduce((p, k) => p * k, 1)),
    ],
    solution: lines(
      `Nếu ${m(`(A + kI)x = ${mu}x`)} với ${m("x \\ne 0")} thì ${m(`Ax = (${mu} - k)x`)}, nên ${m(`${mu} - k`)} là giá trị riêng của ${m("A")}.`,
      `Suy ra ${m("A")} có các giá trị riêng ${ks.map((k, i) => m(`\\lambda_${i + 1} = ${mu} - ${pn(k)} = ${lams[i]}`)).join(", ")}.`,
      `Đây là ba giá trị đôi một khác nhau và ${m("A")} là ma trận cấp ba, nên đó là tất cả các giá trị riêng của ${m("A")}.`,
      `Do đó ${m(`\\det A = \\lambda_1\\lambda_2\\lambda_3 = ${lams.map(pn).join(" \\cdot ")} = ${det}`)}.`,
    ),
    facts: [
      { kind: "det", A: D, value: R(det) },
      ...ks.map((k): Fact => ({ kind: "det", A: M.affine(D, 1, k - mu), value: R(0) })),
    ],
  };
}

function charPolyChoice(rng: Rng): McqDraft {
  const A = retry(() => {
    const A = intMatrix(rng, 3, 3, -2, 3);
    if (nonZeroCount(A) < 7) return null;
    // Vết, c₂ và det đều khác 0 để các phương án "đổi một dấu" thật sự khác nhau.
    return M.characteristicPolynomial(A).every((c) => !c.isZero()) ? A : null;
  }, "ma trận cấp 3");
  const monic = M.characteristicPolynomial(A);
  const signed = signedCharPoly(monic);
  const [, s1, s2, s3] = signed;
  const lam = tex`\lambda`;
  const opt = (coefs: Rational[]) => m(tex`\det(A - \lambda I) = ${polyTex(coefs, lam)}`);
  const principal = [
    [0, 1],
    [0, 2],
    [1, 2],
  ].map(([i, j]) =>
    M.matrix([
      [A[i][i], A[i][j]],
      [A[j][i], A[j][j]],
    ]),
  );
  const c2 = principal.reduce((s, X) => s.add(M.det(X)), R(0));

  return {
    stem: `Đa thức đặc trưng ${m(tex`P_A(\lambda) = \det(A - \lambda I)`)} của ma trận ${dm(`A = ${pmat(A)}`)} là:`,
    correct: opt(signed),
    distractors: [
      opt(monic),
      opt([R(-1), s1.neg(), s2, s3]),
      opt([R(-1), s1, s2, s3.neg()]),
      opt([R(-1), s1, s2.neg(), s3]),
      opt([R(-1), s1.neg(), s2.neg(), s3.neg()]),
    ],
    solution: lines(
      `Với ma trận cấp ba: ${m(tex`\det(A - \lambda I) = -\lambda^3 + (\operatorname{tr}A)\lambda^2 - c_2\lambda + \det A`)}, trong đó ${m("c_2")} là tổng các định thức con chính cấp hai.`,
      `${m(tex`\operatorname{tr}A = ${num(M.trace(A))}`)}; ${m(`c_2 = ${principal.map(vmat).join(" + ")} = ${num(c2)}`)}; ${m(`\\det A = ${num(M.det(A))}`)}.`,
      `Vậy ${m(tex`\det(A - \lambda I) = ${polyTex(signed, lam)}`)}. (Chú ý: với ma trận cấp lẻ, ${m(tex`\det(\lambda I - A) = -\det(A - \lambda I)`)}.)`,
    ),
    facts: [{ kind: "charpoly", A, monic }],
  };
}

export const dsttI7 = defineMcq({
  id: "dstt-I.7",
  code: "I.7",
  title: "Đa thức đặc trưng, giá trị riêng và vectơ riêng",
  topic: "Giá trị riêng – Vectơ riêng",
  difficulty: 2,
  levels: { charPolyChoice: 1, eigenvaluesMultiplicity: 2, detFromShifts: 3 },
  variants: { eigenvaluesMultiplicity, detFromShifts, charPolyChoice },
});

// =============================================================================
// Dạng I.8 — Chéo hóa ma trận và ma trận đồng dạng
// =============================================================================

function similarAffine(rng: Rng): McqDraft {
  const [l1, l2] = distinctInts(rng, 2, -4, 6).sort((a, b) => a - b);
  const p = rng.pick([2, 3, -1, -2]);
  const q = rng.nonZero(-4, 4);
  const correct = [p * l1 + q, p * l2 + q].map(R);
  const candidates = [
    [p * l1, p * l2],
    [l1 + q, l2 + q],
    [p * l1 - q, p * l2 - q],
    [p * (l1 + q), p * (l2 + q)],
    [p * l1 + q, l2],
    [l1, l2],
    [p * l1 + q, p * l2 + q + 1],
  ].map((c) => c.map(R));
  const expr = formatTerms([
    { coef: p, body: "A" },
    { coef: q, body: "I" },
  ]);
  const D = M.diagonal([l1, l2]);
  const { A, P } = similarTo(rng, D, 12);

  return {
    stem: `Cho ma trận vuông cấp hai ${m("A")} sao cho ${m("A")} đồng dạng với ma trận đường chéo ${m(pmat(D))}. Khi đó ma trận ${m(expr)} đồng dạng với ma trận nào sau đây?`,
    correct: diagOption(correct),
    distractors: diagonalDistractors(correct, candidates).map(diagOption),
    solution: lines(
      `Vì ${m("A")} đồng dạng với ${m(`D = ${pmat(D)}`)} nên tồn tại ${m("P")} khả nghịch với ${m("A = PDP^{-1}")}.`,
      `Khi đó ${m(`${expr} = P\\left(${formatTerms([{ coef: p, body: "D" }, { coef: q, body: "I" }])}\\right)P^{-1}`)}, tức ${m(expr)} đồng dạng với`,
      dm(`${formatTerms([{ coef: p, body: "D" }, { coef: q, body: "I" }])} = ${pmat(M.diagonal(correct))}`),
      `(Các phần tử chéo là ${m(`${p}\\lambda_i ${q < 0 ? "-" : "+"} ${Math.abs(q)}`)} với ${m(`\\lambda_i \\in ${setTex([l1, l2])}`)}.)`,
    ),
    facts: [{ kind: "similar", A: M.affine(A, p, q), P, D: M.diagonal(correct) }],
  };
}

const DIAG_COUNT = {
  none: "Không có ma trận đường chéo nào.",
  one: "Có đúng 1 ma trận.",
  three: "Có đúng 3 ma trận.",
  six: "Có đúng 6 ma trận.",
} as const;

function countDiagonal(rng: Rng): McqDraft {
  const kind = rng.pick(["distinct", "double", "defective"] as const);
  let A: Matrix;
  let values: number[];
  let rankLine = "";
  const facts: Fact[] = [];
  if (kind === "distinct") {
    values = distinctInts(rng, 3, -3, 6);
    const upper = rng.bool();
    A = M.matrix(
      [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? values[i] : (upper ? j > i : j < i) ? rng.nonZero(-3, 4) : 0))),
    );
  } else {
    const [a, b] = eigenPair(rng, -3, 5);
    values = [a, a, b];
    const core = kind === "double" ? M.diagonal(values) : jordanAAB(a, b);
    ({ A } = similarTo(rng, core, 9));
    const shifted = M.affine(A, 1, -a);
    const r = M.rank(shifted);
    rankLine = `Với giá trị riêng bội hai ${m(`\\lambda = ${a}`)}: ${m(`A - ${pn(a)}I = ${pmat(shifted)}`)} có hạng ${r}, nên ${m(`\\dim E_{${a}} = 3 - ${r} = ${3 - r}`)}.`;
    facts.push({ kind: "rank", A: shifted, value: r });
  }
  const { line, roots } = charPolyLine(A);
  facts.push({ kind: "eigenvalues", A, values: roots });
  const correct = kind === "distinct" ? DIAG_COUNT.six : kind === "double" ? DIAG_COUNT.three : DIAG_COUNT.none;
  const explanation =
    kind === "distinct"
      ? `${m("A")} là ma trận tam giác nên các giá trị riêng chính là các phần tử trên đường chéo: ${m(setTex(values))}, đôi một khác nhau, do đó ${m("A")} chéo hóa được. Ma trận đường chéo đồng dạng với ${m("A")} phải có đúng ba số này trên đường chéo, theo thứ tự tùy ý: có ${m("3! = 6")} ma trận.`
      : kind === "double"
        ? `${line}. ${rankLine} Số chiều bằng bội đại số nên ${m("A")} chéo hóa được. Đường chéo gồm ${m(`${values[0]}, ${values[0]}, ${values[2]}`)}: số cách sắp xếp là ${m(tex`\frac{3!}{2!} = 3`)}.`
        : `${line}. ${rankLine} Số chiều nhỏ hơn bội đại số (bằng 2) nên ${m("A")} không chéo hóa được: không có ma trận đường chéo nào đồng dạng với ${m("A")}.`;

  return {
    stem: `Cho ma trận ${dm(`A = ${pmat(A)}`)} Có bao nhiêu ma trận đường chéo đồng dạng với ${m("A")}?`,
    correct,
    distractors: Object.values(DIAG_COUNT),
    solution: explanation,
    facts,
  };
}

function similarChoice(rng: Rng): McqDraft {
  const values = rng.bool()
    ? distinctInts(rng, 3, -3, 6)
    : (() => {
        const [a, b] = eigenPair(rng, -3, 6);
        return [a, a, b];
      })();
  const D = M.diagonal(values);
  const { A, P } = similarTo(rng, D, 9);
  const correct = rng.shuffle(values).map(R);
  const diagEntries = A.map((r, i) => r[i]);
  const [x, y, z] = values;
  const candidates = [
    diagEntries,
    values.map((v) => R(-v)),
    [x, y, z + 1].map(R),
    [x + 1, y - 1, z].map(R),
    [x, y, -z].map(R),
    [x - 1, y, z + 1].map(R),
  ];
  const { line, roots } = charPolyLine(A);
  const repeated = values[0] === values[1];
  const rankFact: Fact[] = [];
  let diagLine: string;
  if (repeated) {
    const shifted = M.affine(A, 1, -values[0]);
    diagLine = `Với ${m(`\\lambda = ${values[0]}`)} (bội hai): ${m(`r(A - ${pn(values[0])}I) = ${M.rank(shifted)}`)} nên không gian riêng có số chiều 2, bằng bội; do đó ${m("A")} chéo hóa được.`;
    rankFact.push({ kind: "rank", A: shifted, value: 1 });
  } else {
    diagLine = `Ba giá trị riêng đôi một khác nhau nên ${m("A")} chéo hóa được.`;
  }

  return {
    stem: `Cho ma trận ${dm(`A = ${pmat(A)}`)} Ma trận nào sau đây đồng dạng với ${m("A")}?`,
    correct: diagOption(correct),
    distractors: diagonalDistractors(correct, candidates).map(diagOption),
    solution: lines(
      `Đa thức đặc trưng: ${line}.`,
      diagLine,
      `Vậy ${m("A")} đồng dạng với ma trận đường chéo có các phần tử ${m(setTex(values))} (kể cả bội) trên đường chéo, theo thứ tự tùy ý, chẳng hạn ${m(pmat(M.diagonal(correct)))}.`,
      `Các phương án còn lại có tập giá trị riêng khác (khác vết hoặc định thức) nên không đồng dạng với ${m("A")}.`,
    ),
    facts: [{ kind: "similar", A, P, D }, { kind: "eigenvalues", A, values: roots }, ...rankFact],
  };
}

export const dsttI8 = defineMcq({
  id: "dstt-I.8",
  code: "I.8",
  title: "Chéo hóa ma trận và ma trận đồng dạng",
  topic: "Chéo hóa ma trận",
  difficulty: 2,
  levels: { countDiagonal: 2, similarChoice: 2, similarAffine: 3 },
  variants: { similarAffine, countDiagonal, similarChoice },
});
