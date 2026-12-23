/**
 * Giải tích — CHƯƠNG 2: HÀM NHIỀU BIẾN (10 câu).
 * Dạng 2.1 → 2.5 theo docs/specs/cau_truc_sinh_de_giai_tich_kinh_te.md.
 */
import { formatTerm, formatTerms, monomial, normalizeSigns } from "../../math/latexFormat";
import { rat } from "../../math/rational";
import { defineMcqGenerator, type McqDraft } from "../mcq";
import type { Rng } from "../random";
import { coefFrac, frac, m, mono, point, tex } from "./helpers";

const DX = tex`\mathrm{d}x`;
const DY = tex`\mathrm{d}y`;

/** Ghép các phần đã có dấu (phần sau có thể bắt đầu bằng "-") bằng dấu cộng rồi chuẩn hóa. */
const joinSigned = (parts: string[]) => normalizeSigns(parts.filter((p) => p && p !== "0").join(" + ")) || "0";

// =============================================================================
// Dạng 2.1 — Đạo hàm riêng cấp 1 và vi phân toàn phần
// =============================================================================

const dzBrackets = (P: string, Q: string) => m(tex`\mathrm{d}z = \left[${P}\right]${DX} + \left[${Q}\right]${DY}`);

function totalDifferentialGeneral(rng: Rng): McqDraft {
  const variant = rng.pick(["sinComposite", "powerExp", "lnSqrt", "arctan"] as const);

  if (variant === "sinComposite") {
    const p = rng.int(1, 3);
    const q = rng.nonZero(-3, 3);
    const mm = rng.int(2, 5);
    const n = rng.int(2, 5);
    const inner = mono([["x", mm], ["y", n]]);
    const C = tex`\cos(${inner})`;
    const z = formatTerms([
      { coef: p, body: "x^2" },
      { coef: q, body: "xy" },
      { coef: 1, body: tex`\sin(${inner})` },
    ]);
    const P = (opts: { dropY?: boolean; xInsteadOfY?: boolean; negCos?: boolean } = {}) =>
      formatTerms([
        ...(opts.xInsteadOfY ? [{ coef: 2 * p + q, body: "x" }] : [{ coef: 2 * p, body: "x" }, { coef: q, body: "y" }]),
        { coef: opts.negCos ? -mm : mm, body: `${mono(opts.dropY ? [["x", mm - 1]] : [["x", mm - 1], ["y", n]])}${C}` },
      ]);
    const Q = (opts: { dropX?: boolean; yInsteadOfX?: boolean; negCos?: boolean } = {}) =>
      formatTerms([
        { coef: q, body: opts.yInsteadOfX ? "y" : "x" },
        { coef: opts.negCos ? -n : n, body: `${mono(opts.dropX ? [["y", n - 1]] : [["x", mm], ["y", n - 1]])}${C}` },
      ]);
    const stem = `Tìm vi phân toàn phần của hàm số ${m(`z = ${z}`)}.`;
    const solution = [
      `${m(tex`z'_x = ${P()}`)} (đạo hàm hàm hợp: ${m(tex`\left[\sin(${inner})\right]'_x = ${formatTerm(mm, mono([["x", mm - 1], ["y", n]]))}${C}`)}, giữ nguyên thừa số ${m(monomial("y", n))}).`,
      `${m(tex`z'_y = ${Q()}`)}.`,
      `Vậy ${m(tex`\mathrm{d}z = z'_x\,${DX} + z'_y\,${DY}`)}, tức ${dzBrackets(P(), Q())}.`,
    ].join("\n\n");
    return {
      stem,
      correct: dzBrackets(P(), Q()),
      distractors: [
        dzBrackets(P({ dropY: true }), Q()),
        dzBrackets(P({ dropY: true }), Q({ dropX: true })),
        dzBrackets(P({ xInsteadOfY: true }), Q()),
        dzBrackets(P(), Q({ yInsteadOfX: true })),
        dzBrackets(P({ negCos: true }), Q({ negCos: true })),
      ],
      solution,
    };
  }

  if (variant === "powerExp") {
    const k = rng.int(2, 4);
    const a = rng.pick([2, 3, 5, 7]);
    const xk = monomial("x", k);
    const xk1 = monomial("x", k - 1);
    const zx = formatTerm(k, tex`${xk1} \cdot ${a}^y`);
    const zy = tex`${xk} \cdot ${a}^y \ln ${a}`;
    const opt = (P: string, Q: string) => m(tex`\mathrm{d}z = ${P}\,${DX} + ${Q}\,${DY}`);
    const stem = `Tìm vi phân toàn phần của hàm số ${m(tex`z = ${xk} \cdot ${a}^y`)}.`;
    const solution = [
      `Coi ${m("y")} là hằng số: ${m(tex`z'_x = ${zx}`)}.`,
      `Coi ${m("x")} là hằng số và dùng ${m(tex`(a^y)' = a^y\ln a`)}: ${m(tex`z'_y = ${zy}`)}.`,
      `Vậy ${opt(zx, zy)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(zx, zy),
      distractors: [
        opt(zx, tex`${xk}y \cdot ${a}^{y - 1}`),
        opt(zx, tex`${xk} \cdot ${a}^y \ln y`),
        opt(zx, tex`${xk} \cdot ${a}^y`),
        opt(tex`${zx}\ln ${a}`, zy),
      ],
      solution,
    };
  }

  if (variant === "lnSqrt") {
    const p = rng.int(1, 4);
    const b = rng.nonZero(-4, 4);
    const L = formatTerms([{ coef: p, body: "x" }, { coef: b, body: "y" }]);
    const opt = (num: string, den: string) => m(tex`\mathrm{d}z = \dfrac{${num}}{${den}}`);
    const good = formatTerms([{ coef: p, body: DX }, { coef: b, body: DY }]);
    const stem = `Tìm vi phân toàn phần của hàm số ${m(tex`z = \ln\sqrt{${L}}`)}.`;
    const solution = [
      `Viết ${m(tex`z = \dfrac{1}{2}\ln(${L})`)}.`,
      `${m(tex`z'_x = \dfrac{${p}}{2(${L})}`)} và ${m(tex`z'_y = \dfrac{${b}}{2(${L})}`)}.`,
      `Vậy ${opt(good, `2(${L})`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(good, `2(${L})`),
      distractors: [
        opt(good, L),
        opt(formatTerms([{ coef: p, body: DX }, { coef: -b, body: DY }]), `2(${L})`),
        opt(good, tex`2\sqrt{${L}}`),
        opt(formatTerms([{ coef: p, body: DX }, { coef: -b, body: DY }]), L),
        opt(`${DX} + ${DY}`, `2(${L})`),
      ],
      solution,
    };
  }

  const k = rng.int(1, 3);
  const den = k === 1 ? "x^2 + y^2" : `x^2 + ${k * k}y^2`;
  const opt = (num: string, d = den) => m(tex`\mathrm{d}z = \dfrac{${num}}{${d}}`);
  const good = formatTerms([{ coef: k, body: tex`x\,${DY}` }, { coef: -k, body: tex`y\,${DX}` }]);
  const stem = `Tìm vi phân toàn phần của hàm số ${m(tex`z = \arctan\dfrac{${formatTerm(k, "y")}}{x}`)}.`;
  const solution = [
    `Với ${m(tex`u = \dfrac{${formatTerm(k, "y")}}{x}`)}: ${m(tex`z'_x = \dfrac{1}{1 + u^2} \cdot u'_x = \dfrac{x^2}{${den}} \cdot \left(-\dfrac{${formatTerm(k, "y")}}{x^2}\right) = -\dfrac{${formatTerm(k, "y")}}{${den}}`)}.`,
    `${m(tex`z'_y = \dfrac{x^2}{${den}} \cdot \dfrac{${k}}{x} = \dfrac{${formatTerm(k, "x")}}{${den}}`)}.`,
    `Vậy ${opt(good)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: opt(good),
    distractors: [
      opt(formatTerms([{ coef: k, body: tex`y\,${DX}` }, { coef: -k, body: tex`x\,${DY}` }])),
      ...(k !== 1 ? [opt(tex`x\,${DY} - y\,${DX}`), opt(good, `x^2 + ${k}y^2`)] : []),
      opt(formatTerms([{ coef: k, body: tex`x\,${DX}` }, { coef: -k, body: tex`y\,${DY}` }])),
      opt(formatTerms([{ coef: k, body: tex`x\,${DY}` }, { coef: k, body: tex`y\,${DX}` }])),
      opt(good, "1 + y^2"),
    ],
    solution,
  };
}

function totalDifferentialAtPoint(rng: Rng): McqDraft {
  if (rng.bool()) {
    const a = rng.nonZero(-3, 3);
    const k = rng.int(2, 3);
    const b = rng.nonZero(-3, 3);
    const c = rng.nonZero(-3, 3);
    const x0 = rng.pick([1, 2, -1]);
    const P = a * k * x0 ** (k - 1) + b;
    const Q = c * x0;
    const value = a * x0 ** k + b * x0 + c;
    const f = formatTerms([
      { coef: a, body: monomial("x", k) },
      { coef: b, body: tex`x\cos y` },
      { coef: c, body: "e^{xy}" },
    ]);
    const at = point(x0, 0);
    const opt = (expr: string) => m(tex`\mathrm{d}f${at} = ${expr}`);
    const lin = (p: number, q: number) => formatTerms([{ coef: p, body: DX }, { coef: q, body: DY }]);
    const stem = `Vi phân toàn phần của hàm số ${m(`f(x, y) = ${f}`)} tại điểm ${m(`M${at}`)} là`;
    const fx = formatTerms([
      { coef: a * k, body: monomial("x", k - 1) },
      { coef: b, body: tex`\cos y` },
      { coef: c, body: "ye^{xy}" },
    ]);
    const fy = formatTerms([
      { coef: -b, body: tex`x\sin y` },
      { coef: c, body: "xe^{xy}" },
    ]);
    const solution = [
      `${m(tex`f'_x = ${fx}`)} nên ${m(tex`f'_x${at} = ${P}`)} (vì ${m(tex`\cos 0 = 1`)}).`,
      `${m(tex`f'_y = ${fy}`)} nên ${m(tex`f'_y${at} = ${Q}`)} (vì ${m(tex`\sin 0 = 0`)}).`,
      `Vậy ${opt(lin(P, Q))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(lin(P, Q)),
      distractors: [
        opt(lin(P, -Q)),
        opt(lin(P - b, Q)),
        opt(lin(P, Q - b * x0)),
        opt(lin(Q, P)),
        opt(String(value)),
        opt(lin(P + b, Q)),
      ],
      solution,
    };
  }

  const pts: [number, number][] = [
    [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2],
  ];
  const [ux, uy] = rng.pick(pts);
  const x0 = ux * rng.sign();
  const y0 = uy * rng.sign();
  const R = x0 * x0 + y0 * y0;
  const at = point(x0, y0);
  const opt = (p: ReturnType<typeof rat>, q: ReturnType<typeof rat>) =>
    m(tex`\mathrm{d}f${at} = ${formatTerms([{ coef: p, body: DX }, { coef: q, body: DY }])}`);
  const P = rat(x0, R);
  const Q = rat(y0, R);
  const stem = `Vi phân toàn phần của hàm số ${m(tex`f(x, y) = \ln\sqrt{x^2 + y^2}`)} tại điểm ${m(`M${at}`)} là`;
  const solution = [
    `Viết ${m(tex`f = \dfrac{1}{2}\ln(x^2 + y^2)`)}: ${m(tex`f'_x = \dfrac{x}{x^2 + y^2}`)}, ${m(tex`f'_y = \dfrac{y}{x^2 + y^2}`)}.`,
    `Tại ${m(`M${at}`)}: ${m(`x_0^2 + y_0^2 = ${R}`)} nên ${m(tex`f'_x = ${P.toLatex()}`)} và ${m(tex`f'_y = ${Q.toLatex()}`)}.`,
    `Vậy ${opt(P, Q)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: opt(P, Q),
    distractors: [
      opt(P.mul(2), Q.mul(2)),
      opt(Q, P),
      opt(P, Q.neg()),
      opt(P.neg(), Q.neg()),
      opt(P.div(2), Q.div(2)),
    ],
    solution,
  };
}

export const gt21 = defineMcqGenerator({
  id: "gt-2.1",
  code: "2.1",
  title: "Đạo hàm riêng cấp 1 và vi phân toàn phần",
  topic: "Đạo hàm riêng và vi phân",
  difficulty: 1,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? totalDifferentialGeneral(rng) : totalDifferentialAtPoint(rng)),
});

// =============================================================================
// Dạng 2.2 — Đạo hàm riêng cấp 2 và vi phân cấp 2
// =============================================================================

const DX2 = tex`\mathrm{d}x^2`;
const DXDY = tex`\mathrm{d}x\,\mathrm{d}y`;
const DY2 = tex`\mathrm{d}y^2`;

function secondDifferential2D(rng: Rng): McqDraft {
  if (rng.bool(0.6)) {
    const a = rng.nonZero(-5, 5);
    const b = rng.nonZero(-5, 5);
    const c = rng.nonZero(-5, 5);
    const z = formatTerms([
      { coef: a, body: "x^3" },
      { coef: b, body: "y^2" },
      { coef: c, body: "xy" },
    ]);
    const opt = (xx: number, xy: number, yy: number) =>
      m(tex`\mathrm{d}^2z = ${formatTerms([
        { coef: xx, body: tex`x\,${DX2}` },
        { coef: xy, body: DXDY },
        { coef: yy, body: DY2 },
      ])}`);
    const stem = `Tìm vi phân cấp hai của hàm số ${m(`z = ${z}`)}.`;
    const solution = [
      `${m(tex`z'_x = ${formatTerms([{ coef: 3 * a, body: "x^2" }, { coef: c, body: "y" }])}`)}, ${m(tex`z'_y = ${formatTerms([{ coef: 2 * b, body: "y" }, { coef: c, body: "x" }])}`)}.`,
      `${m(tex`z''_{xx} = ${formatTerm(6 * a, "x")}`)}, ${m(tex`z''_{xy} = ${c}`)}, ${m(tex`z''_{yy} = ${2 * b}`)}.`,
      `Theo công thức ${m(tex`\mathrm{d}^2z = z''_{xx}\,${DX2} + 2z''_{xy}\,${DXDY} + z''_{yy}\,${DY2}`)} ta được ${opt(6 * a, 2 * c, 2 * b)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(6 * a, 2 * c, 2 * b),
      distractors: [
        opt(6 * a, c, 2 * b),
        opt(6 * a, -2 * c, 2 * b),
        opt(6 * a, -c, 2 * b),
        opt(6 * a, 2 * c, b),
        opt(3 * a, 2 * c, 2 * b),
      ],
      solution,
    };
  }

  const a = rng.nonZero(-4, 4);
  const xxTerm = (sign: 1 | -1) => `${coefFrac(sign * a, "y", "x^2")}\\,${DX2}`;
  const xyTerm = (factor: number) => `${coefFrac(factor * a, "", "x")}\\,${DXDY}`;
  const yyTerm = `${coefFrac(a, "", "x")}\\,${DY2}`;
  const opt = (...parts: string[]) => m(tex`\mathrm{d}^2z = ${joinSigned(parts)}`);
  const stem = `Tìm vi phân cấp hai của hàm số ${m(tex`z = ${formatTerm(a, tex`y\ln x`)}`)}.`;
  const solution = [
    `${m(tex`z'_x = ${coefFrac(a, "y", "x")}`)}, ${m(tex`z'_y = ${formatTerm(a, tex`\ln x`)}`)}.`,
    `${m(tex`z''_{xx} = ${coefFrac(-a, "y", "x^2")}`)}, ${m(tex`z''_{xy} = ${coefFrac(a, "", "x")}`)}, ${m(tex`z''_{yy} = 0`)}.`,
    `Do đó ${opt(xxTerm(-1), xyTerm(2))}.`,
  ].join("\n\n");
  return {
    stem,
    correct: opt(xxTerm(-1), xyTerm(2)),
    distractors: [
      opt(xxTerm(1), xyTerm(2)),
      opt(xxTerm(-1), xyTerm(1)),
      opt(xxTerm(-1), xyTerm(2), yyTerm),
      opt(xxTerm(1), xyTerm(1)),
    ],
    solution,
  };
}

function secondPartialAtPoint(rng: Rng): McqDraft {
  const pts: [number, number][] = [
    [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2],
  ];
  const [ux, uy] = rng.pick(pts);
  const x0 = ux * rng.sign();
  const y0 = uy * rng.sign();
  const R = x0 * x0 + y0 * y0;
  const withSqrt = rng.bool();
  const s = withSqrt ? 1 : 2;
  const which = rng.pick(["xx", "yy", "xy"] as const);
  const values = {
    xx: rat(s * (y0 * y0 - x0 * x0), R * R),
    yy: rat(s * (x0 * x0 - y0 * y0), R * R),
    xy: rat(-2 * s * x0 * y0, R * R),
  };
  const formulas = {
    xx: tex`\dfrac{${formatTerm(s, "(y^2 - x^2)")}}{(x^2 + y^2)^2}`,
    yy: tex`\dfrac{${formatTerm(s, "(x^2 - y^2)")}}{(x^2 + y^2)^2}`,
    xy: tex`-\dfrac{${2 * s}xy}{(x^2 + y^2)^2}`,
  };
  const correct = values[which];
  const label = `f''_{${which}}${point(x0, y0)}`;
  const opt = (v: ReturnType<typeof rat>) => m(`${label} = ${v.toLatex({ dfrac: true })}`);
  const f = withSqrt ? tex`\ln\sqrt{x^2 + y^2}` : tex`\ln(x^2 + y^2)`;
  const others = (["xx", "yy", "xy"] as const).filter((k) => k !== which).map((k) => values[k]);
  const fx = withSqrt ? tex`\dfrac{x}{x^2 + y^2}` : tex`\dfrac{2x}{x^2 + y^2}`;
  const fy = withSqrt ? tex`\dfrac{y}{x^2 + y^2}` : tex`\dfrac{2y}{x^2 + y^2}`;
  const stem = `Cho hàm số ${m(`f(x, y) = ${f}`)}. Giá trị của ${m(label)} là`;
  const solution = [
    `${m(tex`f'_x = ${fx}`)}, ${m(tex`f'_y = ${fy}`)}.`,
    `Đạo hàm tiếp: ${m(tex`f''_{${which}} = ${formulas[which]}`)}.`,
    `Tại ${m(point(x0, y0))}: ${m(`x_0^2 + y_0^2 = ${R}`)}, nên ${opt(correct)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: opt(correct),
    distractors: [
      ...others.map(opt),
      opt(withSqrt ? correct.mul(2) : correct.div(2)),
      opt(correct.mul(R)),
      opt(correct.neg()),
      opt(rat(s * x0, R)),
    ],
    solution,
  };
}

export const gt22 = defineMcqGenerator({
  id: "gt-2.2",
  code: "2.2",
  title: "Đạo hàm riêng cấp 2 và vi phân cấp 2",
  topic: "Đạo hàm riêng và vi phân",
  difficulty: 2,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? secondDifferential2D(rng) : secondPartialAtPoint(rng)),
});

// =============================================================================
// Dạng 2.3 — Đạo hàm riêng của hàm ẩn z = z(x, y)
// =============================================================================

function implicitDerivative(rng: Rng): McqDraft {
  const family = rng.pick(["expRatio", "expProduct", "cubic"] as const);
  const wrt = rng.pick(["x", "y"] as const);
  const opt = (num: string, den: string) => m(frac(num, den));
  const ask = `Đạo hàm riêng ${m(`z'_${wrt}`)} của hàm ẩn bằng`;
  const formula = `Với ${m("F(x, y, z) = 0")}: ${m(tex`z'_${wrt} = -\dfrac{F'_${wrt}}{F'_z}`)} (khi ${m(tex`F'_z \ne 0`)}).`;

  if (family === "expRatio") {
    const a = rng.int(1, 3);
    const E = tex`e^{\frac{z}{x}}`;
    const az = formatTerm(a, "z");
    const stem = `Cho hàm ẩn hai biến ${m("z = z(x, y)")} xác định bởi ${m(`${az} - y${E} = 0`)}. ${ask}`;
    const Fz = tex`F'_z = ${a} - \dfrac{y${E}}{x}`;
    if (wrt === "x") {
      const good = [tex`yz${E}`, tex`xy${E} - ${formatTerm(a, "x^2")}`] as const;
      const solution = [
        formula,
        `Đặt ${m(`F = ${az} - y${E}`)}: ${m(tex`F'_x = -y${E} \cdot \left(-\dfrac{z}{x^2}\right) = \dfrac{yz${E}}{x^2}`)}, ${m(Fz)}.`,
        `Suy ra ${m(tex`z'_x = -\dfrac{yz${E}/x^2}{${a} - y${E}/x} = ${frac(...good)}`)} (nhân tử và mẫu với ${m("x^2")}).`,
      ].join("\n\n");
      return {
        stem,
        correct: opt(...good),
        distractors: [
          opt(tex`yz${E}`, tex`${formatTerm(a, "x^2")} - xy${E}`),
          opt(tex`yz${E}`, tex`${formatTerm(a, "x^2")} + xy${E}`),
          opt(tex`xy${E}`, tex`${formatTerm(a, "x^2")} + xy${E}`),
          opt(E, tex`${formatTerm(a, "x^2")} - xy${E}`),
        ],
        solution,
      };
    }
    const good = [tex`x${E}`, tex`${formatTerm(a, "x")} - y${E}`] as const;
    const solution = [
      formula,
      `Đặt ${m(`F = ${az} - y${E}`)}: ${m(tex`F'_y = -${E}`)}, ${m(Fz)}.`,
      `Suy ra ${m(tex`z'_y = \dfrac{${E}}{${a} - y${E}/x} = ${frac(...good)}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(...good),
      distractors: [
        opt(tex`x${E}`, tex`y${E} - ${formatTerm(a, "x")}`),
        opt(E, tex`${formatTerm(a, "x")} - y${E}`),
        opt(tex`x${E}`, tex`${formatTerm(a, "x")} + y${E}`),
        opt(tex`z${E}`, tex`${formatTerm(a, "x")} - y${E}`),
      ],
      solution,
    };
  }

  if (family === "expProduct") {
    const a = rng.int(1, 3);
    const b = rng.int(1, 3);
    const c = rng.int(1, 3);
    const W = "e^{xyz}";
    const lhs = formatTerms([{ coef: a, body: "x" }, { coef: b, body: "y" }, { coef: c, body: "z" }]);
    const stem = `Cho hàm ẩn hai biến ${m("z = z(x, y)")} xác định bởi ${m(`${lhs} = ${W}`)}. ${ask}`;
    const den = `xy${W} - ${c}`;
    const [own, ownCoef, other, otherCoef] = wrt === "x" ? ["yz", a, "xz", b] : ["xz", b, "yz", a];
    const good = [`${ownCoef} - ${own}${W}`, den] as const;
    const solution = [
      formula,
      `Đặt ${m(`F = ${formatTerms([{ coef: 1, body: W }, { coef: -a, body: "x" }, { coef: -b, body: "y" }, { coef: -c, body: "z" }])}`)}: ${m(tex`F'_${wrt} = ${own}${W} - ${ownCoef}`)}, ${m(tex`F'_z = xy${W} - ${c}`)}.`,
      `Suy ra ${m(tex`z'_${wrt} = -\dfrac{${own}${W} - ${ownCoef}}{${den}} = ${frac(...good)}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(...good),
      distractors: [
        opt(`${own}${W} - ${ownCoef}`, den),
        opt(`${otherCoef} - ${other}${W}`, den),
        opt(den, `${ownCoef} - ${own}${W}`),
        opt(`${ownCoef} - ${W}`, `${W} - ${c}`),
        opt(`${ownCoef} - ${own}${W}`, `xy${W} + ${c}`),
      ],
      solution,
    };
  }

  const k = rng.int(1, 3);
  const stem = `Cho hàm ẩn hai biến ${m("z = z(x, y)")} xác định bởi ${m(`x^3 + y^3 + z^3 = ${formatTerm(3 * k, "xyz")}`)}. ${ask}`;
  const den = `z^2 - ${formatTerm(k, "xy")}`;
  const [mixed, sq, otherMixed, otherSq] = wrt === "x" ? ["yz", "x^2", "xz", "y^2"] : ["xz", "y^2", "yz", "x^2"];
  const good = [`${formatTerm(k, mixed)} - ${sq}`, den] as const;
  const solution = [
    formula,
    `Đặt ${m(`F = x^3 + y^3 + z^3 - ${formatTerm(3 * k, "xyz")}`)}: ${m(tex`F'_${wrt} = 3${sq} - ${formatTerm(3 * k, mixed)}`)}, ${m(tex`F'_z = 3z^2 - ${formatTerm(3 * k, "xy")}`)}.`,
    `Suy ra ${m(tex`z'_${wrt} = -\dfrac{${sq} - ${formatTerm(k, mixed)}}{${den}} = ${frac(...good)}`)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: opt(...good),
    distractors: [
      opt(`${sq} - ${formatTerm(k, mixed)}`, den),
      opt(`${formatTerm(k, otherMixed)} - ${otherSq}`, den),
      opt(den, `${formatTerm(k, mixed)} - ${sq}`),
      opt(`${formatTerm(k, mixed)} - ${sq}`, `z^2 + ${formatTerm(k, "xy")}`),
      opt(`${formatTerm(3 * k, mixed)} - ${sq}`, `z^2 - ${formatTerm(3 * k, "xy")}`),
    ],
    solution,
  };
}

export const gt23 = defineMcqGenerator({
  id: "gt-2.3",
  code: "2.3",
  title: "Đạo hàm riêng của hàm ẩn",
  topic: "Đạo hàm riêng và vi phân",
  difficulty: 3,
  draft: ({ rng }) => implicitDerivative(rng),
});

// =============================================================================
// Dạng 2.4 — Điểm dừng và cực trị tự do
// =============================================================================

const TOPIC_EXTREMA = "Cực trị hàm nhiều biến";
const M_ = (x: number, y: number, name = "M") => m(`${name}${point(x, y)}`);

function stationaryCubic(rng: Rng): McqDraft {
  // f = x³ + σy³ + 3kxy: điểm dừng (0; 0) và (-σk; -k).
  const k = rng.nonZero(-6, 6);
  const s = rng.sign();
  const f = rng.bool()
    ? formatTerms([{ coef: 1, body: "x^3" }, { coef: s, body: "y^3" }, { coef: 3 * k, body: "xy" }])
    : formatTerms([{ coef: 1, body: "x^3" }, { coef: 3 * k, body: "xy" }, { coef: s, body: "y^3" }]);
  const X = -s * k;
  const Y = -k;
  const pair = (x1: number, y1: number, x2: number, y2: number) => `${M_(x1, y1, "M_1")} và ${M_(x2, y2, "M_2")}`;
  const stem = `Các điểm dừng của hàm số ${m(`f(x, y) = ${f}`)} là`;
  const fx = formatTerms([{ coef: 3, body: "x^2" }, { coef: 3 * k, body: "y" }]);
  const fy = formatTerms([{ coef: 3 * s, body: "y^2" }, { coef: 3 * k, body: "x" }]);
  const solution = [
    `Hệ điểm dừng: ${m(tex`\begin{cases} f'_x = ${fx} = 0 \\ f'_y = ${fy} = 0 \end{cases}`)}, tức ${m(tex`y = ${coefFrac(rat(-1, k), "x^2", "")}`)} và ${m(tex`x = ${coefFrac(rat(-s, k), "y^2", "")}`)}.`,
    `Thế vào nhau: ${m(`${formatTerms([{ coef: s, body: "x^4" }, { coef: k ** 3, body: "x" }])} = 0`)}, suy ra ${m("x = 0")} hoặc ${m(`x = ${X}`)} (khi đó ${m(`y = ${Y}`)}).`,
    `Vậy hàm số có hai điểm dừng ${pair(0, 0, X, Y)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: pair(0, 0, X, Y),
    distractors: [
      pair(0, 0, -X, -Y),
      pair(0, 0, X, -Y),
      pair(0, 0, -X, Y),
      pair(0, 0, 3 * X, 3 * Y),
      pair(X, Y, 2 * X, 2 * Y),
      `Chỉ có điểm dừng ${M_(0, 0)}`,
    ],
    solution,
  };
}

function stationaryQuadratic(rng: Rng): McqDraft {
  let a = 0;
  let b = 0;
  let c = 0;
  do {
    a = rng.nonZero(-3, 3);
    b = rng.int(-4, 4);
    c = rng.nonZero(-3, 3);
  } while (4 * a * c - b * b === 0);
  let x0 = 0;
  let y0 = 0;
  while (x0 === 0 && y0 === 0) {
    x0 = rng.int(-3, 3);
    y0 = rng.int(-3, 3);
  }
  const d = -(2 * a * x0 + b * y0);
  const e = -(b * x0 + 2 * c * y0);
  const f = formatTerms([
    { coef: a, body: "x^2" },
    { coef: b, body: "xy" },
    { coef: c, body: "y^2" },
    { coef: d, body: "x" },
    { coef: e, body: "y" },
  ]);
  const delta = 4 * a * c - b * b;
  const minAt = (x: number, y: number) => `Hàm số đạt cực tiểu tại ${M_(x, y)}`;
  const maxAt = (x: number, y: number) => `Hàm số đạt cực đại tại ${M_(x, y)}`;
  const NONE = `Hàm số có điểm dừng ${M_(x0, y0)} nhưng không có cực trị`;
  const correct = delta < 0 ? NONE : a > 0 ? minAt(x0, y0) : maxAt(x0, y0);
  const stem = `Cho hàm số ${m(`f(x, y) = ${f}`)}. Khẳng định nào sau đây đúng?`;
  const verdict =
    delta < 0
      ? `${m(tex`\Delta < 0`)} nên ${M_(x0, y0)} không phải điểm cực trị.`
      : `${m(tex`\Delta > 0`)} và ${m(`A = ${2 * a} ${a > 0 ? ">" : "<"} 0`)} nên hàm số đạt cực ${a > 0 ? "tiểu" : "đại"} tại ${M_(x0, y0)}.`;
  const solution = [
    `Hệ điểm dừng: ${m(tex`\begin{cases} ${formatTerms([{ coef: 2 * a, body: "x" }, { coef: b, body: "y" }, { coef: d }])} = 0 \\ ${formatTerms([{ coef: b, body: "x" }, { coef: 2 * c, body: "y" }, { coef: e }])} = 0 \end{cases}`)} có nghiệm duy nhất ${M_(x0, y0)}.`,
    `${m(`A = f''_{xx} = ${2 * a}`)}, ${m(`B = f''_{xy} = ${b}`)}, ${m(`C = f''_{yy} = ${2 * c}`)}, ${m(tex`\Delta = AC - B^2 = ${delta}`)}.`,
    verdict,
  ].join("\n\n");
  const distractors =
    delta < 0
      ? [minAt(x0, y0), maxAt(x0, y0), minAt(y0, x0), maxAt(-x0, -y0)]
      : [
          a > 0 ? maxAt(x0, y0) : minAt(x0, y0),
          NONE,
          a > 0 ? minAt(-x0, -y0) : maxAt(-x0, -y0),
          a > 0 ? minAt(y0, x0) : maxAt(y0, x0),
          a > 0 ? maxAt(-x0, -y0) : minAt(-x0, -y0),
        ];
  return { stem, correct, distractors, solution, difficulty: 2 };
}

function extremumCubicCross(rng: Rng): McqDraft {
  const a = rng.int(2, 6);
  const b = rng.int(1, a - 1);
  const f = formatTerms([
    { coef: 1, body: "x^3" },
    { coef: 3, body: "xy^2" },
    { coef: -3 * (a * a + b * b), body: "x" },
    { coef: -6 * a * b, body: "y" },
  ]);
  const asks = {
    diff: { label: "x_0 - y_0", q: (x: number, y: number) => x - y },
    sum2: { label: "x_0 + 2y_0", q: (x: number, y: number) => x + 2 * y },
    sum: { label: "x_0 + y_0", q: (x: number, y: number) => x + y },
    twoDiff: { label: "2x_0 - y_0", q: (x: number, y: number) => 2 * x - y },
  } as const;
  const { label: qLabel, q } = asks[rng.pick(["diff", "sum2", "sum", "twoDiff"] as const)];
  const stem = `Cho hàm số ${m(tex`f(x, y) = ${f}`)} với ${m(tex`x \ge 0, y \ge 0`)}. Điểm cực tiểu ${m("M(x_0; y_0)")} của hàm số có ${m(qLabel)} bằng`;
  const solution = [
    `Hệ điểm dừng: ${m(tex`\begin{cases} 3x^2 + 3y^2 - ${3 * (a * a + b * b)} = 0 \\ 6xy - ${6 * a * b} = 0 \end{cases} \Leftrightarrow \begin{cases} x^2 + y^2 = ${a * a + b * b} \\ xy = ${a * b} \end{cases}`)}.`,
    `Với ${m(tex`x, y \ge 0`)} có hai điểm dừng ${M_(a, b, "M_1")} và ${M_(b, a, "M_2")}.`,
    `${m("A = 6x")}, ${m("B = 6y")}, ${m("C = 6x")}, ${m(tex`\Delta = 36(x^2 - y^2)`)}. Tại ${m("M_1")}: ${m(tex`\Delta = ${36 * (a * a - b * b)} > 0`)}, ${m(`A = ${6 * a} > 0`)} nên là điểm cực tiểu; tại ${m("M_2")}: ${m(tex`\Delta < 0`)} nên không phải cực trị.`,
    `Vậy ${m(`${qLabel} = ${q(a, b)}`)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: m(String(q(a, b))),
    distractors: [
      m(String(q(b, a))),
      m(String(q(-a, -b))),
      m(String(-q(b, a))),
      m(String(a + b)),
      m(String(q(a, b) + 1)),
      m(String(q(a, b) - 1)),
      m(String(q(a, b) + 2)),
    ],
    solution,
    difficulty: 3,
  };
}

function extremumQuartic(rng: Rng): McqDraft {
  const a = rng.int(1, 3);
  const b = rng.nonZero(-3, 3);
  const c = rng.int(-5, 5);
  const f = formatTerms([
    { coef: 1, body: "x^4" },
    { coef: -2 * a * a, body: "x^2" },
    { coef: b, body: "y^2" },
    { coef: c },
  ]);
  const P = (x: number) => m(point(x, 0));
  const statements = {
    minPair: `Hàm số đạt cực tiểu tại ${P(-a)} và ${P(a)}`,
    maxOrigin: `Hàm số chỉ đạt cực đại tại ${P(0)}`,
    maxOriginMinPair: `Hàm số đạt cực đại tại ${P(0)} và cực tiểu tại ${P(-a)}, ${P(a)}`,
    minOnlyPos: `Hàm số chỉ đạt cực tiểu tại ${P(a)}`,
    maxPair: `Hàm số đạt cực đại tại ${P(-a)} và ${P(a)}`,
    minOrigin: `Hàm số đạt cực tiểu tại ${P(0)}`,
    minOriginMaxPair: `Hàm số đạt cực tiểu tại ${P(0)} và cực đại tại ${P(-a)}, ${P(a)}`,
  };
  const correct = b > 0 ? statements.minPair : statements.maxOrigin;
  const stem = `Cho hàm số ${m(`f(x, y) = ${f}`)}. Khẳng định nào sau đây đúng?`;
  const analysis =
    b > 0
      ? `Tại ${P(0)}: ${m(`A = ${-4 * a * a}`)}, ${m(`C = ${2 * b}`)}, ${m(tex`\Delta < 0`)} nên không phải cực trị. Tại ${P(-a)} và ${P(a)}: ${m(`A = ${8 * a * a} > 0`)}, ${m(tex`\Delta = ${16 * a * a * b} > 0`)} nên đều là điểm cực tiểu.`
      : `Tại ${P(0)}: ${m(`A = ${-4 * a * a} < 0`)}, ${m(`C = ${2 * b}`)}, ${m(tex`\Delta = ${-8 * a * a * b} > 0`)} nên là điểm cực đại. Tại ${P(-a)} và ${P(a)}: ${m(`A = ${8 * a * a}`)}, ${m(`C = ${2 * b}`)}, ${m(tex`\Delta < 0`)} nên không phải cực trị.`;
  const solution = [
    `${m(tex`f'_x = 4x^3 - ${4 * a * a}x = 4x(x^2 - ${a * a})`)}, ${m(tex`f'_y = ${formatTerm(2 * b, "y")}`)}. Ba điểm dừng: ${P(0)}, ${P(-a)}, ${P(a)}.`,
    `${m(tex`A = 12x^2 - ${4 * a * a}`)}, ${m("B = 0")}, ${m(`C = ${2 * b}`)}.`,
    analysis,
  ].join("\n\n");
  return {
    stem,
    correct,
    distractors:
      b > 0
        ? [statements.maxOriginMinPair, statements.minOnlyPos, statements.maxPair, statements.minOrigin]
        : [statements.minOriginMaxPair, statements.minOrigin, statements.maxPair, statements.minPair],
    solution,
    difficulty: 3,
  };
}

function extremumSaddleOnly(rng: Rng): McqDraft {
  // f = s(x⁴ - y⁴ - 4a³x + 4b³y): điểm dừng duy nhất (a; b), Δ < 0.
  const a = rng.nonZero(-3, 3);
  const b = rng.nonZero(-3, 3);
  const s = rng.sign();
  const f = formatTerms([
    { coef: s, body: "x^4" },
    { coef: -s, body: "y^4" },
    { coef: -4 * s * a ** 3, body: "x" },
    { coef: 4 * s * b ** 3, body: "y" },
  ]);
  const stem = `Cho hàm số ${m(`f(x, y) = ${f}`)}. Khẳng định nào sau đây đúng?`;
  const correct = `Hàm số có điểm dừng ${M_(a, b)} nhưng không có cực trị`;
  const fx = formatTerms([{ coef: 4 * s, body: "x^3" }, { coef: -4 * s * a ** 3 }]);
  const fy = formatTerms([{ coef: -4 * s, body: "y^3" }, { coef: 4 * s * b ** 3 }]);
  const solution = [
    `${m(tex`f'_x = ${fx} = 0 \Leftrightarrow x = ${a}`)}; ${m(tex`f'_y = ${fy} = 0 \Leftrightarrow y = ${b}`)}. Điểm dừng duy nhất ${M_(a, b)}.`,
    `${m(`A = ${formatTerm(12 * s, "x^2")} = ${12 * s * a * a}`)}, ${m("B = 0")}, ${m(`C = ${formatTerm(-12 * s, "y^2")} = ${-12 * s * b * b}`)}, nên ${m(tex`\Delta = AC - B^2 = ${-144 * a * a * b * b} < 0`)}.`,
    `Vậy ${M_(a, b)} không phải điểm cực trị: hàm số không có cực trị.`,
  ].join("\n\n");
  return {
    stem,
    correct,
    distractors: [
      `Hàm số đạt cực tiểu tại ${M_(a, b)}`,
      `Hàm số đạt cực đại tại ${M_(a, b)}`,
      `Hàm số đạt cực tiểu tại ${M_(a, b, "M_1")} và cực đại tại ${M_(-a, -b, "M_2")}`,
      `Hàm số đạt cực tiểu tại ${M_(a, -b)}`,
    ],
    solution,
    difficulty: 3,
  };
}

function extremumProduct(rng: Rng): McqDraft {
  // f = x^p y^q (c - x - y), x, y > 0: cực đại tại (pc/s; qc/s), s = p + q + 1.
  const p = rng.int(1, 3);
  const q = rng.int(1, 3);
  const c = rng.int(1, 4);
  const s = p + q + 1;
  const f = tex`${monomial("x", p)}${monomial("y", q)}(${c} - x - y)`;
  const at = (x: ReturnType<typeof rat>, y: ReturnType<typeof rat>) => m(point(x, y));
  const good = at(rat(p * c, s), rat(q * c, s));
  const stem = `Cho hàm số ${m(`f(x, y) = ${f}`)} với ${m("x > 0, y > 0")}. Khẳng định nào sau đây đúng?`;
  const solution = [
    `Với ${m("x, y > 0")}, đặt ${m(`t = ${c} - x - y`)}: ${m(tex`f'_x = ${monomial("x", p - 1)}${monomial("y", q)}\left[${formatTerm(p, "t")} - x\right]`)}, ${m(tex`f'_y = ${monomial("x", p)}${monomial("y", q - 1)}\left[${formatTerm(q, "t")} - y\right]`)}.`,
    `Hệ điểm dừng cho ${m(`x = ${formatTerm(p, "t")}`)}, ${m(`y = ${formatTerm(q, "t")}`)}, ${m(`t = ${c} - ${formatTerm(p + q, "t")}`)}, suy ra ${m(`t = ${rat(c, s).toLatex()}`)} và điểm dừng ${good}.`,
    `Xét ${m(tex`g = \ln f`)} quanh điểm này: ${m(tex`g''_{xx} = -\dfrac{${p}}{x^2} - \dfrac{1}{t^2} < 0`)} và ${m(tex`g''_{xx}g''_{yy} - (g''_{xy})^2 > 0`)}; vì ${m("f > 0")} và ${m("f' = 0")} tại đó nên ${m("A < 0")}, ${m(tex`\Delta > 0`)}: hàm số đạt cực đại tại ${good}.`,
  ].join("\n\n");
  return {
    stem,
    correct: `Hàm số đạt cực đại tại ${good}`,
    distractors: [
      `Hàm số đạt cực tiểu tại ${good}`,
      ...(p !== q ? [`Hàm số đạt cực đại tại ${at(rat(q * c, s), rat(p * c, s))}`] : []),
      ...(c !== 1 ? [`Hàm số đạt cực đại tại ${at(rat(p, s), rat(q, s))}`] : []),
      `Hàm số đạt cực đại tại ${at(rat(p * c, p + q), rat(q * c, p + q))}`,
      `Hàm số đạt cực đại tại ${at(rat(p * c, s + 1), rat(q * c, s + 1))}`,
      `Hàm số không có cực trị`,
    ],
    solution,
    difficulty: 3,
  };
}

function extremumFourPoints(rng: Rng): McqDraft {
  // f = x³ - 3a²x + σ(y³ - 3b²y): cực tiểu tại (a; σb), cực đại tại (-a; -σb).
  const a = rng.int(1, 5);
  const b = rng.int(1, 5);
  const s = rng.sign();
  const f = formatTerms([
    { coef: 1, body: "x^3" },
    { coef: s, body: "y^3" },
    { coef: -3 * a * a, body: "x" },
    { coef: -3 * s * b * b, body: "y" },
  ]);
  const yMin = s * b;
  const P = (x: number, y: number) => m(point(x, y));
  const stem = `Cho hàm số ${m(`f(x, y) = ${f}`)}. Khẳng định nào sau đây đúng?`;
  const fy = formatTerms([{ coef: 3 * s, body: "y^2" }, { coef: -3 * s * b * b }]);
  const solution = [
    `${m(tex`f'_x = 3x^2 - ${3 * a * a} = 0 \Leftrightarrow x = \pm ${a}`)}, ${m(tex`f'_y = ${fy} = 0 \Leftrightarrow y = \pm ${b}`)}: có ${m("2 \\times 2 = 4")} điểm dừng.`,
    `${m("A = 6x")}, ${m("B = 0")}, ${m(`C = ${formatTerm(6 * s, "y")}`)}, ${m(tex`\Delta = ${formatTerm(36 * s, "xy")}`)}.`,
    `Tại ${P(a, yMin)}: ${m(tex`\Delta > 0, A > 0`)} → cực tiểu. Tại ${P(-a, -yMin)}: ${m(tex`\Delta > 0, A < 0`)} → cực đại. Tại ${P(a, -yMin)} và ${P(-a, yMin)}: ${m(tex`\Delta < 0`)} → không phải cực trị.`,
  ].join("\n\n");
  return {
    stem,
    correct: `Hàm số có 4 điểm dừng, đạt cực tiểu tại ${P(a, yMin)} và cực đại tại ${P(-a, -yMin)}`,
    distractors: [
      `Hàm số có 4 điểm dừng, đạt cực đại tại ${P(a, yMin)} và cực tiểu tại ${P(-a, -yMin)}`,
      `Hàm số có 4 điểm dừng và cả 4 điểm đều là điểm cực trị`,
      `Hàm số có 2 điểm dừng, đạt cực tiểu tại ${P(a, yMin)} và cực đại tại ${P(-a, -yMin)}`,
      `Hàm số có 4 điểm dừng, đạt cực tiểu tại ${P(a, -yMin)} và cực đại tại ${P(-a, yMin)}`,
    ],
    solution,
    difficulty: 3,
  };
}

export const gt24 = defineMcqGenerator({
  id: "gt-2.4",
  code: "2.4",
  title: "Điểm dừng và cực trị tự do của hàm hai biến",
  topic: TOPIC_EXTREMA,
  difficulty: 2,
  draft: ({ rng, slot }) => {
    switch (slot % 3) {
      case 0:
        return rng.bool() ? stationaryCubic(rng) : stationaryQuadratic(rng);
      case 1:
        return rng.bool() ? extremumCubicCross(rng) : extremumQuartic(rng);
      default:
        return rng.pick([extremumSaddleOnly, extremumProduct, extremumFourPoints])(rng);
    }
  },
});

// =============================================================================
// Dạng 2.5 — Cực trị có điều kiện
// =============================================================================

function constrainedLinear(rng: Rng): McqDraft {
  if (rng.bool()) {
    // f = ln(x² − 2ky) với x − y − c = 0 ⇒ y = x − c, g(x) = ln(x² − 2kx + 2kc), cực tiểu tại x = k.
    const k = rng.nonZero(-2, 2);
    const cs = [-4, -3, -2, -1, 1, 2, 3, 4].filter((c) => 2 * k * c - k * k > 0);
    const c = rng.pick(cs);
    const x0 = k;
    const y0 = k - c;
    const inner = formatTerms([{ coef: 1, body: "x^2" }, { coef: -2 * k, body: "y" }]);
    const constraint = formatTerms([{ coef: 1, body: "x" }, { coef: -1, body: "y" }, { coef: -c }]);
    const gInner = formatTerms([{ coef: 1, body: "x^2" }, { coef: -2 * k, body: "x" }, { coef: 2 * k * c }]);
    const P = M_(x0, y0, "");
    const stem = `Tìm cực trị của hàm số ${m(tex`f(x, y) = \ln(${inner})`)} với điều kiện ${m(`${constraint} = 0`)}. Hãy chọn khẳng định đúng.`;
    const solution = [
      `Từ điều kiện: ${m(`y = ${formatTerms([{ coef: 1, body: "x" }, { coef: -c }])}`)}. Thế vào: ${m(tex`g(x) = \ln(${gInner})`)}.`,
      `${m(tex`g'(x) = \dfrac{${formatTerms([{ coef: 2, body: "x" }, { coef: -2 * k }])}}{${gInner}} = 0 \Leftrightarrow x = ${k}`)}; biểu thức trong ${m(tex`\ln`)} tại đó bằng ${m(`${2 * k * c - k * k} > 0`)} (thỏa điều kiện xác định).`,
      `${m("g'")} đổi dấu từ âm sang dương qua ${m(`x = ${k}`)} nên hàm số đạt cực tiểu tại ${P}.`,
    ].join("\n\n");
    return {
      stem,
      correct: `Hàm ${m("f")} đạt cực tiểu tại ${P}`,
      distractors: [
        `Hàm ${m("f")} đạt cực đại tại ${P}`,
        `Hàm ${m("f")} có 2 cực trị`,
        `Hàm ${m("f")} không có cực trị`,
        `Hàm ${m("f")} đạt cực tiểu tại ${M_(x0, k + c, "")}`,
      ],
      solution,
    };
  }

  // f = x²(y − d) − 3t²x + c0 với x − y + d = 0 ⇒ g(x) = x³ − 3t²x + c0.
  const t = rng.int(1, 2);
  const d = rng.nonZero(-3, 3);
  const c0 = rng.int(-3, 3);
  const f = joinSigned([
    tex`x^2(${formatTerms([{ coef: 1, body: "y" }, { coef: -d }])})`,
    formatTerm(-3 * t * t, "x"),
    c0 === 0 ? "" : String(c0),
  ]);
  const constraint = formatTerms([{ coef: 1, body: "x" }, { coef: -1, body: "y" }, { coef: d }]);
  const Pmin = M_(t, t + d, "");
  const Pmax = M_(-t, -t + d, "");
  const stem = `Tìm cực trị của hàm số ${m(`f(x, y) = ${f}`)} với điều kiện ${m(`${constraint} = 0`)}. Hãy chọn khẳng định đúng.`;
  const solution = [
    `Từ điều kiện: ${m(`y = ${formatTerms([{ coef: 1, body: "x" }, { coef: d }])}`)}, nên ${m(`y - ${d < 0 ? `(${d})` : d} = x`)}. Thế vào: ${m(`g(x) = ${formatTerms([{ coef: 1, body: "x^3" }, { coef: -3 * t * t, body: "x" }, { coef: c0 }])}`)}.`,
    `${m(`g'(x) = 3x^2 - ${3 * t * t} = 0 \\Leftrightarrow x = \\pm ${t}`)}; ${m("g''(x) = 6x")}.`,
    `${m(`g''(${t}) > 0`)} → cực tiểu tại ${Pmin}; ${m(`g''(${-t}) < 0`)} → cực đại tại ${Pmax}.`,
  ].join("\n\n");
  return {
    stem,
    correct: `Hàm ${m("f")} đạt cực đại tại ${Pmax} và cực tiểu tại ${Pmin}`,
    distractors: [
      `Hàm ${m("f")} đạt cực tiểu tại ${Pmax} và cực đại tại ${Pmin}`,
      `Hàm ${m("f")} đạt cực đại tại ${Pmax} và tại ${Pmin}`,
      `Hàm ${m("f")} đạt cực tiểu tại ${Pmax} và tại ${Pmin}`,
      `Hàm ${m("f")} chỉ đạt cực tiểu tại ${Pmin}`,
    ],
    solution,
  };
}

function constrainedCircle(rng: Rng): McqDraft {
  const [p, q, h] = rng.pick([
    [3, 4, 5],
    [5, 12, 13],
    [6, 8, 10],
    [8, 15, 17],
  ] as const);
  const swap = rng.bool();
  const a = (swap ? q : p) * rng.sign();
  const b = (swap ? p : q) * rng.sign();
  const r = rng.pick([1, h]);
  const f = formatTerms([{ coef: a, body: "x" }, { coef: b, body: "y" }]);
  const Pp = m(point(rat(a * r, h), rat(b * r, h)));
  const Pm = m(point(rat(-a * r, h), rat(-b * r, h)));
  const Psw = m(point(rat(b * r, h), rat(a * r, h)));
  const stem = `Tìm cực trị của hàm số ${m(`f(x, y) = ${f}`)} với điều kiện ${m(`x^2 + y^2 = ${r * r}`)}. Hãy chọn khẳng định đúng.`;
  const lam = rat(h, 2 * r);
  const solution = [
    `Hàm Lagrange: ${m(tex`L = ${f} + \lambda(${r * r} - x^2 - y^2)`)}. Hệ ${m(tex`L'_x = ${a} - 2\lambda x = 0`)}, ${m(tex`L'_y = ${b} - 2\lambda y = 0`)} cho ${m(tex`x = \dfrac{${a}}{2\lambda}`)}, ${m(tex`y = \dfrac{${b}}{2\lambda}`)}.`,
    `Thế vào điều kiện: ${m(tex`\dfrac{${a * a + b * b}}{4\lambda^2} = ${r * r}`)} nên ${m(tex`\lambda = \pm ${lam.toLatex()}`)}.`,
    `${m(tex`\mathrm{d}^2L = -2\lambda(\mathrm{d}x^2 + \mathrm{d}y^2)`)}: với ${m(tex`\lambda = ${lam.toLatex()} > 0`)} được điểm cực đại ${Pp}; với ${m(tex`\lambda = -${lam.toLatex()} < 0`)} được điểm cực tiểu ${Pm}.`,
  ].join("\n\n");
  return {
    stem,
    correct: `Hàm ${m("f")} đạt cực đại tại ${Pp} và cực tiểu tại ${Pm}`,
    distractors: [
      `Hàm ${m("f")} đạt cực tiểu tại ${Pp} và cực đại tại ${Pm}`,
      `Hàm ${m("f")} đạt cực đại tại ${Pp} và tại ${Pm}`,
      `Hàm ${m("f")} đạt cực tiểu tại ${Pp} và tại ${Pm}`,
      `Hàm ${m("f")} đạt cực đại tại ${Psw} và cực tiểu tại ${Pm}`,
    ],
    solution,
  };
}

export const gt25 = defineMcqGenerator({
  id: "gt-2.5",
  code: "2.5",
  title: "Cực trị có điều kiện",
  topic: TOPIC_EXTREMA,
  difficulty: 3,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? constrainedLinear(rng) : constrainedCircle(rng)),
});

export const CHUONG_2 = [gt21, gt22, gt23, gt24, gt25];
