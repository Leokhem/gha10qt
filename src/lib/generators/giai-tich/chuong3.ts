/**
 * Giải tích — CHƯƠNG 3: PHƯƠNG TRÌNH VI PHÂN (8 câu).
 * Dạng 3.1 → 3.6 theo docs/specs/cau_truc_sinh_de_giai_tich_kinh_te.md.
 */
import { expBody, formatTerm, formatTerms, monomial, normalizeSigns, poly } from "../../math/latexFormat";
import { gcd, Rational, rat, type RationalLike } from "../../math/rational";
import { defineMcqGenerator, type McqDraft } from "../mcq";
import type { Rng } from "../random";
import { arg, combo, cos, frac, m, mono, sin, tex } from "./helpers";

const DX = tex`\mathrm{d}x`;
const DY = tex`\mathrm{d}y`;
const PI4 = tex`\frac{\pi}{4}`;

const joinSigned = (parts: string[]) => normalizeSigns(parts.filter((p) => p && p !== "0").join(" + ")) || "0";

/** `y'' + py' + qy = rhs`. */
const ode2 = (p: number, q: number, rhs = "0") =>
  `${formatTerms([{ coef: 1, body: "y''" }, { coef: p, body: "y'" }, { coef: q, body: "y" }])} = ${rhs}`;

const charEq = (p: number, q: number) => `${poly([1, p, q], "k")} = 0`;

const yOpt = (expr: string) => m(`y = ${expr}`);

const TOPIC_ODE1 = "Phương trình vi phân cấp 1";
const TOPIC_ODE2 = "Phương trình vi phân cấp 2";

// =============================================================================
// Dạng 3.1 — PTVP cấp 1 tách biến
// =============================================================================

/** `base^e` (bỏ mũ 1). */
const powOf = (base: string, e: number) => (e === 1 ? base : `${base}^{${e}}`);

function separableRational(rng: Rng): McqDraft {
  // p·x(y² + a)dx = q·y(x² + b)dy ⇒ (y² + a)^q = C(x² + b)^p (rút gọn theo ƯCLN của p, q).
  const a = rng.int(1, 6);
  const b = rng.int(1, 6);
  const p = rng.int(1, 3);
  const q = rng.int(1, 3);
  const g = gcd(p, q);
  const [pr, qr] = [p / g, q / g];
  const X = `(x^2 + ${b})`;
  const Y = `(y^2 + ${a})`;
  const lead = (k: number, v: string) => (k === 1 ? v : `${k}${v}`);
  const stem = `Phương trình vi phân ${m(tex`${lead(p, "x")}(y^2 + ${a})\,${DX} = ${lead(q, "y")}(x^2 + ${b})\,${DY}`)} có nghiệm tổng quát là`;
  const half = (k: number) => (k === 2 ? "" : tex`\dfrac{${k}}{2}`);
  const simple = pr === 1 && qr === 1;
  const correct = simple ? m(`y^2 = C${X} - ${a}`) : m(`${powOf(Y, qr)} = C${powOf(X, pr)}`);
  const solution = [
    `Tách biến: ${m(tex`\dfrac{${lead(p, "x")}\,${DX}}{x^2 + ${b}} = \dfrac{${lead(q, "y")}\,${DY}}{y^2 + ${a}}`)}.`,
    `Tích phân hai vế: ${m(tex`${half(p)}\ln(x^2 + ${b}) = ${half(q)}\ln(y^2 + ${a}) + C_1`)}.`,
    simple
      ? `Khử logarit (hằng số nhân, không phải cộng): ${m(tex`y^2 + ${a} = C(x^2 + ${b})`)}, tức ${m(`y^2 = C(x^2 + ${b}) - ${a}`)}.`
      : `Nhân hai vế với ${m(g === 1 ? "2" : tex`\dfrac{2}{${g}}`)} rồi khử logarit (hằng số nhân, không phải cộng): ${m(`${powOf(Y, qr)} = C${powOf(X, pr)}`)}.`,
  ].join("\n\n");
  const distractors = simple
    ? [
        m(`${X}${Y} = C`),
        m(`${X} + ${Y} = C`),
        m(`y^2 + ${a} = ${X} + C`),
        m(`y^2 = C${X} + ${a}`),
        ...(a !== b ? [m(`y^2 = C(x^2 + ${a}) - ${b}`)] : []),
      ]
    : [
        m(`${powOf(Y, pr)} = C${powOf(X, qr)}`),
        m(`${powOf(X, pr)}${powOf(Y, qr)} = C`),
        m(`${powOf(Y, qr)} = ${powOf(X, pr)} + C`),
        m(`y^2 = C${X} - ${a}`),
        m(`${powOf(Y, qr)} = C${powOf(X, pr)} - ${a}`),
      ];
  return { stem, correct, distractors, solution };
}

function separableExponential(rng: Rng): McqDraft {
  if (rng.bool(0.4)) return separableExpProduct(rng);
  const a = rng.int(1, 4);
  const b = rng.int(1, 4);
  const r = rat(b, a);
  const eAx = expBody(a);
  const eBy = expBody(b, "y");
  const inside = (ratio: Rational, e: string, sign: 1 | -1 = -1) =>
    formatTerms([{ coef: ratio, body: e }, { coef: 1, body: PI4 }, { coef: ratio.mul(sign) }]);
  const tanOf = (s: string) => tex`\tan\left(${s}\right)`;
  const inv = (k: number, body: string) => (k === 1 ? body : tex`\dfrac{1}{${k}}${body}`);
  const eq = `y' = e^{${formatTerms([{ coef: a, body: "x" }, { coef: b, body: "y" }])}} + e^{${formatTerms([{ coef: a, body: "x" }, { coef: -b, body: "y" }])}}`;
  const stem = `Phương trình vi phân ${m(eq)} với điều kiện ${m("y(0) = 0")} có nghiệm là`;
  const solution = [
    `Viết ${m(tex`y' = ${eAx}\left(${eBy} + ${expBody(-b, "y")}\right)`)}, tách biến: ${m(tex`\dfrac{${eBy}\,${DY}}{${expBody(2 * b, "y")} + 1} = ${eAx}\,${DX}`)}.`,
    `Tích phân hai vế: ${m(tex`${inv(b, tex`\arctan ${eBy}`)} = ${inv(a, eAx)} + C`)}.`,
    `Với ${m("y(0) = 0")}: ${m(tex`\dfrac{\pi}{${4 * b}} = ${a === 1 ? "1" : tex`\dfrac{1}{${a}}`} + C`)}, suy ra ${m(tex`\arctan ${eBy} = ${inside(r, eAx)}`)}.`,
    `Vậy ${m(`${eBy} = ${tanOf(inside(r, eAx))}`)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: m(`${eBy} = ${tanOf(inside(r, eAx))}`),
    distractors: [
      m(`${eBy} = ${tanOf(`${arg(a)} + ${PI4}`)}`),
      m(`${eAx} = ${tanOf(inside(r.inv(), eBy))}`),
      m(`${eBy} = ${tanOf(inside(r, eAx, 1))}`),
      m(`${eBy} = ${tanOf(formatTerm(r, eAx))} + ${PI4} ${r.sign < 0 ? "+" : "-"} ${r.abs().toLatex()}`),
      m(`${eAx} = ${tanOf(`${arg(b, "y")} + ${PI4}`)}`),
    ],
    solution,
  };
}

/** y' = e^{ax + by} ⇒ e^{-by}dy = e^{ax}dx ⇒ e^{ax}/a + e^{-by}/b = C. */
function separableExpProduct(rng: Rng): McqDraft {
  const a = rng.nonZero(-4, 4);
  const b = rng.nonZero(-4, 4);
  const eAx = expBody(a);
  const rel = (u: RationalLike, v: RationalLike, yExp: number) =>
    m(`${formatTerms([{ coef: u, body: eAx }, { coef: v, body: expBody(yExp, "y") }])} = C`);
  const correct = rel(rat(1, a), rat(1, b), -b);
  const stem = `Phương trình vi phân ${m(`y' = e^{${formatTerms([{ coef: a, body: "x" }, { coef: b, body: "y" }])}}`)} có tích phân tổng quát là`;
  const solution = [
    `Viết ${m(`y' = ${eAx} \\cdot ${expBody(b, "y")}`)}, tách biến: ${m(tex`${expBody(-b, "y")}\,${DY} = ${eAx}\,${DX}`)}.`,
    `Tích phân hai vế: ${m(tex`${formatTerm(rat(-1, b), expBody(-b, "y"))} = ${formatTerm(rat(1, a), eAx)} + C_1`)}.`,
    `Chuyển vế (đặt ${m("C = -C_1")}): ${correct}.`,
  ].join("\n\n");
  return {
    stem,
    correct,
    distractors: [
      rel(rat(1, a), rat(-1, b), -b),
      rel(rat(1, a), rat(1, b), b),
      rel(a, b, -b),
      rel(rat(1, a), rat(-1, b), b),
      rel(1, 1, -b),
      rel(rat(-1, a), rat(1, b), -b),
    ],
    solution,
  };
}

function separableInverseTrig(rng: Rng): McqDraft {
  // dx/(a² + x²) + σ·dy/√(b² - y²) = 0 ⇒ y = b·sin(C - σ·(1/a)arctan(x/a)).
  const a = rng.int(1, 5);
  const b = rng.int(1, 5);
  const s = rng.sign();
  const atan = a === 1 ? tex`\arctan x` : tex`\dfrac{1}{${a}}\arctan\dfrac{x}{${a}}`;
  const bPre = b === 1 ? "" : String(b);
  const asin = b === 1 ? tex`\arcsin y` : tex`\arcsin\dfrac{y}{${b}}`;
  const op = s > 0 ? "-" : "+";
  const wrongOp = s > 0 ? "+" : "-";
  const stem = `Phương trình vi phân ${m(tex`\dfrac{${DX}}{${a * a} + x^2} ${s > 0 ? "+" : "-"} \dfrac{${DY}}{\sqrt{${b * b} - y^2}} = 0`)} có nghiệm tổng quát là`;
  const solution = [
    `Tích phân từng số hạng: ${m(tex`\displaystyle\int \dfrac{${DX}}{${a * a} + x^2} = ${atan}`)} và ${m(tex`\displaystyle\int \dfrac{${DY}}{\sqrt{${b * b} - y^2}} = ${asin}`)}.`,
    `Tích phân tổng quát: ${m(tex`${atan} ${s > 0 ? "+" : "-"} ${asin} = C`)}, tức ${m(tex`${asin} = C ${op} ${atan}`)}${s > 0 ? "" : ` (đổi tên hằng số ${m("-C")} thành ${m("C")})`}.`,
    `Vậy ${yOpt(tex`${bPre}\sin\left(C ${op} ${atan}\right)`)} (hằng số ${m("C")} nằm TRONG hàm sin).`,
  ].join("\n\n");
  return {
    stem,
    correct: yOpt(tex`${bPre}\sin\left(C ${op} ${atan}\right)`),
    distractors: [
      yOpt(tex`C ${op} ${bPre}\sin\left(${atan}\right)`),
      yOpt(tex`${bPre}\sin\left(C ${wrongOp} ${atan}\right)`),
      ...(a !== 1 ? [yOpt(tex`${bPre}\sin\left(C ${op} \arctan x\right)`)] : []),
      ...(b !== 1 ? [yOpt(tex`\sin\left(C ${op} ${atan}\right)`)] : []),
      yOpt(tex`${bPre}\sin C ${op} ${atan}`),
      yOpt(tex`${bPre}\arcsin\left(C ${op} ${atan}\right)`),
    ],
    solution,
  };
}

export const gt31 = defineMcqGenerator({
  id: "gt-3.1",
  code: "3.1",
  title: "Phương trình vi phân cấp 1 tách biến",
  topic: TOPIC_ODE1,
  difficulty: 2,
  draft: ({ rng }) => rng.pick([separableRational, separableExponential, separableInverseTrig])(rng),
});

// =============================================================================
// Dạng 3.2 — PTVP cấp 1 đẳng cấp
// =============================================================================

function homogeneousOde(rng: Rng): McqDraft {
  const variant = rng.pick(["linear", "sqrt", "sine"] as const);

  if (variant === "linear") {
    const a = rng.nonZero(-5, 5);
    const y0 = rng.nonZero(-6, 6);
    const inner = (lnCoef: number, c: string | number, cBody = "") =>
      formatTerms([{ coef: lnCoef, body: tex`\ln x` }, typeof c === "number" ? { coef: c, body: cBody } : { coef: 1, body: c }]);
    const stem = `Phương trình vi phân ${m(`xy' = ${formatTerms([{ coef: 1, body: "y" }, { coef: a, body: "x" }])}`)} với điều kiện ${m(`y(1) = ${y0}`)} có nghiệm là`;
    const solution = [
      `Với ${m("x > 0")}: ${m(tex`y' = \dfrac{y}{x} ${a < 0 ? "-" : "+"} ${Math.abs(a)}`)}. Đặt ${m(tex`u = \dfrac{y}{x}`)}, ${m("y' = u + xu'")}: ${m(`xu' = ${a}`)}.`,
      `Suy ra ${m(tex`u = ${inner(a, "C")}`)}, tức ${yOpt(`x(${inner(a, "C")})`)} (nhân ${m("x")} với cả hằng số ${m("C")}).`,
      `Điều kiện ${m(`y(1) = ${y0}`)} cho ${m(`C = ${y0}`)}. Vậy ${yOpt(`x(${inner(a, y0)})`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: yOpt(`x(${inner(a, y0)})`),
      distractors: [
        yOpt(formatTerms([{ coef: a, body: tex`x\ln x` }, { coef: y0 }])),
        yOpt(`x(${inner(a, y0, "x")})`),
        yOpt(`${y0 === 1 ? "" : y0 === -1 ? "-" : y0}(${formatTerms([{ coef: a, body: tex`\ln x` }, { coef: 1, body: "x" }])})`),
        yOpt(`x(${inner(a, -y0)})`),
        ...(a !== 1 ? [yOpt(`x(${inner(1, y0)})`)] : []),
      ],
      solution,
      difficulty: 3,
    };
  }

  if (variant === "sqrt") {
    const a = rng.int(1, 6);
    const S = tex`\sqrt{\dfrac{y}{x}}`;
    const stem = `Phương trình vi phân ${m(tex`xy' = 2y - ${formatTerm(a, tex`\sqrt{xy}`)}`)} có nghiệm tổng quát là`;
    const solution = [
      `Với ${m("x, y > 0")}, đặt ${m(tex`u = \dfrac{y}{x}`)}: ${m(tex`u + xu' = 2u - ${formatTerm(a, tex`\sqrt{u}`)}`)}, tức ${m(tex`xu' = u - ${formatTerm(a, tex`\sqrt{u}`)}`)}.`,
      `Đặt ${m(tex`t = \sqrt{u}`)} (${m(tex`u = t^2`)}, ${m(tex`\mathrm{d}u = 2t\,\mathrm{d}t`)}): ${m(tex`\dfrac{2\,\mathrm{d}t}{t - ${a}} = \dfrac{${DX}}{x}`)}.`,
      `Tích phân: ${m(tex`2\ln|t - ${a}| = \ln x + C_1`)}, nên ${m(tex`(t - ${a})^2 = Cx`)}, tức ${m(tex`${S} - ${a} = C\sqrt{x}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: m(tex`${S} - ${a} = C\sqrt{x}`),
      distractors: [
        m(tex`${S} - ${a} = C + \sqrt{x}`),
        m(tex`${S} + ${a} = C\sqrt{x}`),
        m(tex`${S} + ${a} = C - \sqrt{x}`),
        m(tex`${S} - ${a} = Cx`),
      ],
      solution,
      difficulty: 3,
    };
  }

  const k = rng.int(1, 5);
  const xk = monomial("x", k);
  const stem = `Phương trình vi phân ${m(tex`xy' = y + ${formatTerm(k, "x")}\sin\dfrac{y}{x}`)} với điều kiện ${m(tex`y(1) = \dfrac{\pi}{2}`)} có nghiệm là`;
  const solution = [
    `Đặt ${m(tex`u = \dfrac{y}{x}`)}: ${m(tex`u + xu' = u + ${formatTerm(k, tex`\sin u`)}`)}, tức ${m(tex`\dfrac{\mathrm{d}u}{\sin u} = \dfrac{${formatTerm(k, DX)}}{x}`)}.`,
    `Tích phân: ${m(tex`\ln\left|\tan\dfrac{u}{2}\right| = ${formatTerm(k, tex`\ln x`)} + C_1`)}, nên ${m(tex`\tan\dfrac{u}{2} = C${xk}`)}.`,
    `Với ${m(tex`y(1) = \dfrac{\pi}{2}`)}: ${m(tex`u(1) = \dfrac{\pi}{2}`)} nên ${m(tex`C = \tan\dfrac{\pi}{4} = 1`)}. Vậy ${m(tex`\tan\dfrac{y}{2x} = ${xk}`)}, tức ${yOpt(tex`2x\arctan(${xk})`)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: yOpt(tex`2x\arctan(${xk})`),
    distractors: [
      yOpt(tex`x\arctan(${xk})`),
      yOpt(tex`2\arctan(${xk})`),
      ...(k !== 1 ? [yOpt(tex`2x\arctan(${arg(k)})`)] : []),
      yOpt(tex`2x\tan(${xk})`),
      yOpt(tex`2x\arctan(${xk}) + \dfrac{\pi}{2}`),
    ],
    solution,
    difficulty: 3,
  };
}

export const gt32 = defineMcqGenerator({
  id: "gt-3.2",
  code: "3.2",
  title: "Phương trình vi phân cấp 1 đẳng cấp",
  topic: TOPIC_ODE1,
  difficulty: 3,
  draft: ({ rng }) => homogeneousOde(rng),
});

// =============================================================================
// Dạng 3.3 — PTVP toàn phần
// =============================================================================

function exactOde(rng: Rng): McqDraft {
  if (rng.bool()) {
    const a = rng.int(1, 3);
    const b = rng.int(1, 3);
    const mm = rng.int(2, 3);
    const n = rng.int(1, 3);
    const c = rng.int(1, 2);
    const U = mono([["x", mm], ["y", n]]);
    const Usw = mono([["x", n], ["y", mm]]);
    const xs = `x${sin(c, "y")}`;
    const xc = `x${cos(c, "y")}`;
    const P = formatTerms([{ coef: a * mm, body: mono([["x", mm - 1], ["y", n]]) }, { coef: b, body: sin(c, "y") }]);
    const Q = formatTerms([{ coef: a * n, body: mono([["x", mm], ["y", n - 1]]) }, { coef: b * c, body: xc }]);
    const Py = formatTerms([{ coef: a * mm * n, body: mono([["x", mm - 1], ["y", n - 1]]) }, { coef: b * c, body: cos(c, "y") }]);
    const sol = (u: number, uBody: string, v: number, vBody: string) =>
      m(`${formatTerms([{ coef: u, body: uBody }, { coef: v, body: vBody }])} = C`);
    const stem = `Phương trình vi phân ${m(tex`\left(${P}\right)${DX} + \left(${Q}\right)${DY} = 0`)} có nghiệm tổng quát là`;
    const solution = [
      `Kiểm tra: ${m(tex`P'_y = ${Py} = Q'_x`)}, nên đây là PTVP toàn phần.`,
      `Tìm hàm thế: ${m(tex`U = \displaystyle\int P\,${DX} = ${formatTerms([{ coef: a, body: U }, { coef: b, body: xs }])} + \varphi(y)`)}; so sánh ${m(tex`U'_y`)} với ${m("Q")} được ${m(tex`\varphi'(y) = 0`)}.`,
      `Nghiệm tổng quát ${m("U(x, y) = C")}: ${sol(a, U, b, xs)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: sol(a, U, b, xs),
      distractors: [
        sol(a, U, b, xc),
        sol(2 * a, U, b, xs),
        sol(a, U, 2 * b, xs),
        ...(mm !== n ? [sol(a, Usw, b, xs)] : []),
        ...(c !== 1 ? [sol(a, U, b * c, xs)] : []),
        sol(a, U, -b, xs),
      ],
      solution,
    };
  }

  const a = rng.int(1, 3);
  const b = rng.int(1, 3);
  const p = rng.int(1, 3);
  const q = rng.int(1, 3);
  const [mm, n] = rng.shuffle([2, 3, 4]).slice(0, 2);
  const E = `e^{${formatTerms([{ coef: a, body: "x" }, { coef: b, body: "y" }])}}`;
  const P = formatTerms([{ coef: a, body: E }, { coef: p * mm, body: monomial("x", mm - 1) }]);
  const Q = formatTerms([{ coef: b, body: E }, { coef: q * n, body: monomial("y", n - 1) }]);
  const sol = (yDeg: number, xDeg: number, xSign: 1 | -1, cst: number) =>
    m(`${formatTerms([
      { coef: q, body: monomial("y", yDeg) },
      { coef: xSign * p, body: monomial("x", xDeg) },
      { coef: 1, body: E },
      { coef: cst },
    ])} = 0`);
  const stem = `Phương trình vi phân ${m(tex`\left(${P}\right)${DX} + \left(${Q}\right)${DY} = 0`)} với điều kiện ${m("y(0) = 0")} có nghiệm là`;
  const solution = [
    `Kiểm tra: ${m(tex`P'_y = ${formatTerm(a * b, E)} = Q'_x`)}, nên đây là PTVP toàn phần.`,
    `Hàm thế: ${m(`U(x, y) = ${formatTerms([{ coef: 1, body: E }, { coef: p, body: monomial("x", mm) }, { coef: q, body: monomial("y", n) }])}`)} (thử lại ${m("U'_x = P")}, ${m("U'_y = Q")}).`,
    `Nghiệm tổng quát ${m("U = C")}; với ${m("y(0) = 0")}: ${m("C = U(0, 0) = 1")}. Vậy ${sol(n, mm, 1, -1)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: sol(n, mm, 1, -1),
    distractors: [sol(mm, n, 1, -1), sol(n, mm, -1, -1), sol(n, mm, 1, 0), sol(mm, n, -1, -1), sol(n, mm, 1, 1)],
    solution,
  };
}

export const gt33 = defineMcqGenerator({
  id: "gt-3.3",
  code: "3.3",
  title: "Phương trình vi phân toàn phần",
  topic: TOPIC_ODE1,
  difficulty: 2,
  draft: ({ rng }) => exactOde(rng),
});

// =============================================================================
// Dạng 3.4 — PTVP tuyến tính cấp 1 và Bernoulli
// =============================================================================

function linearFirstOrder(rng: Rng): McqDraft {
  const variant = rng.pick(["powerRhs", "xyMinusY", "bernoulli"] as const);

  if (variant === "powerRhs") {
    const n = rng.int(2, 4);
    const a = rng.nonZero(-5, 5);
    const fc = (num: string, deg: number) => {
      const top = Math.abs(a) === 1 ? num : `${Math.abs(a)}(${num})`;
      return `${a < 0 ? "-" : ""}${frac(top, monomial("x", deg))}`;
    };
    const rhs = `${a < 0 ? "-" : ""}${frac(String(Math.abs(a)), monomial("x", n))}`;
    const stem = `Phương trình vi phân ${m(tex`y' + \dfrac{${n}}{x}y = ${rhs}`)} với điều kiện ${m("y(1) = 0")} có nghiệm là`;
    const solution = [
      `Thừa số tích phân ${m(tex`\mu(x) = e^{\int \frac{${n}}{x}\mathrm{d}x} = x^${n}`)}. Nhân hai vế với ${m(`x^${n}`)}: ${m(tex`(x^${n}y)' = ${a}`)}.`,
      `Suy ra ${m(`x^${n}y = ${formatTerms([{ coef: a, body: "x" }, { coef: 1, body: "C" }])}`)}. Điều kiện ${m("y(1) = 0")} cho ${m(`C = ${-a}`)}.`,
      `Vậy ${yOpt(fc("x - 1", n))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: yOpt(fc("x - 1", n)),
      distractors: [
        yOpt(fc("1 - x", n)),
        yOpt(fc("x - 1", n + 1)),
        yOpt(fc("1 - x", n + 1)),
        yOpt(fc("x - 1", n - 1)),
      ],
      solution,
    };
  }

  if (variant === "xyMinusY") {
    const k = rng.nonZero(-3, 3);
    const [g, G, sg] = rng.pick([
      [tex`\cos x`, tex`\sin x`, 1],
      [tex`\sin x`, tex`\cos x`, -1],
      ["e^x", "e^x", 1],
    ] as const);
    const opt = (coef: number, body: string, cBody = "Cx") => yOpt(formatTerms([{ coef, body }, { coef: 1, body: cBody }]));
    const stem = `Phương trình vi phân ${m(`xy' - y = ${formatTerm(k, `x^2${g}`)}`)} có nghiệm tổng quát là`;
    const solution = [
      `Với ${m(tex`x \ne 0`)}: ${m(tex`y' - \dfrac{y}{x} = ${formatTerm(k, `x${g}`)}`)}. Thừa số tích phân ${m(tex`\mu = e^{-\int \frac{\mathrm{d}x}{x}} = \dfrac{1}{x}`)}.`,
      `${m(tex`\left(\dfrac{y}{x}\right)' = ${formatTerm(k, g)}`)} nên ${m(tex`\dfrac{y}{x} = ${formatTerms([{ coef: k * sg, body: G }, { coef: 1, body: "C" }])}`)}.`,
      `Vậy ${opt(k * sg, `x${G}`)} (hằng số ${m("C")} cũng được nhân với ${m("x")}).`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(k * sg, `x${G}`),
      distractors: [
        opt(k * sg, `x${G}`, "C"),
        opt(-k * sg, `x${G}`),
        opt(k * sg, G),
        opt(k, `x${g}`),
        opt(k * sg, `x^2${G}`),
      ],
      solution,
    };
  }

  const mm = rng.int(2, 4);
  const k = rng.int(2, 4);
  const a = rng.pick([1, -1] as const);
  const inner = (s: 1 | -1) => (s === 1 ? "C + e^{x}" : "C - e^{-x}");
  const opt = (deg: number, s: 1 | -1) => m(tex`y^${mm} = \dfrac{1}{${monomial("x", deg)}\left(${inner(s)}\right)}`);
  const eq = tex`${mm}xy' + ${k}y = -${expBody(a)}${monomial("x", k + 1)}y^${mm + 1}`;
  const stem = `Phương trình vi phân ${m(eq)} có nghiệm tổng quát là`;
  const solution = [
    `Đây là phương trình Bernoulli. Chia hai vế cho ${m(`${mm}xy^${mm + 1}`)}: ${m(tex`y^{-${mm + 1}}y' + \dfrac{${k}}{${mm}x}y^{-${mm}} = -\dfrac{1}{${mm}}${expBody(a)}x^${k}`)}.`,
    `Đặt ${m(`z = y^{-${mm}}`)}, ${m(`z' = -${mm}y^{-${mm + 1}}y'`)}: ${m(tex`z' - \dfrac{${k}}{x}z = ${expBody(a)}x^${k}`)}.`,
    `Thừa số tích phân ${m(`x^{-${k}}`)}: ${m(tex`\left(x^{-${k}}z\right)' = ${expBody(a)}`)}, nên ${m(tex`z = x^${k}\left(${inner(a)}\right)`)}.`,
    `Vậy ${opt(k, a)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: opt(k, a),
    distractors: [
      opt(k, a === 1 ? -1 : 1),
      opt(k - 1, a),
      opt(k - 1, a === 1 ? -1 : 1),
      opt(k + 1, a),
      m(tex`y^${mm} = x^${k}\left(${inner(a)}\right)`),
    ],
    solution,
  };
}

export const gt34 = defineMcqGenerator({
  id: "gt-3.4",
  code: "3.4",
  title: "Phương trình vi phân tuyến tính cấp 1 và Bernoulli",
  topic: TOPIC_ODE1,
  difficulty: 3,
  draft: ({ rng }) => linearFirstOrder(rng),
});

// =============================================================================
// Dạng 3.5 — PTVP tuyến tính cấp 2 thuần nhất hệ số hằng
// =============================================================================

const homReal = (k1: number, k2: number) => `C_1${expBody(k1)} + C_2${expBody(k2)}`;
const homDouble = (k0: number) => `(C_1 + C_2x)${expBody(k0)}`;
function homComplex(alpha: number, beta: number): string {
  const inner = `C_1${cos(beta)} + C_2${sin(beta)}`;
  return alpha === 0 ? inner : `${expBody(alpha)}(${inner})`;
}

function generalHomogeneous(rng: Rng): McqDraft {
  const kind = rng.pick(["real", "double", "complex"] as const);
  if (kind === "real") {
    let k1 = 0;
    let k2 = 0;
    while (k1 === k2 || k1 + k2 === 0) {
      k1 = rng.nonZero(-5, 5);
      k2 = rng.nonZero(-5, 5);
    }
    [k1, k2] = [Math.min(k1, k2), Math.max(k1, k2)];
    const p = -(k1 + k2);
    const q = k1 * k2;
    const stem = `Phương trình vi phân ${m(ode2(p, q))} có nghiệm tổng quát là`;
    const solution = [
      `Phương trình đặc trưng ${m(charEq(p, q))} có hai nghiệm thực phân biệt ${m(`k_1 = ${k1}`)}, ${m(`k_2 = ${k2}`)}.`,
      `Vậy ${yOpt(homReal(k1, k2))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: yOpt(homReal(k1, k2)),
      distractors: [
        yOpt(homReal(-k1, -k2)),
        yOpt(`${expBody(k1)}(C_1${cos(Math.abs(k2))} + C_2${sin(Math.abs(k2))})`),
        yOpt(`C_1${monomial("x", k1)} + C_2${monomial("x", k2)}`),
        yOpt(homReal(-k1, k2)),
        yOpt(homReal(k1, -k2)),
      ],
      solution,
    };
  }
  if (kind === "double") {
    const k0 = rng.nonZero(-4, 4);
    const p = -2 * k0;
    const q = k0 * k0;
    const stem = `Phương trình vi phân ${m(ode2(p, q))} có nghiệm tổng quát là`;
    const solution = [
      `Phương trình đặc trưng ${m(charEq(p, q))} có nghiệm kép ${m(`k_0 = ${k0}`)}.`,
      `Vậy ${yOpt(homDouble(k0))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: yOpt(homDouble(k0)),
      distractors: [
        yOpt(homDouble(-k0)),
        yOpt(homReal(k0, -k0)),
        yOpt(`C_1 + C_2x${expBody(k0)}`),
        yOpt(homComplex(k0, Math.abs(k0))),
        yOpt(homDouble(2 * k0)),
      ],
      solution,
    };
  }
  const alpha = rng.nonZero(-3, 3);
  const beta = rng.int(1, 4);
  const p = -2 * alpha;
  const q = alpha * alpha + beta * beta;
  const stem = `Phương trình vi phân ${m(ode2(p, q))} có nghiệm tổng quát là`;
  const solution = [
    `Phương trình đặc trưng ${m(charEq(p, q))} có ${m(tex`\Delta' = ${-beta * beta} < 0`)}, hai nghiệm phức ${m(tex`k = ${alpha} \pm ${beta === 1 ? "" : beta}i`)}.`,
    `Với ${m(tex`\alpha = ${alpha}`)}, ${m(tex`\beta = ${beta}`)}: ${yOpt(homComplex(alpha, beta))}.`,
  ].join("\n\n");
  return {
    stem,
    correct: yOpt(homComplex(alpha, beta)),
    distractors: [
      yOpt(homComplex(-alpha, beta)),
      yOpt(homComplex(beta, Math.abs(alpha))),
      yOpt(homReal(alpha, beta)),
      yOpt(homComplex(0, beta)),
      ...(beta > 1 ? [yOpt(homComplex(alpha, beta * beta))] : []),
      yOpt(homComplex(alpha, 2 * beta)),
    ],
    solution,
  };
}

function cauchyHomogeneous(rng: Rng): McqDraft {
  const kind = rng.pick(["real", "double", "complex"] as const);
  const intro = (p: number, q: number, y0: number, y1: number) =>
    `Phương trình vi phân ${m(ode2(p, q))} với điều kiện ${m(`y(0) = ${y0}`)} và ${m(`y'(0) = ${y1}`)} có nghiệm là`;

  if (kind === "real") {
    let k1 = 0;
    let k2 = 0;
    let y0 = 0;
    let y1 = 0;
    let C1 = rat(0);
    let C2 = rat(0);
    do {
      k1 = rng.int(-4, 4);
      k2 = rng.int(-4, 4);
      y0 = rng.int(-3, 3);
      y1 = rng.int(-5, 5);
      if (k1 === k2 || k1 + k2 === 0) continue;
      C1 = rat(y1 - k2 * y0, k1 - k2);
      C2 = rat(k1 * y0 - y1, k1 - k2);
    } while (k1 === k2 || k1 + k2 === 0 || C1.isZero() || C2.isZero());
    const p = -(k1 + k2);
    const q = k1 * k2;
    const expr = (c1: Rational, e1: number, c2: Rational, e2: number) => {
      const terms = [
        { coef: c1, body: expBody(e1), k: e1 },
        { coef: c2, body: expBody(e2), k: e2 },
      ].sort((u, v) => (u.k === 0 ? -1 : v.k === 0 ? 1 : u.k - v.k));
      return combo(terms);
    };
    const W1 = rat(y1 + k2 * y0, k2 - k1);
    const W2 = rat(-k1 * y0 - y1, k2 - k1);
    const stem = intro(p, q, y0, y1);
    const solution = [
      `Phương trình đặc trưng ${m(charEq(p, q))} có nghiệm ${m(`k_1 = ${k1}`)}, ${m(`k_2 = ${k2}`)}: ${yOpt(homReal(k1, k2))}.`,
      `Điều kiện đầu: ${m(tex`\begin{cases} C_1 + C_2 = ${y0} \\ ${formatTerms([{ coef: k1, body: "C_1" }, { coef: k2, body: "C_2" }])} = ${y1} \end{cases}`)} cho ${m(`C_1 = ${C1.toLatex()}`)}, ${m(`C_2 = ${C2.toLatex()}`)}.`,
      `Vậy ${yOpt(expr(C1, k1, C2, k2))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: yOpt(expr(C1, k1, C2, k2)),
      distractors: [
        yOpt(expr(C1, -k1, C2, -k2)),
        yOpt(expr(W1, -k1, W2, -k2)),
        yOpt(expr(C2, k1, C1, k2)),
        yOpt(expr(C1, k1, C2.neg(), k2)),
        yOpt(expr(C1.neg(), k1, C2, k2)),
      ],
      solution,
    };
  }

  if (kind === "double") {
    const k0 = rng.nonZero(-3, 3);
    const y0 = rng.nonZero(-3, 3);
    let C2 = 0;
    let y1 = 0;
    while (C2 === 0) {
      y1 = rng.int(-6, 6);
      C2 = y1 - k0 * y0;
    }
    const p = -2 * k0;
    const q = k0 * k0;
    const expr = (c1: number, c2: number, k = k0) => `(${formatTerms([{ coef: c1 }, { coef: c2, body: "x" }])})${expBody(k)}`;
    const solution = [
      `Phương trình đặc trưng ${m(charEq(p, q))} có nghiệm kép ${m(`k_0 = ${k0}`)}: ${yOpt(homDouble(k0))}.`,
      `${m(`y(0) = C_1 = ${y0}`)}; ${m(tex`y'(0) = ${formatTerms([{ coef: k0, body: "C_1" }, { coef: 1, body: "C_2" }])} = ${y1}`)} nên ${m(`C_2 = ${C2}`)}.`,
      `Vậy ${yOpt(expr(y0, C2))}.`,
    ].join("\n\n");
    return {
      stem: intro(p, q, y0, y1),
      correct: yOpt(expr(y0, C2)),
      distractors: [
        yOpt(expr(y0, y1)),
        yOpt(expr(y0, -C2)),
        yOpt(expr(C2, y0)),
        yOpt(expr(y0, C2, -k0)),
        yOpt(expr(-y0, C2)),
        yOpt(expr(y0, 2 * C2)),
      ],
      solution,
    };
  }

  const alpha = rng.int(-2, 2);
  const beta = rng.int(1, 3);
  const y0 = rng.nonZero(-3, 3);
  let y1 = 0;
  let C2 = rat(0);
  while (C2.isZero()) {
    y1 = rng.int(-5, 5);
    C2 = rat(y1 - alpha * y0, beta);
  }
  const p = -2 * alpha;
  const q = alpha * alpha + beta * beta;
  const expr = (a: number, c1: Rational | number, c2: Rational | number) => {
    const inner = formatTerms([{ coef: c1, body: cos(beta) }, { coef: c2, body: sin(beta) }]);
    return a === 0 ? inner : `${expBody(a)}\\left(${inner}\\right)`;
  };
  const roots = alpha === 0 ? tex`k = \pm ${beta === 1 ? "" : beta}i` : tex`k = ${alpha} \pm ${beta === 1 ? "" : beta}i`;
  const solution = [
    `Phương trình đặc trưng ${m(charEq(p, q))} có nghiệm phức ${m(roots)}: ${yOpt(homComplex(alpha, beta))}.`,
    `${m(`y(0) = C_1 = ${y0}`)}; ${m(tex`y'(0) = ${formatTerms([{ coef: alpha, body: "C_1" }, { coef: beta, body: "C_2" }])} = ${y1}`)} nên ${m(`C_2 = ${C2.toLatex()}`)}.`,
    `Vậy ${yOpt(expr(alpha, y0, C2))}.`,
  ].join("\n\n");
  return {
    stem: intro(p, q, y0, y1),
    correct: yOpt(expr(alpha, y0, C2)),
    distractors: [
      yOpt(expr(alpha, y0, C2.neg())),
      ...(alpha !== 0 ? [yOpt(expr(-alpha, y0, C2)), yOpt(expr(alpha, y0, rat(y1, beta)))] : []),
      yOpt(expr(alpha, C2, y0)),
      ...(beta !== 1 ? [yOpt(expr(alpha, y0, rat((y1 - alpha * y0) * beta)))] : []),
      yOpt(expr(alpha, -y0, C2)),
      yOpt(expr(alpha, -y0, C2.neg())),
      yOpt(expr(alpha, y0, C2.mul(2))),
    ],
    solution,
  };
}

export const gt35 = defineMcqGenerator({
  id: "gt-3.5",
  code: "3.5",
  title: "Phương trình vi phân tuyến tính cấp 2 thuần nhất hệ số hằng",
  topic: TOPIC_ODE2,
  difficulty: 1,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? generalHomogeneous(rng) : cauchyHomogeneous(rng)),
});

// =============================================================================
// Dạng 3.6 — PTVP tuyến tính cấp 2 không thuần nhất
// =============================================================================

const LETTERS = ["A", "B", "C", "D", "E", "F"];

/** Đa thức hệ số bất định bậc n theo biến v, dùng các chữ cái từ vị trí `from`. */
function undetermined(n: number, v = "x", from = 0): string {
  return Array.from({ length: n + 1 }, (_, i) => `${LETTERS[from + i]}${monomial(v, n - i)}`).join(" + ");
}

function randomPoly(rng: Rng, n: number): number[] {
  return [rng.nonZero(-3, 3), ...Array.from({ length: n }, () => rng.int(-4, 4))];
}

function expPolyForm(s: number, alpha: number, n: number): string {
  const pre = `${monomial("x", s)}${expBody(alpha)}`;
  if (!pre) return undetermined(n);
  return n === 0 ? `A${pre}` : `${pre}(${undetermined(n)})`;
}

function trigTemplate(l: number, beta: number): string {
  if (l === 0) return `A${cos(beta)} + B${sin(beta)}`;
  return `(${undetermined(l)})${cos(beta)} + (${undetermined(l, "x", l + 1)})${sin(beta)}`;
}

function trigForm(s: number, alpha: number, l: number, beta: number, template = trigTemplate(l, beta)): string {
  const pre = `${monomial("x", s)}${expBody(alpha)}`;
  return pre ? tex`${pre}\left[${template}\right]` : template;
}

function identifyParticular(rng: Rng): McqDraft {
  const variant = rng.pick(["expPoly", "expPoly", "trig", "trig", "trap"] as const);
  const yStar = (s: string) => m(`y^* = ${s}`);

  if (variant === "expPoly") {
    const s = rng.int(0, 2);
    const alpha = rng.int(-2, 2);
    const n = rng.int(0, 2);
    let k1 = alpha;
    let k2 = alpha;
    if (s === 0) {
      do {
        k1 = rng.int(-3, 3);
        k2 = rng.int(-3, 3);
      } while (k1 === k2 || k1 === alpha || k2 === alpha);
    } else if (s === 1) {
      do {
        k2 = rng.int(-3, 3);
      } while (k2 === alpha);
    }
    const p = -(k1 + k2);
    const q = k1 * k2;
    const P = randomPoly(rng, n);
    const f =
      alpha === 0 ? poly(P) : n === 0 ? formatTerm(P[0], expBody(alpha)) : `${expBody(alpha)}(${poly(P)})`;
    const stem = `Phương trình vi phân ${m(ode2(p, q, f))} có dạng nghiệm riêng là`;
    const rootsText = k1 === k2 ? `nghiệm kép ${m(`k = ${k1}`)}` : `hai nghiệm ${m(`k_1 = ${k1}`)}, ${m(`k_2 = ${k2}`)}`;
    const multiplicity =
      s === 0
        ? `${m(tex`\alpha = ${alpha}`)} không là nghiệm của phương trình đặc trưng nên ${m("s = 0")}`
        : s === 1
          ? `${m(tex`\alpha = ${alpha}`)} là nghiệm đơn của phương trình đặc trưng nên ${m("s = 1")}`
          : `${m(tex`\alpha = ${alpha}`)} là nghiệm kép của phương trình đặc trưng nên ${m("s = 2")}`;
    const solution = [
      `Phương trình đặc trưng ${m(charEq(p, q))} có ${rootsText}.`,
      `Vế phải có dạng ${m(tex`e^{\alpha x}P_n(x)`)} với ${m(tex`\alpha = ${alpha}`)}, ${m(`n = ${n}`)}; ${multiplicity}.`,
      `Do đó ${m(tex`y^* = x^s e^{\alpha x}Q_n(x)`)}, tức ${yStar(expPolyForm(s, alpha, n))}.`,
    ].join("\n\n");
    const others = [0, 1, 2].filter((t) => t !== s);
    return {
      stem,
      correct: yStar(expPolyForm(s, alpha, n)),
      distractors: [
        ...others.map((t) => yStar(expPolyForm(t, alpha, n))),
        yStar(expPolyForm(s, alpha, n < 2 ? n + 1 : n - 1)),
        ...(alpha !== 0 ? [yStar(expPolyForm(s, 0, n)), yStar(expPolyForm(s, -alpha, n))] : []),
      ],
      solution,
    };
  }

  if (variant === "trig") {
    const alpha = rng.pick([-1, 0, 1, 2]);
    const beta = rng.int(1, 3);
    const s = rng.int(0, 1);
    let p: number;
    let q: number;
    let rootsText: string;
    if (s === 1) {
      p = -2 * alpha;
      q = alpha * alpha + beta * beta;
      rootsText = `nghiệm phức ${m(alpha === 0 ? tex`k = \pm ${beta === 1 ? "" : beta}i` : tex`k = ${alpha} \pm ${beta === 1 ? "" : beta}i`)}`;
    } else {
      let k1 = 0;
      let k2 = 0;
      while (k1 === k2) {
        k1 = rng.int(-3, 3);
        k2 = rng.int(-3, 3);
      }
      p = -(k1 + k2);
      q = k1 * k2;
      rootsText = `hai nghiệm thực ${m(`k_1 = ${Math.min(k1, k2)}`)}, ${m(`k_2 = ${Math.max(k1, k2)}`)}`;
    }
    const nP = rng.int(0, 2);
    const nQ = rng.int(0, 2);
    const l = Math.max(nP, nQ);
    const part = (deg: number, body: string) => {
      const c = randomPoly(rng, deg);
      return deg === 0 ? formatTerm(c[0], body) : `(${poly(c)})${body}`;
    };
    const inner = joinSigned([part(nP, cos(beta)), part(nQ, sin(beta))]);
    const f = alpha === 0 ? inner : tex`${expBody(alpha)}\left[${inner}\right]`;
    const stem = `Phương trình vi phân ${m(ode2(p, q, f))} có dạng nghiệm riêng là`;
    const z = alpha === 0 ? tex`\pm ${beta === 1 ? "" : beta}i` : tex`${alpha} \pm ${beta === 1 ? "" : beta}i`;
    const solution = [
      `Phương trình đặc trưng ${m(charEq(p, q))} có ${rootsText}.`,
      `Vế phải có dạng ${m(tex`e^{\alpha x}\left[P_n(x)\cos\beta x + Q_m(x)\sin\beta x\right]`)} với ${m(tex`\alpha \pm i\beta = ${z}`)}, ${m(`n = ${nP}`)}, ${m(`m = ${nQ}`)}, nên ${m(tex`l = \max(n, m) = ${l}`)}.`,
      `${m(tex`${z}`)} ${s === 1 ? "là" : "không là"} nghiệm của phương trình đặc trưng nên ${m(`s = ${s}`)}. Vậy ${yStar(trigForm(s, alpha, l, beta))}.`,
    ].join("\n\n");
    const mixed = `(${undetermined(nP)})${cos(beta)} + (${undetermined(nQ, "x", nP + 1)})${sin(beta)}`;
    return {
      stem,
      correct: yStar(trigForm(s, alpha, l, beta)),
      distractors: [
        yStar(trigForm(1 - s, alpha, l, beta)),
        ...(nP !== nQ ? [yStar(trigForm(s, alpha, Math.min(nP, nQ), beta)), yStar(trigForm(s, alpha, l, beta, mixed))] : []),
        yStar(trigForm(s, alpha, (l + 1) % 3, beta)),
        yStar(trigForm(1 - s, alpha, (l + 1) % 3, beta)),
        ...(alpha !== 0 ? [yStar(trigForm(s, 0, l, beta))] : []),
      ],
      solution,
    };
  }

  const p = rng.nonZero(-6, 6);
  const c = rng.nonZero(-9, 9);
  const eq = `${formatTerms([{ coef: 1, body: "y''" }, { coef: p, body: "y'" }, { coef: c }])} = 0`;
  const stem = `Phương trình vi phân ${m(eq)} có dạng nghiệm riêng là`;
  const solution = [
    `Viết lại ${m(`${formatTerms([{ coef: 1, body: "y''" }, { coef: p, body: "y'" }])} = ${-c}`)}: số hạng ${m(String(c))} là hằng số tự do (không phải ${m(`${c}y`)}).`,
    `Phương trình đặc trưng ${m(`${poly([1, p, 0], "k")} = 0`)} có nghiệm ${m("k = 0")} và ${m(`k = ${-p}`)}.`,
    `Vế phải là hằng số ${m(tex`= ${-c} \cdot e^{0x}`)}; ${m(tex`\alpha = 0`)} là nghiệm đơn nên ${m("s = 1")}: ${yStar("Ax")}.`,
  ].join("\n\n");
  return {
    stem,
    correct: yStar("Ax"),
    distractors: [yStar("A"), yStar("Ax^2"), yStar(`A${expBody(-p)}`), yStar(`Ax${expBody(-p)}`)],
    solution,
  };
}

function solveNonHomogeneous(rng: Rng): McqDraft {
  let k1 = 0;
  let k2 = 0;
  let gamma = 0;
  do {
    k1 = rng.int(-3, 3);
    k2 = rng.int(-3, 3);
    gamma = rng.int(-3, 4);
  } while (k1 === k2 || gamma === k1 || gamma === k2);
  [k1, k2] = [Math.min(k1, k2), Math.max(k1, k2)];
  const p = -(k1 + k2);
  const q = k1 * k2;
  const M = gamma * gamma + p * gamma + q;
  const a = rng.nonZero(-6, 6);
  const cs = rat(a, M);
  const rhs = formatTerm(a, expBody(gamma));
  const eq = ode2(p, q, rhs);
  const ystarLine = `Tìm ${m(tex`y^* = A${expBody(gamma)}`)} (vì ${m(`${gamma}`)} không là nghiệm của phương trình đặc trưng): thay vào được ${m(`${M}A = ${a}`)}, nên ${m(`A = ${cs.toLatex()}`)}.`;

  if (rng.bool()) {
    const general = (c: Rational | number, e1 = k1, e2 = k2, xFactor = false) =>
      yOpt(joinSigned([`C_1${expBody(e1)}`, `C_2${expBody(e2)}`, formatTerm(c, `${xFactor ? "x" : ""}${expBody(gamma)}`)]));
    const Mwrong = gamma * gamma - p * gamma + q;
    const stem = `Phương trình vi phân ${m(eq)} có nghiệm tổng quát là`;
    const solution = [
      `Phương trình đặc trưng ${m(charEq(p, q))} có nghiệm ${m(`k_1 = ${k1}`)}, ${m(`k_2 = ${k2}`)}: ${m(`y_{\\text{tn}} = ${homReal(k1, k2)}`)}.`,
      ystarLine,
      `Vậy ${general(cs)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: general(cs),
      distractors: [
        general(cs.neg()),
        general(a),
        ...(Mwrong !== 0 && Mwrong !== M ? [general(rat(a, Mwrong))] : []),
        general(cs, -k1, -k2),
        general(cs, k1, k2, true),
      ],
      solution,
    };
  }

  let y0 = 0;
  let y1 = 0;
  const solveC = (c: Rational, h0: number, h1: number) => {
    const r0 = rat(h0).sub(c);
    const r1 = rat(h1).sub(c.mul(gamma));
    return [r1.sub(r0.mul(k2)).div(k1 - k2), r0.mul(k1).sub(r1).div(k1 - k2)] as const;
  };
  let C: readonly [Rational, Rational];
  do {
    y0 = rng.int(-3, 3);
    y1 = rng.int(-5, 5);
    C = solveC(cs, y0, y1);
  } while (C[0].isZero() || C[1].isZero());
  const particular = (c: Rational, c1: Rational, c2: Rational) =>
    yOpt(
      combo([
        { coef: c, body: expBody(gamma) },
        { coef: c2, body: expBody(k2) },
        { coef: c1, body: expBody(k1) },
      ]),
    );
  const homOnly = solveC(rat(0), y0, y1);
  const neg = solveC(cs.neg(), y0, y1);
  const undivided = solveC(rat(a), y0, y1);
  const stem = `Phương trình vi phân ${m(eq)} với điều kiện ${m(`y(0) = ${y0}`)} và ${m(`y'(0) = ${y1}`)} có nghiệm là`;
  const solution = [
    `Phương trình đặc trưng ${m(charEq(p, q))} có nghiệm ${m(`k_1 = ${k1}`)}, ${m(`k_2 = ${k2}`)}.`,
    ystarLine,
    `Nghiệm tổng quát ${m(`y = ${joinSigned([`C_1${expBody(k1)}`, `C_2${expBody(k2)}`, formatTerm(cs, expBody(gamma))])}`)}. Thay điều kiện đầu vào nghiệm ĐẦY ĐỦ: ${m(`C_1 = ${C[0].toLatex()}`)}, ${m(`C_2 = ${C[1].toLatex()}`)}.`,
    `Vậy ${particular(cs, C[0], C[1])}.`,
  ].join("\n\n");
  return {
    stem,
    correct: particular(cs, C[0], C[1]),
    distractors: [
      particular(cs, homOnly[0], homOnly[1]),
      particular(cs.neg(), neg[0], neg[1]),
      particular(cs, C[1], C[0]),
      particular(rat(a), undivided[0], undivided[1]),
      particular(cs, C[0].neg(), C[1]),
      particular(cs, C[0], C[1].neg()),
    ],
    solution,
  };
}

export const gt36 = defineMcqGenerator({
  id: "gt-3.6",
  code: "3.6",
  title: "Phương trình vi phân tuyến tính cấp 2 không thuần nhất",
  topic: TOPIC_ODE2,
  difficulty: 2,
  draft: ({ rng, slot }) =>
    slot % 2 === 0 ? identifyParticular(rng) : { ...solveNonHomogeneous(rng), difficulty: 3 },
});

export const CHUONG_3 = [gt31, gt32, gt33, gt34, gt35, gt36];
