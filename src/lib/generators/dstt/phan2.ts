/**
 * Đại số tuyến tính — PHẦN II: TRẮC NGHIỆM ĐÚNG/SAI (4 câu × 4 ý, Dạng II.1 → II.4)
 * theo docs/specs/cau_truc_sinh_de_dai_so_tuyen_tinh.md.
 *
 * Mỗi ý a/b/c/d được dựng thành MỘT CẶP mệnh đề (phiên bản Đúng + phiên bản Sai)
 * từ cùng một dữ kiện gốc; phiên bản Sai lấy từ bẫy phổ biến (quên kⁿ, quên dấu
 * (−1)ⁿ, xếp hàng thay vì cột, nhầm số ẩn tự do khi có nghiệm bội...). Bộ dựng câu
 * chọn ngẫu nhiên mẫu Đúng/Sai sao cho mỗi câu có cả ý Đúng lẫn ý Sai.
 */
import { formatTerms, poly as polyTex } from "../../math/latexFormat";
import * as M from "../../math/matrix";
import type { Matrix, Vector } from "../../math/matrix";
import { rationalRoots } from "../../math/polynomial";
import { Rational, type RationalLike } from "../../math/rational";
import type { Rng } from "../random";
import {
  colv,
  defineTrueFalse,
  dm,
  eigenPair,
  distinctInts,
  evalParam,
  factoredTex,
  intMatrix,
  intVector,
  invertible,
  jordanAAB,
  lines,
  m,
  nonZeroCount,
  nonZeroVector,
  num,
  paramMatrix,
  paramSystemTex,
  pmat,
  pn,
  retry,
  scaledName,
  setTex,
  signedCharPoly,
  similarTo,
  systemTex,
  tex,
  tup,
  unimodular,
  vars,
  vmat,
  withDet,
  type Fact,
  type StatementPair,
  type TrueFalseDraft,
} from "./helpers";

const R = (x: RationalLike) => Rational.from(x);
const pair = (T: string, tExplain: string, F: string, fExplain: string): StatementPair => ({
  T: { text: T, explain: tExplain },
  F: { text: F, explain: fExplain },
});
const multisetKey = (values: readonly RationalLike[]) =>
  values
    .map(R)
    .sort((a, b) => a.compare(b))
    .map(String)
    .join(",");

// =============================================================================
// Dạng II.1 — Tính chất định thức, ma trận nghịch đảo và hạng của ma trận tích
// =============================================================================

/** Lũy thừa Aᵏ dạng LaTeX: k = 1 → "A". */
const powA = (k: number) => (k === 1 ? "A" : `A^{${k}}`);

function detFactorization(rng: Rng): TrueFalseDraft {
  const n = rng.pick([3, 3, 4]);
  // Dựng trước một ma trận đường chéo thỏa giả thiết để chắc chắn dữ kiện nhất quán.
  const { s, c, d, e } = retry(() => {
    const s = Array.from({ length: n }, () => rng.pick([1, -1, 1, -1, 2, -2]));
    const d = s.reduce((p, x) => p * x, 1);
    if (Math.abs(d) > 2) return null;
    const c = rng.nonZero(-3, 3);
    const e = s.reduce((p, x) => p * (x - c), 1);
    return e !== 0 && Math.abs(e) <= 40 ? { s, c, d, e } : null;
  }, "dữ kiện định thức");
  const A = M.diagonal(s);
  const shifted = formatTerms([
    { coef: 1, body: "A" },
    { coef: -c, body: "I" },
  ]);
  const D = R(d);
  const used = new Set<string>();
  const facts: Fact[] = [];

  /** det(α·A^{q+1} − αc·A^q) = αⁿ·dᵠ·e. */
  const factorStatement = (alpha: number, q: number): StatementPair => {
    const terms = [
      { coef: alpha, body: powA(q + 1) },
      { coef: -alpha * c, body: powA(q) },
    ];
    const expr = formatTerms(rng.bool() ? terms : terms.reverse());
    const value = R(alpha).pow(n).mul(D.pow(q)).mul(e);
    const forgotPow = R(alpha).mul(D.pow(q)).mul(e);
    const wrong = alpha === 1 || alpha === -1 ? value.neg() : rng.bool() ? forgotPow : value.neg();
    const factored = `${formatTerms([{ coef: alpha, body: powA(q) }])}\\left(${shifted}\\right)`;
    const alphaPow = alpha === 1 ? "" : `${pn(alpha)}^${n}\\cdot `;
    const detPow = q === 1 ? "\\det A" : `(\\det A)^{${q}}`;
    const dPow = q === 1 ? pn(d) : `${pn(d)}^{${q}}`;
    const derivation = `${m(`${expr} = ${factored}`)} nên ${m(`\\det\\left(${expr}\\right) = ${alphaPow}${detPow}\\cdot\\det(${shifted}) = ${alphaPow}${dPow}\\cdot ${pn(e)} = ${num(value)}`)}`;
    const claim = (v: Rational) => `${m(`\\det\\left(${expr}\\right) = ${num(v)}`)}.`;
    if (q <= 4) {
      facts.push({
        kind: "det",
        A: M.add(M.scale(M.power(A, q + 1), alpha), M.scale(M.power(A, q), -alpha * c)),
        value,
      });
    }
    used.add(expr);
    const trap =
      wrong.equals(forgotPow) && !forgotPow.equals(value)
        ? ` (sai lầm thường gặp: quên lũy thừa ${m(`${pn(alpha)}^${n}`)} khi đưa hằng số ra khỏi định thức)`
        : ` (giá trị đã cho bị sai dấu — cần xét dấu của ${m(dPow)}${alpha === 1 ? "" : ` và ${m(`${pn(alpha)}^${n}`)}`})`;
    return pair(claim(value), `${derivation}.`, claim(wrong), `${derivation}, không phải ${m(num(wrong))}${trap}.`);
  };

  const bigQ = Math.abs(d) === 1 ? rng.pick([2023, 2025, 2026]) : rng.int(2, 3);
  const freshFactor = (): StatementPair => {
    for (let i = 0; i < 50; i++) {
      const alpha = rng.pick([2, -2, 3, -3]);
      const q = rng.int(1, 3);
      const terms = [
        { coef: alpha, body: powA(q + 1) },
        { coef: -alpha * c, body: powA(q) },
      ];
      if (used.has(formatTerms(terms)) || used.has(formatTerms(terms.slice().reverse()))) continue;
      return factorStatement(alpha, q);
    }
    throw new Error("Không tạo được mệnh đề mới");
  };

  const scalarDet = (): StatementPair => {
    const k = rng.pick([2, -2, 3, -3]);
    const value = R(k).pow(n).mul(d);
    const wrong = R(k).mul(d);
    facts.push({ kind: "det", A: M.scale(A, k), value });
    const why = `${m(`\\det(${k}A) = ${pn(k)}^${n}\\det A = ${num(value)}`)} (nhân hằng số với ma trận cấp ${n} thì định thức nhân với ${m(`k^${n}`)})`;
    return pair(
      `${m(`\\det(${k}A) = ${num(value)}`)}.`,
      `${why}.`,
      `${m(`\\det(${k}A) = ${num(wrong)}`)}.`,
      `${why}, không phải ${m(num(wrong))}.`,
    );
  };

  const inverseDet = (): StatementPair => {
    const k = rng.pick([2, -2, 3]);
    const value = R(k).pow(n).div(d);
    const wrong = R(k).pow(n).mul(d).equals(value) ? R(k).div(d) : R(k).pow(n).mul(d);
    facts.push({ kind: "det", A: M.scale(M.inverse(A), k), value });
    const why = `${m(`\\det(${k}A^{-1}) = ${pn(k)}^${n}\\cdot\\dfrac{1}{\\det A} = ${num(value)}`)}`;
    return pair(
      `${m(`\\det(${k}A^{-1}) = ${num(value)}`)}.`,
      `${why}.`,
      `${m(`\\det(${k}A^{-1}) = ${num(wrong)}`)}.`,
      `${why}, không phải ${m(num(wrong))}.`,
    );
  };

  const statements: TrueFalseDraft["statements"] = [
    factorStatement(1, bigQ),
    freshFactor(),
    freshFactor(),
    rng.pick([scalarDet, inverseDet, freshFactor])(),
  ];

  return {
    stem: `Cho ${m("A")} là một ma trận vuông cấp ${m(String(n))} thỏa mãn ${m(`\\det A = ${d}`)} và ${m(`\\det(${shifted}) = ${e}`)}. Khi đó ta chỉ ra được:`,
    intro: (() => {
      const general = formatTerms([
        { coef: 1, body: tex`\alpha A^{q+1}` },
        { coef: -c, body: tex`\alpha A^q` },
      ]);
      return `Với mọi số nguyên ${m(tex`q \ge 1`)} và hằng số ${m(tex`\alpha \ne 0`)}: ${m(tex`${general} = \alpha A^q(${shifted})`)}, nên theo tính chất ${m(tex`\det(XY) = \det X\det Y`)} và ${m(tex`\det(\alpha X) = \alpha^${n}\det X`)} (ma trận cấp ${n}):${dm(tex`\det\left(${general}\right) = \alpha^${n}(\det A)^q\det(${shifted}) = \alpha^${n}\cdot ${pn(d)}^q\cdot ${pn(e)}`)}`;
    })(),
    statements,
    facts,
  };
}

function rankProduct(rng: Rng): TrueFalseDraft {
  const AB = retry(() => {
    const X = intMatrix(rng, 3, 3, -3, 5);
    if (nonZeroCount(X) < 7) return null;
    const d = Math.abs(M.det(X).toNumber());
    return d !== 0 && d <= 60 ? X : null;
  }, "ma trận AB khả nghịch");
  const D = M.det(AB);
  // Một cặp A (3×4), B (4×3) cụ thể có tích AB như đề — chứng tỏ dữ kiện nhất quán.
  const A = AB.map((r) => [...r, R(0)]);
  const B = [...M.identity(3), [R(0), R(0), R(0)]];
  const BA = M.multiply(B, A);
  const wrongD = D.add(rng.pick([2, -2, 4]));

  const a = rng.bool()
    ? pair(
        `${m("r(AB) = 3")}.`,
        `${m(`\\det(AB) = ${num(D)} \\ne 0`)} nên ${m("AB")} khả nghịch, ${m("r(AB) = 3")}.`,
        `${m("r(AB) = 2")}.`,
        `${m(`\\det(AB) = ${num(D)} \\ne 0`)} nên ${m("r(AB) = 3")}, không phải 2.`,
      )
    : pair(
        `${m(`\\det(AB) = ${num(D)}`)}.`,
        `Tính trực tiếp: ${m(`\\det(AB) = ${vmat(AB)} = ${num(D)}`)}.`,
        `${m(`\\det(AB) = ${num(wrongD)}`)}.`,
        `Tính trực tiếp: ${m(`\\det(AB) = ${vmat(AB)} = ${num(D)}`)}, không phải ${m(num(wrongD))}.`,
      );
  const rankWhy = `${m(tex`3 = r(AB) \le \min\{r(A), r(B)\} \le 3`)} (vì ${m("A")} cỡ ${m(tex`3 \times 4`)}, ${m("B")} cỡ ${m(tex`4 \times 3`)}) nên ${m("r(A) = r(B) = 3")}`;
  const b = rng.bool()
    ? pair(`${m("r(A) + r(B) = 6")}.`, `${rankWhy}.`, `${m("r(A) + r(B) = 7")}.`, `${rankWhy}, do đó ${m("r(A) + r(B) = 6")}.`)
    : pair(`${m("r(A) = r(B)")}.`, `${rankWhy}.`, `${m("r(B) = 4")}.`, `${rankWhy}; hạng của ma trận cỡ ${m(tex`4 \times 3`)} không vượt quá 3.`);
  const singularWhy = `${m("BA")} là ma trận vuông cấp 4 nhưng ${m(tex`r(BA) \le r(B) = 3 < 4`)}, nên ${m("BA")} suy biến, ${m("\\det(BA) = 0")}`;
  const c = rng.bool()
    ? pair(`${m("\\det(BA) = 0")}.`, `${singularWhy}.`, `${m(`\\det(BA) = ${num(D)}`)}.`, `${singularWhy} (không áp dụng được ${m("\\det(BA) = \\det(AB)")} vì ${m("A, B")} không vuông).`)
    : pair(`${m("BA")} không khả nghịch.`, `${singularWhy}.`, `${m("BA")} khả nghịch.`, `${singularWhy}.`);
  const rankBAWhy = `${m("(AB)^2 = A(BA)B")} nên ${m(tex`3 = r\left((AB)^2\right) \le r(BA) \le r(B) = 3`)}, suy ra ${m("r(BA) = 3")}`;
  const d = pair(
    `${m("r(BA) = 3")}.`,
    `${rankBAWhy}.`,
    `${m(`r(BA) = ${rng.pick([2, 4])}`)}.`,
    `${rankBAWhy}.`,
  );

  return {
    stem: `Cho ${m("A")} là một ma trận thực cỡ ${m(tex`3 \times 4`)} và ${m("B")} là một ma trận thực cỡ ${m(tex`4 \times 3`)} sao cho ${dm(`AB = ${pmat(AB)}`)} Khi đó ta khẳng định được rằng:`,
    intro: `Ta có ${m(`\\det(AB) = ${num(D)} \\ne 0`)}, nên ${m("r(AB) = 3")}. Từ ${m(tex`r(AB) \le \min\{r(A), r(B)\}`)} suy ra ${m("r(A) = r(B) = 3")}. Ma trận ${m("BA")} cấp 4 có hạng không quá 3 nên ${m("\\det(BA) = 0")}; hơn nữa ${m(tex`r\left((AB)^2\right) \le r(BA)`)} cho ${m("r(BA) = 3")}.`,
    statements: [a, b, c, d],
    facts: [
      { kind: "product", left: A, right: B, result: AB },
      { kind: "det", A: AB, value: D },
      { kind: "rank", A: BA, value: 3 },
      { kind: "det", A: BA, value: R(0) },
    ],
  };
}

export const dsttII1 = defineTrueFalse({
  id: "dstt-II.1",
  code: "II.1",
  title: "Tính chất định thức, ma trận nghịch đảo và hạng ma trận tích",
  topic: "Định thức – Hạng ma trận",
  difficulty: 2,
  levels: { rankProduct: 1, detFactorization: 2 },
  variants: { detFactorization, rankProduct },
});

// =============================================================================
// Dạng II.2 — Hệ Cramer và hệ thuần nhất chứa tham số
// =============================================================================

function cramerSystem(rng: Rng): TrueFalseDraft {
  const { A, x, b } = retry(() => {
    const x = intVector(rng, 3, -3, 4);
    if (new Set(x.map(String)).size < 2) return null;
    const A = invertible(rng, 3, -3, 5, 30);
    const b = M.multiplyVector(A, x);
    return M.maxAbs(b) <= 40 ? { A, x, b } : null;
  }, "hệ Cramer");
  const names = vars(3);
  const D = M.det(A);
  const Ai = [0, 1, 2].map((i) => A.map((r, k) => r.map((v, j) => (j === i ? b[k] : v))));
  const Di = Ai.map((X) => M.det(X));
  const useDeterminants = rng.bool(0.35);
  const comp = (i: number): StatementPair => {
    if (useDeterminants) {
      const wrong = Di[i].add(rng.pick([1, -1, 2]));
      return pair(
        `${m(`D_${i + 1} = ${num(Di[i])}`)}.`,
        `${m(`D_${i + 1} = ${vmat(Ai[i])} = ${num(Di[i])}`)}.`,
        `${m(`D_${i + 1} = ${num(wrong)}`)}.`,
        `${m(`D_${i + 1} = ${vmat(Ai[i])} = ${num(Di[i])}`)}, không phải ${m(num(wrong))}.`,
      );
    }
    const others = x.filter((v, k) => k !== i && !v.equals(x[i]));
    const wrong = others.length > 0 && rng.bool() ? rng.pick(others) : x[i].add(rng.pick([1, -1]));
    return pair(
      `${m(`x_${i + 1} = ${num(x[i])}`)}.`,
      `${m(`x_${i + 1} = \\dfrac{D_${i + 1}}{D} = \\dfrac{${num(Di[i])}}{${num(D)}} = ${num(x[i])}`)}.`,
      `${m(`x_${i + 1} = ${num(wrong)}`)}.`,
      `${m(`x_${i + 1} = \\dfrac{D_${i + 1}}{D} = \\dfrac{${num(Di[i])}}{${num(D)}} = ${num(x[i])}`)}, không phải ${m(num(wrong))}.`,
    );
  };
  const sum = x.reduce((s, v) => s.add(v), R(0));
  const last = rng.bool()
    ? (() => {
        const wrong = sum.add(rng.pick([1, -1, 2]));
        return pair(
          `${m(`x_1 + x_2 + x_3 = ${num(sum)}`)}.`,
          `${m(`x_1 + x_2 + x_3 = ${x.map(pn).join(" + ")} = ${num(sum)}`)}.`,
          `${m(`x_1 + x_2 + x_3 = ${num(wrong)}`)}.`,
          `${m(`x_1 + x_2 + x_3 = ${x.map(pn).join(" + ")} = ${num(sum)}`)}, không phải ${m(num(wrong))}.`,
        );
      })()
    : pair(
        `Định thức chính của hệ là ${m(`D = ${num(D)}`)}.`,
        `${m(`D = \\det A = ${num(D)}`)}.`,
        `Định thức chính của hệ là ${m(`D = ${num(D.neg())}`)}.`,
        `${m(`D = \\det A = ${num(D)}`)}, không phải ${m(num(D.neg()))} (chú ý dấu khi khai triển).`,
      );

  return {
    stem: `Cho ${m("(x_1, x_2, x_3)")} là nghiệm của hệ Cramer ${dm(systemTex(A, b, names))} Khi đó ta có:`,
    intro: lines(
      `Định thức chính ${m(`D = ${vmat(A)} = ${num(D)} \\ne 0`)}. Các định thức thay cột:`,
      [0, 1, 2].map((i) => m(`D_${i + 1} = ${num(Di[i])}`)).join(", ") + ".",
      `Theo công thức Cramer: ${[0, 1, 2].map((i) => m(`x_${i + 1} = ${num(x[i])}`)).join(", ")}.`,
    ),
    statements: [comp(0), comp(1), comp(2), last],
    facts: [
      { kind: "unique-solution", A, b, x },
      { kind: "det", A, value: D },
      ...Ai.map((X, i): Fact => ({ kind: "det", A: X, value: D.mul(x[i]) })),
    ],
  };
}

function homogeneousLambda(rng: Rng): TrueFalseDraft {
  const s = rng.nonZero(-3, 3);
  const a = rng.int(-3, 3);
  const rDouble = s - a;
  const rSimple = -2 * s - a;
  const v = rng.pick(distinctInts(rng, 4, -4, 5, [rDouble, rSimple]));
  const base = M.matrix([
    [0, s, s],
    [s, 0, s],
    [s, s, 0],
  ]).map((r, i) => r.map((x, j) => (i === j ? R(a) : x)));
  const PM = paramMatrix(base, [
    [0, 0],
    [1, 1],
    [2, 2],
  ]);
  const at = (t: number) => evalParam(PM, t);
  const lam = tex`\lambda`;
  const roots = [rDouble, rSimple];
  const wrongSet = multisetKey([-rDouble, -rSimple]) !== multisetKey(roots) ? [-rDouble, -rSimple] : [rDouble];
  const detV = M.det(at(v));
  const noteDouble = `Với ${m(`\\lambda = ${rDouble}`)}: mọi phần tử của ma trận hệ số bằng ${m(String(s))}, ${m("r(A) = 1")}, hệ có ${m("3 - 1 = 2")} ẩn tự do`;
  const noteSimple = `Với ${m(`\\lambda = ${rSimple}`)}: ${m(`A = ${pmat(at(rSimple))}`)} có ${m("r(A) = 2")}, hệ có ${m("3 - 2 = 1")} ẩn tự do`;
  const noteOther = `Với ${m(`\\lambda = ${v}`)}: ${m(`\\det A = ${num(detV)} \\ne 0`)}, hệ chỉ có nghiệm tầm thường (0 ẩn tự do)`;

  const statementA = pair(
    `Điều kiện để hệ có nghiệm không tầm thường là ${m(`\\lambda \\in ${setTex(roots)}`)}.`,
    `Hệ có nghiệm không tầm thường khi và chỉ khi ${m("\\det A = 0")}, tức ${m(`\\lambda \\in ${setTex(roots)}`)}.`,
    `Điều kiện để hệ có nghiệm không tầm thường là ${m(`\\lambda \\in ${setTex(wrongSet)}`)}.`,
    `${m("\\det A = 0")} khi và chỉ khi ${m(`\\lambda \\in ${setTex(roots)}`)}.`,
  );
  const statementB = pair(
    `Với ${m(`\\lambda = ${rDouble}`)} hệ có nghiệm với ${m("2")} ẩn tự do.`,
    `${noteDouble}.`,
    `Với ${m(`\\lambda = ${rDouble}`)} hệ có nghiệm với ${m("1")} ẩn tự do.`,
    `${noteDouble} — ${m(`\\lambda = ${rDouble}`)} là nghiệm bội 2 của ${m("\\det A")}, không phải 1 ẩn tự do.`,
  );
  const statementC = rng.bool()
    ? pair(
        `Với ${m(`\\lambda = ${rSimple}`)} hệ có nghiệm với ${m("1")} ẩn tự do.`,
        `${noteSimple}.`,
        `Với ${m(`\\lambda = ${rSimple}`)} hệ có nghiệm với ${m("2")} ẩn tự do.`,
        `${noteSimple}.`,
      )
    : pair(
        `Với ${m(`\\lambda = ${v}`)} hệ chỉ có nghiệm tầm thường.`,
        `${noteOther}.`,
        `Với ${m(`\\lambda = ${v}`)} hệ có nghiệm với ${m("1")} ẩn tự do.`,
        `${noteOther}.`,
      );
  const statementD = pair(
    `Với ${m(`\\lambda = ${rSimple}`)} hệ có nghiệm tầm thường.`,
    `Hệ thuần nhất luôn có nghiệm tầm thường ${m("(0, 0, 0)")} với mọi ${m(lam)} (ở đây hệ còn có thêm nghiệm không tầm thường).`,
    `Với ${m(`\\lambda = ${rSimple}`)} hệ chỉ có nghiệm tầm thường.`,
    `${noteSimple}, nên ngoài nghiệm tầm thường hệ còn có vô số nghiệm không tầm thường.`,
  );

  return {
    stem: `Cho hệ phương trình tuyến tính thuần nhất ${dm(paramSystemTex(PM, ["0", "0", "0"], vars(3), lam))} Ta có các khẳng định sau:`,
    intro: lines(
      `Cộng các cột vào cột 1 rồi trừ hàng 1 khỏi các hàng còn lại, ta được ${m(`\\det A = ${factoredTex([R(rSimple), R(rDouble), R(rDouble)], lam)}`)}.`,
      `Hệ có nghiệm không tầm thường khi và chỉ khi ${m("\\det A = 0")}, tức ${m(`\\lambda \\in ${setTex(roots)}`)}; trong đó ${m(`\\lambda = ${rDouble}`)} là nghiệm bội 2.`,
      `${noteDouble}. ${noteSimple}. ${noteOther}.`,
    ),
    statements: [statementA, statementB, statementC, statementD],
    facts: [
      { kind: "rank", A: at(rDouble), value: 1 },
      { kind: "rank", A: at(rSimple), value: 2 },
      { kind: "det", A: at(v), value: R((v + a + 2 * s) * (v + a - s) ** 2) },
    ],
  };
}

export const dsttII2 = defineTrueFalse({
  id: "dstt-II.2",
  code: "II.2",
  title: "Hệ Cramer và hệ thuần nhất chứa tham số",
  topic: "Hệ phương trình tuyến tính",
  difficulty: 2,
  levels: { cramerSystem: 1, homogeneousLambda: 2 },
  variants: { cramerSystem, homogeneousLambda },
});

// =============================================================================
// Dạng II.3 — Cơ sở, chuyển cơ sở và ánh xạ tuyến tính qua ma trận
// =============================================================================

/** Phiên bản sai của một vectơ: lấy `alt` nếu khác, ngược lại đổi dấu một tọa độ khác 0. */
function wrongVector(correct: Vector, alt: Vector): Vector {
  if (!M.vectorEquals(correct, alt)) return alt;
  const k = correct.findIndex((x) => !x.isZero());
  return correct.map((x, i) => (i === k ? x.neg() : x));
}

function basisChange(rng: Rng): TrueFalseDraft {
  const P = retry(() => {
    const P = unimodular(rng, 3, 3, 6);
    return M.isSymmetric(P) || M.isSymmetric(M.inverse(P)) ? null : P;
  }, "cơ sở có T_ea không đối xứng");
  const Pinv = M.inverse(P);
  const a = [0, 1, 2].map((j) => M.column(P, j));
  const j = rng.pick([1, 2]);
  const coordLine = (k: number) =>
    `${m(`e_${k + 1} = ${formatTerms(M.column(Pinv, k).map((c, i) => ({ coef: c, body: `a_${i + 1}` })))}`)}, tức ${m(`[e_${k + 1}]_a`)} là cột ${k + 1} của ${m("T_{ae}")}: ${m(`[e_${k + 1}]_a = ${tup(M.column(Pinv, k))}`)}`;

  const coordPair = (k: number): StatementPair => {
    const correct = M.column(Pinv, k);
    const rowTrap = !M.vectorEquals(correct, M.row(Pinv, k));
    const wrong = wrongVector(correct, M.row(Pinv, k));
    const claim = (v: Vector) =>
      `Tọa độ của ${m(`e_${k + 1}`)} theo cơ sở ${m("(a)")} là ${m(`[e_${k + 1}]_a = ${tup(v)}`)}.`;
    return pair(
      claim(correct),
      `${coordLine(k)}.`,
      claim(wrong),
      `${coordLine(k)}${rowTrap ? ` (không phải hàng ${k + 1} của ${m("T_{ae}")})` : ""}.`,
    );
  };

  return {
    stem: `Trong không gian tuyến tính ${m("\\mathbb{R}^3")} cho cơ sở chính tắc ${m("(e) = \\{e_1, e_2, e_3\\}")} và cơ sở ${m("(a) = \\{a_1, a_2, a_3\\}")} với ${dm(`a_1 = ${tup(a[0])}, \\quad a_2 = ${tup(a[1])}, \\quad a_3 = ${tup(a[2])}`)} Khi đó ta có các khẳng định:`,
    intro: lines(
      `Ma trận chuyển cơ sở từ ${m("(e)")} sang ${m("(a)")} có các CỘT là tọa độ của ${m("a_1, a_2, a_3")} theo ${m("(e)")}: ${m(`T_{ea} = ${pmat(P)}`)}, ${m(`\\det T_{ea} = ${num(M.det(P))}`)}.`,
      `Do đó ${m(`T_{ae} = T_{ea}^{-1} = ${pmat(Pinv)}`)}, và tọa độ ${m("[e_k]_a")} chính là cột thứ ${m("k")} của ${m("T_{ae}")}.`,
    ),
    statements: [
      pair(
        `Ma trận chuyển cơ sở từ ${m("(e)")} sang ${m("(a)")} là ${m(`T_{ea} = ${pmat(P)}`)}.`,
        `Xếp ${m("a_1, a_2, a_3")} theo cột đúng là ma trận này.`,
        `Ma trận chuyển cơ sở từ ${m("(e)")} sang ${m("(a)")} là ${m(`T_{ea} = ${pmat(M.transpose(P))}`)}.`,
        `Ma trận này xếp ${m("a_1, a_2, a_3")} theo HÀNG; phải xếp theo cột: ${m(`T_{ea} = ${pmat(P)}`)}.`,
      ),
      pair(
        `Ma trận chuyển cơ sở từ ${m("(a)")} sang ${m("(e)")} là ${m(`T_{ae} = ${pmat(Pinv)}`)}.`,
        `${m(`T_{ae} = T_{ea}^{-1}`)}; kiểm tra ${m("T_{ea}T_{ae} = I")}.`,
        `Ma trận chuyển cơ sở từ ${m("(a)")} sang ${m("(e)")} là ${m(`T_{ae} = ${pmat(M.transpose(Pinv))}`)}.`,
        `Đúng phải là ${m(`T_{ae} = T_{ea}^{-1} = ${pmat(Pinv)}`)}; ma trận đã cho là chuyển vị của nó.`,
      ),
      coordPair(0),
      coordPair(j),
    ],
    facts: [
      { kind: "inverse", A: P, inverse: Pinv },
      ...[0, j].map(
        (k): Fact => ({
          kind: "product",
          left: P,
          right: M.columnMatrix(M.column(Pinv, k)),
          result: M.columnMatrix(M.column(M.identity(3), k)),
        }),
      ),
    ],
  };
}

function linearMapMatrix(rng: Rng): TrueFalseDraft {
  const A = retry(() => {
    const A = withDet(rng, 3, [1, -1, 2, -2, 3, -3, 5, -5], -2, 3);
    return M.isSymmetric(A) ? null : A;
  }, "ma trận ánh xạ");
  const D = M.det(A);
  const i = rng.pick([0, 1, 2].filter((k) => !M.vectorEquals(M.column(A, k), M.row(A, k))));
  const x0 = retry(() => {
    const x = nonZeroVector(rng, 3, -2, 4);
    return M.vectorEquals(M.multiplyVector(A, x), M.multiplyVector(M.transpose(A), x)) ? null : x;
  }, "vectơ x0");
  const fx0 = M.multiplyVector(A, x0);
  const x1 = nonZeroVector(rng, 3, -3, 3);
  const y0 = M.multiplyVector(A, x1);
  const k = rng.int(0, 2);
  const x1wrong = x1.map((x, idx) => (idx === k ? x.add(rng.pick([1, -1])) : x));
  const fe = M.column(A, i);
  const computeX0 = `${m(`f${tup(x0)} = ${pmat(A)}${colv(x0)} = ${colv(fx0)}`)}`;
  const solveLine = `${m("f")} có ${m(`\\det A = ${num(D)} \\ne 0`)} nên phương trình ${m(`Ax = ${tup(y0)}`)} có nghiệm duy nhất ${m(`x = ${tup(x1)}`)} (kiểm tra ${m(`A${colv(x1)} = ${colv(y0)}`)})`;
  const injective = `${m(`\\det A = ${num(D)} \\ne 0`)} nên ${m("f")} là song ánh: ${m("f(x) = f(y)")} kéo theo ${m("A(x - y) = 0")}, do đó ${m("x = y")}`;
  const d = rng.bool()
    ? pair(
        `Nếu ${m("f(x) = f(y)")} thì ${m("x = y")}.`,
        `${injective}.`,
        `Tồn tại ${m(tex`x \ne 0`)} sao cho ${m("f(x) = 0")}.`,
        `${injective}; vì vậy ${m("f(x) = 0")} chỉ khi ${m("x = 0")}.`,
      )
    : pair(
        `${m("f")} là một song ánh.`,
        `${injective}.`,
        `${m(tex`\operatorname{Ker} f \ne \{0\}`)}.`,
        `${injective}; vì vậy ${m(tex`\operatorname{Ker} f = \{0\}`)}.`,
      );

  return {
    stem: `Cho ${m("f: \\mathbb{R}^3 \\to \\mathbb{R}^3")} là một ánh xạ tuyến tính có ma trận theo cơ sở chính tắc ${m("(e) = \\{e_1, e_2, e_3\\}")} là ${dm(`A = ${pmat(A)}`)} Khi đó ta có các khẳng định:`,
    intro: `Với mọi ${m("x")}: ${m("f(x) = Ax")}; ảnh ${m("f(e_j)")} là CỘT thứ ${m("j")} của ${m("A")}. Ta có ${m(`\\det A = ${num(D)}`)}.`,
    statements: [
      pair(
        `${m(`f(e_${i + 1}) = ${tup(fe)}`)}.`,
        `${m(`f(e_${i + 1})`)} là cột ${i + 1} của ${m("A")}: ${m(tup(fe))}.`,
        `${m(`f(e_${i + 1}) = ${tup(M.row(A, i))}`)}.`,
        `${m(`f(e_${i + 1})`)} là CỘT ${i + 1} của ${m("A")}: ${m(tup(fe))}, không phải hàng ${i + 1}.`,
      ),
      pair(
        `${m(`f${tup(x0)} = ${tup(fx0)}`)}.`,
        `${computeX0}.`,
        `${m(`f${tup(x0)} = ${tup(M.multiplyVector(M.transpose(A), x0))}`)}.`,
        `${computeX0} (kết quả sai do nhân với ${m("A^T")}).`,
      ),
      pair(
        `Nếu ${m(`f(x) = ${tup(y0)}`)} thì ${m(`x = ${tup(x1)}`)}.`,
        `${solveLine}.`,
        `Nếu ${m(`f(x) = ${tup(y0)}`)} thì ${m(`x = ${tup(x1wrong)}`)}.`,
        `${solveLine}.`,
      ),
      d,
    ],
    facts: [
      { kind: "unique-solution", A, b: y0, x: x1 },
      { kind: "product", left: A, right: M.columnMatrix(x0), result: M.columnMatrix(fx0) },
    ],
  };
}

export const dsttII3 = defineTrueFalse({
  id: "dstt-II.3",
  code: "II.3",
  title: "Cơ sở, chuyển cơ sở và ánh xạ tuyến tính qua ma trận",
  topic: "Cơ sở – Ánh xạ tuyến tính",
  difficulty: 2,
  levels: { basisChange: 2, linearMapMatrix: 3 },
  variants: { basisChange, linearMapMatrix },
});

// =============================================================================
// Dạng II.4 — Giá trị riêng, vectơ riêng, chéo hóa và ma trận đồng dạng
// =============================================================================

function eigenStatements(rng: Rng): TrueFalseDraft {
  const kind = rng.pick(["distinct", "doubleDiag", "doubleDefective"] as const);
  let values: number[];
  let core: Matrix;
  if (kind === "distinct") {
    values = distinctInts(rng, 3, -3, 6).sort((p, q) => p - q);
    core = M.diagonal(values);
  } else {
    const [a, b] = eigenPair(rng, -3, 6);
    values = [a, a, b];
    core = kind === "doubleDiag" ? M.diagonal(values) : jordanAAB(a, b);
  }
  const { A, P } = similarTo(rng, core, 9);
  const monic = M.characteristicPolynomial(A);
  const roots = rationalRoots(monic);
  const signed = signedCharPoly(monic);
  const lam = tex`\lambda`;
  const diagonalizable = kind !== "doubleDefective";
  const isDouble = kind !== "distinct";
  const [a, , b] = values;
  const tr = M.trace(A);

  // Phân tích chung: số chiều không gian riêng.
  const dimLines: string[] = [];
  const facts: Fact[] = [
    { kind: "similar", A, P, D: core },
    { kind: "eigenvalues", A, values: roots },
    { kind: "charpoly", A, monic },
  ];
  if (isDouble) {
    const shifted = M.affine(A, 1, -a);
    const r = M.rank(shifted);
    facts.push({ kind: "rank", A: shifted, value: r });
    dimLines.push(
      `Với ${m(`\\lambda = ${a}`)} (bội 2): ${m(`r(A - ${pn(a)}I) = ${r}`)} nên ${m(`\\dim E_{${a}} = 3 - ${r} = ${3 - r}`)}${r === 1 ? ", bằng bội đại số" : ", nhỏ hơn bội đại số 2"}.`,
    );
  }
  const conclusion = diagonalizable
    ? `Vậy ${m("A")} chéo hóa được: ${m("P^{-1}AP = D")} với ${m(`P = ${pmat(P)}`)} (các cột là vectơ riêng) và ${m(`D = ${pmat(core)}`)}.`
    : `Vậy ${m("A")} không chéo hóa được (không đủ 3 vectơ riêng độc lập tuyến tính).`;

  // --- ý a ---
  const multiplicity = isDouble
    ? pair(
        `Ma trận ${m("A")} có một giá trị riêng bội ${m("2")}.`,
        `${m(`\\lambda = ${a}`)} là nghiệm kép của đa thức đặc trưng.`,
        `Ma trận ${m("A")} có ba giá trị riêng phân biệt.`,
        `${m(`\\lambda = ${a}`)} là nghiệm kép của đa thức đặc trưng nên ${m("A")} chỉ có hai giá trị riêng phân biệt.`,
      )
    : pair(
        `Ma trận ${m("A")} có ba giá trị riêng phân biệt.`,
        `Các giá trị riêng là ${m(setTex(values))}.`,
        `Ma trận ${m("A")} có một giá trị riêng bội ${m("2")}.`,
        `Đa thức đặc trưng có ba nghiệm đơn ${m(setTex(values))}.`,
      );
  const charPolyPair = pair(
    `Đa thức đặc trưng của ${m("A")} là ${m(tex`\det(A - \lambda I) = ${polyTex(signed, lam)}`)}.`,
    `Tính trực tiếp (hoặc từ ${m(tex`\operatorname{tr}A`)}, tổng các định thức con chính cấp 2 và ${m(tex`\det A`)}).`,
    `Đa thức đặc trưng của ${m("A")} là ${m(tex`\det(A - \lambda I) = ${polyTex(monic, lam)}`)}.`,
    `Với ma trận cấp 3, hệ số của ${m(tex`\lambda^3`)} trong ${m(tex`\det(A - \lambda I)`)} là ${m("-1")}: ${m(tex`\det(A - \lambda I) = ${polyTex(signed, lam)}`)} (đa thức đã cho là ${m(tex`\det(\lambda I - A)`)}).`,
  );

  // --- ý b ---
  let valuePair: StatementPair;
  if (isDouble) {
    const w = rng.pick([a, -b, b + 2, b - 2].filter((x) => x !== b));
    valuePair = pair(
      `Giá trị riêng đơn của ${m("A")} là ${m(`\\lambda = ${b}`)}.`,
      `Đa thức đặc trưng có nghiệm đơn ${m(`\\lambda = ${b}`)}.`,
      `Giá trị riêng đơn của ${m("A")} là ${m(`\\lambda = ${w}`)}.`,
      `Giá trị riêng đơn là ${m(`\\lambda = ${b}`)}${w === a ? ` (${m(`\\lambda = ${a}`)} là giá trị riêng bội 2)` : ""}.`,
    );
  } else {
    const v = rng.pick(values);
    const w = rng.pick([-v, v + 1, tr.toNumber(), values[0] - 1].filter((x) => !values.includes(x)));
    valuePair = pair(
      `${m(`\\lambda = ${v}`)} là một giá trị riêng của ${m("A")}.`,
      `${m(`\\det(A - ${pn(v)}I) = 0`)} vì ${m(String(v))} là nghiệm của đa thức đặc trưng.`,
      `${m(`\\lambda = ${w}`)} là một giá trị riêng của ${m("A")}.`,
      `${m(String(w))} không phải nghiệm của đa thức đặc trưng (các giá trị riêng là ${m(setTex(values))}).`,
    );
  }
  const eigIndex = kind === "doubleDefective" ? rng.pick([0, 2]) : rng.int(0, 2);
  const u = M.column(P, eigIndex);
  const Au = M.multiplyVector(A, u);
  const notEigen: Vector =
    kind === "doubleDefective" ? M.column(P, 1) : M.vectorAdd(M.column(P, 0), M.column(P, 2));
  const Anot = M.multiplyVector(A, notEigen);
  const vectorPair = pair(
    `Vectơ ${m(`u = ${tup(u)}`)} là một vectơ riêng của ${m("A")}.`,
    `${m(`Au = ${tup(Au)} = ${values[eigIndex] === 0 ? "0" : scaledName(values[eigIndex], "u")}`)}, nên ${m("u")} là vectơ riêng ứng với ${m(`\\lambda = ${values[eigIndex]}`)}.`,
    `Vectơ ${m(`u = ${tup(notEigen)}`)} là một vectơ riêng của ${m("A")}.`,
    `${m(`Au = ${tup(Anot)}`)} không cùng phương với ${m("u")}, nên ${m("u")} không phải vectơ riêng.`,
  );

  // --- ý c ---
  const diagPair = diagonalizable
    ? pair(
        `Ma trận ${m("A")} chéo hóa được.`,
        isDouble ? `${dimLines[0]} ${conclusion}` : `Ba giá trị riêng phân biệt nên ${m("A")} chéo hóa được.`,
        `Ma trận ${m("A")} không chéo hóa được.`,
        isDouble ? `${dimLines[0]} Do đó ${m("A")} chéo hóa được.` : `Ba giá trị riêng phân biệt nên ${m("A")} chéo hóa được.`,
      )
    : pair(
        `Ma trận ${m("A")} không chéo hóa được.`,
        `${dimLines[0]}`,
        `Ma trận ${m("A")} chéo hóa được.`,
        `${dimLines[0]} Vì vậy ${m("A")} không chéo hóa được.`,
      );
  // Bẫy: quên tính bội (cộng giá trị riêng bội 2 một lần); nếu trùng vết thì lệch đi 1 đơn vị.
  const wrongSum = isDouble && a !== 0 ? R(a + b) : tr.add(rng.pick([1, -1, 2]));
  const tracePair = pair(
    `Tổng các giá trị riêng của ${m("A")} (tính cả bội) bằng ${m(num(tr))}.`,
    `Tổng các giá trị riêng (tính cả bội) bằng vết: ${m(tex`\operatorname{tr}A = ${num(tr)}`)}.`,
    `Tổng các giá trị riêng của ${m("A")} (tính cả bội) bằng ${m(num(wrongSum))}.`,
    `Tổng (tính cả bội) bằng ${m(tex`\operatorname{tr}A = ${num(tr)}`)}${isDouble ? ` — giá trị riêng bội 2 phải được tính hai lần` : ""}.`,
  );

  // --- ý d ---
  const simpleTrue = `Không gian riêng ứng với một giá trị riêng đơn có số chiều đúng bằng 1, nên hai vectơ riêng bất kỳ ứng với giá trị riêng đó luôn tỷ lệ.`;
  const proportionalPair =
    kind === "doubleDiag"
      ? pair(
          `Hai vectơ riêng của ${m("A")} ứng với cùng một giá trị riêng đơn luôn tỷ lệ với nhau.`,
          simpleTrue,
          `Hai vectơ riêng của ${m("A")} ứng với giá trị riêng bội ${m("2")} luôn tỷ lệ với nhau.`,
          `${dimLines[0]} Không gian riêng 2 chiều chứa hai vectơ riêng không tỷ lệ.`,
        )
      : pair(
          `Hai vectơ riêng của ${m("A")} ứng với cùng một giá trị riêng đơn luôn tỷ lệ với nhau.`,
          simpleTrue,
          `Hai vectơ riêng bất kỳ của ${m("A")} luôn tỷ lệ với nhau.`,
          `Hai vectơ riêng ứng với hai giá trị riêng khác nhau thì độc lập tuyến tính, không tỷ lệ.`,
        );
  let similarPair: StatementPair;
  if (diagonalizable) {
    const shown = rng.shuffle(values).map(R);
    const diagEntries = A.map((r, k) => r[k]);
    const wrong = [diagEntries, values.map((x) => R(-x)), [values[0], values[1], values[2] + 1].map(R)].find(
      (c) => multisetKey(c) !== multisetKey(values),
    )!;
    similarPair = pair(
      `${m("A")} đồng dạng với ma trận ${m(pmat(M.diagonal(shown)))}.`,
      `${m("A")} chéo hóa được với các giá trị riêng ${m(setTex(values))}${isDouble ? " (kể cả bội)" : ""}; thứ tự trên đường chéo tùy ý.`,
      `${m("A")} đồng dạng với ma trận ${m(pmat(M.diagonal(wrong)))}.`,
      `Ma trận đồng dạng có cùng đa thức đặc trưng; ma trận đường chéo này có các giá trị riêng khác ${m("A")}.`,
    );
  } else {
    similarPair = pair(
      `${m("A")} không đồng dạng với ma trận đường chéo nào.`,
      `${dimLines[0]} Nên ${m("A")} không chéo hóa được.`,
      `${m("A")} đồng dạng với ma trận ${m(pmat(M.diagonal(values)))}.`,
      `${dimLines[0]} Nên ${m("A")} không chéo hóa được, không đồng dạng với ma trận đường chéo nào.`,
    );
  }

  return {
    stem: `Cho ma trận ${dm(`A = ${pmat(A)}`)} Với ma trận ${m("A")} ta có các khẳng định sau:`,
    intro: lines(
      `Đa thức đặc trưng: ${m(tex`\det(A - \lambda I) = ${polyTex(signed, lam)} = ${factoredTex(roots, lam, signed[0])}`)}.`,
      isDouble
        ? `Giá trị riêng: ${m(`\\lambda = ${a}`)} (bội 2) và ${m(`\\lambda = ${b}`)} (đơn).`
        : `Ba giá trị riêng phân biệt ${m(setTex(values))}, mỗi không gian riêng có số chiều 1.`,
      ...dimLines,
      conclusion,
    ),
    statements: [
      rng.pick([multiplicity, charPolyPair]),
      rng.pick([valuePair, vectorPair]),
      rng.pick([diagPair, tracePair]),
      rng.pick([proportionalPair, similarPair]),
    ],
    facts,
  };
}

export const dsttII4 = defineTrueFalse({
  id: "dstt-II.4",
  code: "II.4",
  title: "Giá trị riêng đơn/bội, chéo hóa và tính chất vectơ riêng",
  topic: "Giá trị riêng – Chéo hóa",
  difficulty: 3,
  variants: { eigenStatements },
});
