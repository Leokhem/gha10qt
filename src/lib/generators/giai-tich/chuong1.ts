/**
 * Giải tích — CHƯƠNG 1: HÀM SỐ MỘT BIẾN (14 câu).
 * Dạng 1.1 → 1.8 theo docs/specs/cau_truc_sinh_de_giai_tich_kinh_te.md.
 * (Dạng 1.9 — tích phân xác định & suy rộng — đã bỏ; Dạng 1.8 tăng lên 2 câu.)
 *
 * Nguyên tắc chung: chọn đáp án "đẹp" trước rồi dựng ngược đề; đáp án nhiễu
 * lấy từ các lỗi sai phổ biến nêu trong đặc tả, kèm phương án dự phòng.
 */
import { expBody, expOf, formatTerm, formatTerms, linearFactor, paren, poly } from "../../math/latexFormat";
import { Rational, rat, type RationalLike } from "../../math/rational";
import { defineMcqGenerator, type McqDraft } from "../mcq";
import type { Rng } from "../random";
import {
  addLimit,
  arg,
  coefFrac,
  cos,
  distinctPair,
  frac,
  lim,
  limitTex,
  m,
  sin,
  tex,
  type LimitValue,
} from "./helpers";

const TOPIC_LIMIT = "Giới hạn hàm số";

const pairOption = (l1: LimitValue, l2: LimitValue) =>
  `${m(`L_1 = ${limitTex(l1)}`)} và ${m(`L_2 = ${limitTex(l2)}`)}`;

const valueOption = (v: LimitValue | number) => m(typeof v === "number" ? String(v) : limitTex(v));

/** Viết số âm trong ngoặc khi làm phép nhân: (-2). */
const pn = (n: number) => (n < 0 ? `(${n})` : String(n));

// =============================================================================
// Dạng 1.1 — Giới hạn một bên và giới hạn tại vô cực
// =============================================================================

function oneSidedExpLimit(rng: Rng): McqDraft {
  const a = rng.int(1, 6);
  const b = rng.int(1, 4);
  const base = rng.pick(["e", "2", "3"]);
  const d = rng.nonZero(-2, 2);
  const k = rng.int(1, 3);
  const dk = d * k;
  const ab = rat(a, b);
  const L1 = rat(dk);
  const L2 = ab.add(dk);

  const powTex = tex`${base}^{\frac{1}{x}}`;
  const first = frac(String(a), `${b} + ${powTex}`);
  const second = frac(formatTerm(Math.abs(d), sin(k)), "x");
  const f = `${first} ${d < 0 ? "-" : "+"} ${second}`;

  const stem = `Tìm các giới hạn ${m(tex`L_1 = ${lim("0^+")} f(x)`)} và ${m(tex`L_2 = ${lim("0^-")} f(x)`)}, với ${m(`f(x) = ${f}`)}.`;
  const sinLimit =
    k === 1
      ? tex`\dfrac{\sin x}{x} \to 1`
      : tex`\dfrac{${sin(k)}}{x} = ${k} \cdot \dfrac{${sin(k)}}{${arg(k)}} \to ${k}`;
  const solution = [
    `Khi ${m(tex`x \to 0^+`)}: ${m(tex`\frac{1}{x} \to +\infty`)} nên ${m(tex`${powTex} \to +\infty`)}, suy ra ${m(tex`${first} \to 0`)}.`,
    `Khi ${m(tex`x \to 0^-`)}: ${m(tex`\frac{1}{x} \to -\infty`)} nên ${m(tex`${powTex} \to 0`)}, suy ra ${m(tex`${first} \to ${ab.toLatex()}`)}.`,
    `Mặt khác ${m(sinLimit)} khi ${m(tex`x \to 0`)}, nên số hạng thứ hai dần tới ${m(`${pn(d)} \\cdot ${k} = ${dk}`)}.`,
    `Vậy ${m(`L_1 = 0 ${dk < 0 ? "-" : "+"} ${Math.abs(dk)} = ${L1.toLatex()}`)} và ${m(`L_2 = ${ab.toLatex()} ${dk < 0 ? "-" : "+"} ${Math.abs(dk)} = ${L2.toLatex()}`)}.`,
  ].join("\n\n");

  return {
    stem,
    correct: pairOption(L1, L2),
    distractors: [
      pairOption(L2, L1),
      pairOption(rat(0), ab),
      pairOption(ab, rat(0)),
      ...(k !== 1 ? [pairOption(rat(d), ab.add(d))] : []),
      pairOption(L1, rat(a, b + 1).add(dk)),
      pairOption(L1, ab.sub(dk)),
    ],
    solution,
  };
}

function infinityExpLimit(rng: Rng): McqDraft {
  const [p, q] = distinctPair(() => rng.int(2, 5));
  const a = rng.int(1, 5);
  const b = rng.int(1, 5);
  const useSin = rng.bool();
  const k = rng.int(1, 3);
  const s = useSin ? 0 : 1;
  const ab = rat(a, b);
  const L1: LimitValue = p < q ? rat(s) : "+inf";
  const L2: LimitValue = ab.add(s);

  const fracPart = frac(`${a} + ${p}^x`, `${b} + ${q}^x`);
  const tail = useSin ? frac(sin(k), "x") : tex`x\sin\dfrac{1}{x}`;
  const expr = tex`\left(${fracPart} + ${tail}\right)`;
  const stem = `Tìm các giới hạn ${m(tex`L_1 = ${lim(tex`+\infty`)} ${expr}`)} và ${m(tex`L_2 = ${lim(tex`-\infty`)} ${expr}`)}.`;

  const inv = tex`\left(\frac{1}{${q}}\right)^x`;
  const ratio = rat(p, q);
  const divided = frac(
    formatTerms([{ coef: a, body: inv }, { coef: 1, body: tex`\left(${ratio.toLatex()}\right)^x` }]),
    formatTerms([{ coef: b, body: inv }, { coef: 1 }]),
  );
  const plusInf =
    p < q
      ? `Khi ${m(tex`x \to +\infty`)}, chia tử và mẫu cho ${m(`${q}^x`)}: ${m(tex`${fracPart} = ${divided} \to 0`)} vì ${m(tex`0 < ${ratio.toLatex()} < 1`)}.`
      : `Khi ${m(tex`x \to +\infty`)}, chia tử và mẫu cho ${m(`${q}^x`)}: ${m(tex`${fracPart} = ${divided} \to +\infty`)} vì ${m(tex`${ratio.toLatex()} > 1`)}.`;
  const tailLine = useSin
    ? `Vì ${m(tex`\left|${frac(sin(k), "x")}\right| \le \dfrac{1}{|x|} \to 0`)} nên ${m(tex`${frac(sin(k), "x")} \to 0`)} khi ${m(tex`x \to \pm\infty`)}.`
    : `Đặt ${m(tex`t = \frac{1}{x} \to 0`)}: ${m(tex`x\sin\dfrac{1}{x} = \dfrac{\sin t}{t} \to 1`)} khi ${m(tex`x \to \pm\infty`)}.`;
  const solution = [
    plusInf,
    `Khi ${m(tex`x \to -\infty`)}: ${m(`${p}^x \\to 0`)} và ${m(`${q}^x \\to 0`)} nên ${m(tex`${fracPart} \to ${ab.toLatex()}`)}.`,
    tailLine,
    `Vậy ${m(`L_1 = ${limitTex(L1)}`)} và ${m(`L_2 = ${limitTex(L2)}`)}.`,
  ].join("\n\n");

  return {
    stem,
    correct: pairOption(L1, L2),
    distractors: [
      pairOption(L2, L1),
      useSin ? pairOption(addLimit(L1, k), ab.add(k)) : pairOption(addLimit(L1, -1), ab),
      pairOption(L1, rat(s)),
      pairOption(L1, rat(a + 1, b + 1).add(s)),
      pairOption(L1, rat(b, a).add(s)),
      pairOption(L1, ab.add(s + 1)),
    ],
    solution,
  };
}

export const gt11 = defineMcqGenerator({
  id: "gt-1.1",
  code: "1.1",
  title: "Giới hạn một bên và giới hạn tại vô cực",
  topic: TOPIC_LIMIT,
  difficulty: 2,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? oneSidedExpLimit(rng) : infinityExpLimit(rng)),
});

// =============================================================================
// Dạng 1.2 — Vô định ∞ − ∞ chứa căn và 0/0 dùng VCB tương đương
// =============================================================================

function rootLimit(rng: Rng): McqDraft {
  const a = rng.pick([1, 2]);
  const mm = rng.nonZero(-4, 4);
  const b = 2 * a * mm;
  const c = rng.int(-5, 5);
  const minus = rng.bool();
  const radicand = poly([a * a, b, c]);
  const ax = formatTerm(a, "x");
  const sqrt = tex`\sqrt{${radicand}}`;
  const expr = minus ? `${ax} - ${sqrt}` : `${sqrt} - ${ax}`;
  const L1 = minus ? rat(-mm) : rat(mm);
  const L2: LimitValue = minus ? "-inf" : "+inf";

  const stem = `Tìm các giới hạn ${m(tex`L_1 = ${lim(tex`+\infty`)}\left(${expr}\right)`)} và ${m(tex`L_2 = ${lim(tex`-\infty`)}\left(${expr}\right)`)}.`;
  const a2x2 = formatTerm(a * a, "x^2");
  const conj = minus
    ? tex`${expr} = \dfrac{${a2x2} - \left(${radicand}\right)}{${ax} + ${sqrt}} = \dfrac{${formatTerms([{ coef: -b, body: "x" }, { coef: -c }])}}{${ax} + ${sqrt}}`
    : tex`${expr} = \dfrac{\left(${radicand}\right) - ${a2x2}}{${sqrt} + ${ax}} = \dfrac{${formatTerms([{ coef: b, body: "x" }, { coef: c }])}}{${sqrt} + ${ax}}`;
  const limitLine = tex`\dfrac{${minus ? -b : b}}{${a} + ${a}} = ${L1.toLatex()}`;
  const solution = [
    `Với ${m(tex`x \to +\infty`)}, nhân liên hợp: ${m(conj)}.`,
    `Chia cả tử và mẫu cho ${m("x > 0")}, biểu thức dần tới ${m(limitLine)}. Vậy ${m(`L_1 = ${L1.toLatex()}`)}.`,
    minus
      ? `Với ${m(tex`x \to -\infty`)}: ${m(tex`${ax} \to -\infty`)} và ${m(tex`-${sqrt} \to -\infty`)} nên ${m(tex`L_2 = -\infty`)} (đây không phải dạng vô định; lưu ý ${m(tex`\sqrt{x^2} = |x| = -x`)} khi ${m("x < 0")}).`
      : `Với ${m(tex`x \to -\infty`)}: ${m(tex`${sqrt} \to +\infty`)} và ${m(tex`-${ax} \to +\infty`)} nên ${m(tex`L_2 = +\infty`)} (đây không phải dạng vô định; lưu ý ${m(tex`\sqrt{x^2} = |x| = -x`)} khi ${m("x < 0")}).`,
  ].join("\n\n");

  return {
    stem,
    correct: pairOption(L1, L2),
    distractors: [
      pairOption(L1, L1.neg()),
      pairOption(L1.mul(2), L2),
      pairOption(L1.neg(), L2),
      pairOption(L1, minus ? "+inf" : "-inf"),
      pairOption(L1, rat(0)),
    ],
    solution,
  };
}

function equivalentInfinitesimal(rng: Rng): McqDraft {
  const variant = rng.pick(["lnTan", "expDiff", "mixed"] as const);

  if (variant === "lnTan") {
    const k = rng.pick([1, 2]);
    const n = k === 1 ? rng.int(1, 3) : rng.int(1, 2);
    const c = rng.int(1, 3);
    const L = c * n ** (2 * k);
    const tanPow = tex`\tan^{${2 * k}} ${arg(n)}`;
    const inner = formatTerms([{ coef: 1 }, { coef: c, body: tanPow }]);
    const den = k === 1 ? tex`x\sin x` : tex`x^2\sin^2 x`;
    const stem = `Tìm giới hạn ${m(tex`${lim("0")} \dfrac{\ln\left(${inner}\right)}{${den}}`)}.`;
    const pow = `x^{${2 * k}}`;
    const equiv = formatTerm(c, n === 1 ? pow : `(${n}x)^{${2 * k}}`);
    const solution = [
      `Khi ${m(tex`x \to 0`)}: ${m(tex`\tan ${arg(n)} \sim ${arg(n)}`)} nên ${m(tex`${formatTerm(c, tanPow)} \sim ${equiv} = ${formatTerm(L, pow)} \to 0`)}.`,
      `Do đó ${m(tex`\ln\left(${inner}\right) \sim ${formatTerm(c, tanPow)} \sim ${formatTerm(L, pow)}`)} (vì ${m(tex`\ln(1 + u) \sim u`)}).`,
      `Mẫu số: ${m(tex`${den} \sim ${pow}`)} (vì ${m(tex`\sin x \sim x`)}).`,
      `Vậy giới hạn bằng ${m(tex`\dfrac{${formatTerm(L, pow)}}{${pow}} = ${L}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: valueOption(L),
      distractors: [
        valueOption(c * n ** k),
        valueOption(c * n),
        valueOption(n ** (2 * k)),
        valueOption(rat(L, 2)),
        valueOption("+inf"),
        valueOption(0),
        valueOption(2 * L),
      ],
      solution,
      difficulty: 2,
    };
  }

  if (variant === "expDiff") {
    const [p, q] = rng.shuffle([2, 3, 5, 7]).slice(0, 2).sort((x, y) => y - x);
    const a = rng.nonZero(-4, 4);
    const c = rat(1, a);
    const lnpq = tex`\ln\dfrac{${p}}{${q}}`;
    const den = poly([1, a, 0]);
    const stem = `Tìm giới hạn ${m(tex`${lim("0")} \dfrac{${p}^x - ${q}^x}{${den}}`)}.`;
    const solution = [
      `Khi ${m(tex`x \to 0`)}: ${m(tex`${p}^x - ${q}^x = ${q}^x\left[\left(\frac{${p}}{${q}}\right)^x - 1\right] \sim x${lnpq}`)} (vì ${m(tex`${q}^x \to 1`)} và ${m(tex`\alpha^x - 1 \sim x\ln\alpha`)}).`,
      `Mẫu số: ${m(tex`${den} = x(${linearFactor(-a)}) \sim ${formatTerm(a, "x")}`)}.`,
      `Vậy giới hạn bằng ${m(tex`\dfrac{x${lnpq}}{${formatTerm(a, "x")}} = ${formatTerm(c, lnpq)}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: m(formatTerm(c, lnpq)),
      distractors: [
        m(formatTerm(c.neg(), lnpq)),
        m(formatTerm(a, lnpq)),
        m(lnpq),
        m(formatTerm(c, tex`\ln ${p * q}`)),
        m(rat(p - q, a).toLatex()),
        m("0"),
      ],
      solution,
      difficulty: 2,
    };
  }

  const a1 = rng.int(1, 5);
  let b1 = rng.int(1, 5);
  if (b1 === a1) b1 = a1 === 5 ? 1 : a1 + 1;
  const c1 = rng.int(-3, 3);
  const a2 = rng.nonZero(-4, 4);
  const b2 = rng.int(-3, 3);
  const c2 = rng.int(-3, 3);
  const num = formatTerms([
    { coef: a1, body: "x" },
    { coef: -1, body: sin(b1) },
    { coef: c1, body: tex`\sin^2 x` },
  ]);
  const den = formatTerms([
    { coef: a2, body: "x" },
    { coef: b2, body: tex`\arcsin^2 x` },
    { coef: c2, body: "x^2" },
  ]);
  const L = rat(a1 - b1, a2);
  const stem = `Tìm giới hạn ${m(tex`${lim("0")} \dfrac{${num}}{${den}}`)}.`;
  const solution = [
    `Khi ${m(tex`x \to 0`)}: ${m(tex`${sin(b1)} = ${arg(b1)} + o(x)`)}, còn ${m(tex`\sin^2 x`)}, ${m(tex`\arcsin^2 x`)} và ${m("x^2")} đều là VCB bậc cao hơn ${m("x")}.`,
    `Do đó tử số ${m(tex`= ${formatTerm(a1 - b1, "x")} + o(x)`)} và mẫu số ${m(tex`= ${formatTerm(a2, "x")} + o(x)`)}.`,
    `Vậy giới hạn bằng ${m(tex`\dfrac{${a1 - b1}}{${a2}} = ${L.toLatex()}`)}.`,
  ].join("\n\n");
  const extra: string[] = [];
  if (a2 + b2 + c2 !== 0) extra.push(m(rat(a1 - b1 + c1, a2 + b2 + c2).toLatex()));
  if (a2 + b2 !== 0) extra.push(m(rat(a1 - b1, a2 + b2).toLatex()));
  return {
    stem,
    correct: m(L.toLatex()),
    distractors: [
      m(rat(a1 + b1, a2).toLatex()),
      m(L.neg().toLatex()),
      m(rat(a1, a2).toLatex()),
      ...extra,
      m(rat(a2, a1 - b1).toLatex()),
      m("0"),
    ],
    solution,
  };
}

export const gt12 = defineMcqGenerator({
  id: "gt-1.2",
  code: "1.2",
  title: "Giới hạn vô định ∞ − ∞ chứa căn và 0/0 dùng VCB tương đương",
  topic: TOPIC_LIMIT,
  difficulty: 2,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? rootLimit(rng) : equivalentInfinitesimal(rng)),
});

// =============================================================================
// Dạng 1.3 — Giới hạn dạng vô định 1^∞
// =============================================================================

function fractionPowerLimit(rng: Rng): McqDraft {
  const linear = rng.bool(0.3);
  const a = rng.int(1, 3);
  const [b1, b2] = distinctPair(() => rng.int(-5, 5));
  const c1 = rng.int(-5, 5);
  const c2 = rng.int(-5, 5);
  const k = rng.nonZero(-3, 3);
  const r = rat(k * (b1 - b2), a);

  const numP = linear ? poly([a, b1]) : poly([a, b1, c1]);
  const denP = linear ? poly([a, b2]) : poly([a, b2, c2]);
  const expo = formatTerm(k, "x");
  const stem = `Tìm giới hạn ${m(tex`${lim(tex`\infty`)}\left(\dfrac{${numP}}{${denP}}\right)^{${expo}}`)}.`;

  const uMinus1 = linear ? String(b1 - b2) : poly([b1 - b2, c1 - c2]);
  const product = linear ? formatTerm(k * (b1 - b2), "x") : poly([k * (b1 - b2), k * (c1 - c2), 0]);
  const limitStep = r.den === a ? r.toLatex() : tex`\dfrac{${k * (b1 - b2)}}{${a}} = ${r.toLatex()}`;
  const kx = k === 1 ? "x" : k === -1 ? "(-x)" : k < 0 ? `(${k}x)` : `${k}x`;
  const solution = [
    `Đây là dạng vô định ${m(tex`1^\infty`)}: ${m(tex`\lim u^v = e^{\lim (u - 1)v}`)}.`,
    `Ở đây ${m(tex`u - 1 = \dfrac{${uMinus1}}{${denP}}`)} nên ${m(tex`(u - 1)\cdot ${kx} = \dfrac{${product}}{${denP}} \to ${limitStep}`)} khi ${m(tex`x \to \infty`)}.`,
    `Vậy giới hạn bằng ${m(expOf(r))}.`,
  ].join("\n\n");

  return {
    stem,
    correct: m(expOf(r)),
    distractors: [
      ...(!linear && c1 !== c2 ? [m(expOf(rat(k * (c1 - c2), a)))] : []),
      m("1"),
      m(expOf(r.neg())),
      ...(k !== 1 ? [m(expOf(rat(b1 - b2, a)))] : []),
      ...(a !== 1 ? [m(expOf(rat(k * (b1 - b2))))] : []),
      m(expOf(r.mul(2))),
      m(expOf(r.div(2))),
      m(expOf(r.add(1))),
    ],
    solution,
  };
}

function trigPowerLimit(rng: Rng): McqDraft {
  const variant = rng.pick(["sinPow", "cosOverX2", "cosCot2", "cosSinCot"] as const);
  const intro = `Đây là dạng vô định ${m(tex`1^\infty`)}: ${m(tex`\lim u^v = e^{\lim (u - 1)v}`)}.`;
  const signedFrac = (c: number, den: string) => tex`${c < 0 ? "-" : ""}\frac{${Math.abs(c)}}{${den}}`;

  if (variant === "sinPow") {
    const a = rng.nonZero(-3, 3);
    const b = rng.int(1, 3);
    const c = rng.nonZero(-3, 3);
    const r = rat(a * b * c);
    const base = formatTerms([{ coef: 1 }, { coef: a, body: sin(b) }]);
    const stem = `Tìm giới hạn ${m(tex`${lim("0")} \left(${base}\right)^{${signedFrac(c, "x")}}`)}.`;
    const solution = [
      intro,
      `Ở đây ${m(tex`(u - 1)v = ${formatTerm(a, sin(b))} \cdot \dfrac{${c}}{x} = ${formatTerm(a * c, frac(sin(b), "x"))} \to ${pn(a * c)} \cdot ${b} = ${a * b * c}`)} khi ${m(tex`x \to 0`)}.`,
      `Vậy giới hạn bằng ${m(expOf(r))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: m(expOf(r)),
      distractors: [
        ...(b !== 1 ? [m(expOf(rat(a * c)))] : []),
        m(expOf(r.neg())),
        m(expOf(rat(b * c))),
        m("1"),
        m(expOf(r.div(2))),
        m(expOf(rat(a * b))),
        m(expOf(r.mul(2))),
      ],
      solution,
    };
  }

  if (variant === "cosOverX2") {
    const a = rng.int(1, 4);
    const b = rng.nonZero(-3, 3);
    const r = rat(-a * a * b, 2);
    const stem = `Tìm giới hạn ${m(tex`${lim("0")} \left(${cos(a)}\right)^{${signedFrac(b, "x^2")}}`)}.`;
    const solution = [
      intro,
      `Ta có ${m(tex`${cos(a)} - 1 \sim -\dfrac{(${arg(a)})^2}{2} = ${coefFrac(rat(-a * a, 2), "x^2", "")}`)} khi ${m(tex`x \to 0`)}.`,
      `Suy ra ${m(tex`(u - 1)v \sim ${coefFrac(rat(-a * a, 2), "x^2", "")} \cdot \dfrac{${b}}{x^2} \to ${r.toLatex()}`)}.`,
      `Vậy giới hạn bằng ${m(expOf(r))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: m(expOf(r)),
      distractors: [
        m(expOf(r.neg())),
        m(expOf(rat(-a * a * b))),
        m(expOf(rat(-a * b, 2))),
        m("1"),
        m(expOf(rat(-a * b))),
        m(expOf(rat(-a * a * b, 4))),
      ],
      solution,
    };
  }

  if (variant === "cosCot2") {
    const a = rng.int(1, 4);
    const b = rng.int(1, 3);
    const r = rat(-a * a, 2 * b * b);
    const stem = `Tìm giới hạn ${m(tex`${lim("0")} \left(${cos(a)}\right)^{\cot^2 ${arg(b)}}`)}.`;
    const solution = [
      intro,
      `Ta có ${m(tex`${cos(a)} - 1 \sim ${coefFrac(rat(-a * a, 2), "x^2", "")}`)} và ${m(tex`\cot^2 ${arg(b)} = \dfrac{1}{\tan^2 ${arg(b)}} \sim \dfrac{1}{${formatTerm(b * b, "x^2")}}`)}.`,
      `Suy ra ${m(tex`(u - 1)v \to -\dfrac{${a * a}}{${2 * b * b}} = ${r.toLatex()}`)}.`,
      `Vậy giới hạn bằng ${m(expOf(r))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: m(expOf(r)),
      distractors: [
        m(expOf(r.neg())),
        m(expOf(rat(-a * a, b * b))),
        m(expOf(rat(-a, 2 * b))),
        m("1"),
        m(expOf(rat(-a * a, 2 * b))),
        m(expOf(rat(-a * a, 4 * b * b))),
      ],
      solution,
    };
  }

  const a = rng.nonZero(-3, 3);
  const b = rng.int(1, 3);
  const r = rat(a, b);
  const base = formatTerms([{ coef: 1, body: tex`\cos x` }, { coef: a, body: tex`\sin x` }]);
  const stem = `Tìm giới hạn ${m(tex`${lim("0")} \left(${base}\right)^{\cot ${arg(b)}}`)}.`;
  const solution = [
    intro,
    `Ta có ${m(tex`u - 1 = (\cos x - 1) ${a < 0 ? "-" : "+"} ${formatTerm(Math.abs(a), tex`\sin x`)} \sim ${formatTerm(a, "x")}`)} (vì ${m(tex`\cos x - 1 \sim -\frac{x^2}{2}`)} là VCB bậc cao hơn), còn ${m(tex`\cot ${arg(b)} \sim \dfrac{1}{${arg(b)}}`)}.`,
    `Suy ra ${m(tex`(u - 1)v \to ${b === 1 ? r.toLatex() : tex`\dfrac{${a}}{${b}} = ${r.toLatex()}`}`)}.`,
    `Vậy giới hạn bằng ${m(expOf(r))}.`,
  ].join("\n\n");
  return {
    stem,
    correct: m(expOf(r)),
    distractors: [
      m(expOf(rat(b, a))),
      m(expOf(r.neg())),
      m(expOf(rat(a * b))),
      m("1"),
      m(expOf(rat(a))),
      m(expOf(r.mul(2))),
    ],
    solution,
  };
}

export const gt13 = defineMcqGenerator({
  id: "gt-1.3",
  code: "1.3",
  title: "Giới hạn dạng vô định 1^∞",
  topic: TOPIC_LIMIT,
  difficulty: 2,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? fractionPowerLimit(rng) : trigPowerLimit(rng)),
});

// =============================================================================
// Dạng 1.4 — Quy tắc L'Hôpital
// =============================================================================

const rootOf = (k: number, inner: string) => (k === 2 ? tex`\sqrt{${inner}}` : tex`\sqrt[${k}]{${inner}}`);

function lhopitalLimit(rng: Rng): McqDraft {
  const variant = rng.pick(["roots1", "roots0", "taylor", "cubic"] as const);
  const intro = `Đây là dạng vô định ${m(tex`\frac{0}{0}`)}, áp dụng quy tắc L'Hôpital.`;

  if (variant === "roots1") {
    let mm: number;
    let n: number;
    if (rng.bool(0.3)) {
      const y = rng.pick([2025, 2026, 2027]);
      [mm, n] = rng.bool() ? [y, y + 1] : [y + 1, y];
    } else {
      [mm, n] = distinctPair(() => rng.int(2, 9));
    }
    const L = rat(n, mm);
    const stem = `Tìm giới hạn ${m(tex`${lim("1")} \dfrac{${rootOf(mm, "x")} - 1}{${rootOf(n, "x")} - 1}`)}.`;
    const solution = [
      intro,
      `${m(tex`${lim("1")} \dfrac{\left(${rootOf(mm, "x")}\right)'}{\left(${rootOf(n, "x")}\right)'} = ${lim("1")} \dfrac{\frac{1}{${mm}}x^{\frac{1}{${mm}} - 1}}{\frac{1}{${n}}x^{\frac{1}{${n}} - 1}} = \dfrac{1/${mm}}{1/${n}} = ${L.toLatex()}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: valueOption(L),
      distractors: [valueOption(rat(mm, n)), valueOption(1), valueOption(0), valueOption("+inf"), valueOption(rat(1, mm * n))],
      solution,
    };
  }

  if (variant === "roots0") {
    const mm = rng.pick([2, 3]);
    const n = rng.pick([2, 3]);
    const a = rng.int(1, 3);
    const b = rng.int(1, 3);
    const p = rng.int(1, 5);
    const q = rng.int(1, 5);
    const topD = rat(p, mm * a ** (mm - 1));
    const botD = rat(q, n * b ** (n - 1));
    const L = topD.div(botD);
    const num = `${rootOf(mm, `${a ** mm} + ${formatTerm(p, "x")}`)} - ${a}`;
    const den = `${rootOf(n, `${b ** n} + ${formatTerm(q, "x")}`)} - ${b}`;
    const stem = `Tìm giới hạn ${m(tex`${lim("0")} \dfrac{${num}}{${den}}`)}.`;
    const solution = [
      intro,
      `Đạo hàm tử: ${m(tex`\left(${rootOf(mm, `${a ** mm} + ${formatTerm(p, "x")}`)}\right)' = \dfrac{${p}}{${mm}${rootOf(mm, mm === 2 ? `${a ** mm} + ${formatTerm(p, "x")}` : tex`\left(${a ** mm} + ${formatTerm(p, "x")}\right)^{${mm - 1}}`)}} \to ${topD.toLatex()}`)} khi ${m(tex`x \to 0`)}.`,
      `Đạo hàm mẫu: ${m(tex`\left(${rootOf(n, `${b ** n} + ${formatTerm(q, "x")}`)}\right)' = \dfrac{${q}}{${n}${rootOf(n, n === 2 ? `${b ** n} + ${formatTerm(q, "x")}` : tex`\left(${b ** n} + ${formatTerm(q, "x")}\right)^{${n - 1}}`)}} \to ${botD.toLatex()}`)}.`,
      `Vậy giới hạn bằng ${m(tex`${topD.toLatex()} : ${botD.toLatex()} = ${L.toLatex()}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: valueOption(L),
      distractors: [
        valueOption(L.inv()),
        valueOption(rat(p * n, q * mm)),
        valueOption(rat(n * b ** (n - 1), mm * a ** (mm - 1))),
        valueOption(rat(p, q)),
        valueOption(rat(p * mm * a ** (mm - 1), q * n * b ** (n - 1))),
        valueOption(0),
        valueOption(1),
        valueOption("+inf"),
        valueOption(L.mul(2)),
        valueOption(L.add(1)),
      ],
      solution,
    };
  }

  if (variant === "taylor") {
    const n = rng.int(2, 6);
    const L = rat(-2, n - 1);
    const g = `${rootOf(n, `1 + ${n}x`)} - 1 - x`;
    const stem = `Tìm giới hạn ${m(tex`${lim("0")} \dfrac{x^2}{${g}}`)}.`;
    const solution = [
      `Đây là dạng vô định ${m(tex`\frac{0}{0}`)} cấp hai, áp dụng quy tắc L'Hôpital hai lần.`,
      `Đặt ${m(`g(x) = ${g}`)}: ${m(tex`g'(x) = (1 + ${n}x)^{\frac{1}{${n}} - 1} - 1`)} và ${m(tex`g''(x) = ${1 - n}(1 + ${n}x)^{\frac{1}{${n}} - 2}`)}, nên ${m(`g'(0) = 0`)}, ${m(`g''(0) = ${1 - n}`)}.`,
      `Tử số: ${m(tex`(x^2)'' = 2`)}. Vậy giới hạn bằng ${m(tex`\dfrac{2}{${1 - n}} = ${L.toLatex()}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: valueOption(L),
      distractors: [
        valueOption(L.neg()),
        valueOption(rat(-1, n - 1)),
        valueOption(rat(-2, n)),
        valueOption(rat(-(n - 1), 2)),
        valueOption(rat(2, n)),
        valueOption(0),
      ],
      solution,
    };
  }

  const a = rng.int(1, 3);
  const c = a ** 3 - a;
  const L = rat(1, 9 * a ** 4);
  const stem = `Tính giới hạn ${m(tex`${lim(String(-a))} \dfrac{\sqrt[3]{${linearFactor(c)}} + ${a}}{x^3 + ${a ** 3}}`)}.`;
  const solution = [
    `Tại ${m(`x = ${-a}`)}: ${m(tex`\sqrt[3]{${-a} ${c === 0 ? "" : `- ${c}`}} = \sqrt[3]{${-(a ** 3)}} = ${-a}`)} và ${m(`(${-a})^3 + ${a ** 3} = 0`)}, nên đây là dạng ${m(tex`\frac{0}{0}`)}.`,
    `Theo L'Hôpital: ${m(tex`${lim(String(-a))} \dfrac{\frac{1}{3}(${linearFactor(c)})^{-\frac{2}{3}}}{3x^2}`)}.`,
    `Tại ${m(`x = ${-a}`)}: ${m(tex`(${linearFactor(c)})^{-\frac{2}{3}} = (${-(a ** 3)})^{-\frac{2}{3}} = ${rat(1, a * a).toLatex()}`)} và ${m(`3x^2 = ${3 * a * a}`)}.`,
    `Vậy giới hạn bằng ${m(tex`\dfrac{1}{3} \cdot ${rat(1, a * a).toLatex()} \cdot ${rat(1, 3 * a * a).toLatex()} = ${L.toLatex()}`)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: valueOption(L),
    distractors: [
      valueOption(L.neg()),
      valueOption(rat(1, 9 * a * a)),
      valueOption(rat(-1, 9 * a * a)),
      valueOption(rat(1, 3 * a * a)),
      valueOption(rat(-1, 3 * a * a)),
      valueOption(rat(1, 3 * a ** 4)),
      valueOption(0),
    ],
    solution,
  };
}

export const gt14 = defineMcqGenerator({
  id: "gt-1.4",
  code: "1.4",
  title: "Giới hạn dùng quy tắc L'Hôpital",
  topic: TOPIC_LIMIT,
  difficulty: 3,
  draft: ({ rng }) => lhopitalLimit(rng),
});

// =============================================================================
// Dạng 1.5 — Tìm tham số m để hàm số liên tục
// =============================================================================

interface ContinuityFamily {
  g: string;
  L: number;
  wrongL: Rational;
  explain: string;
}

function continuityFamily(rng: Rng): ContinuityFamily {
  const kind = rng.pick(["expTaylor", "sinTan", "coshLike", "oneMinusCos", "lnSin"] as const);
  const limit0 = lim("0");
  switch (kind) {
    case "expTaylor": {
      const k = rng.pick([2, 4]);
      const L = (k * k) / 2;
      const g = frac(`e^{${k}x} - ${k}x - 1`, tex`\sin^2 x`);
      return {
        g,
        L,
        wrongL: rat(k * k),
        explain: `Khai triển ${m(tex`e^{${k}x} = 1 + ${k}x + \dfrac{${k * k}x^2}{2} + o(x^2)`)} nên tử số ${m(tex`\sim ${L}x^2`)}, còn ${m(tex`\sin^2 x \sim x^2`)}. Do đó ${m(tex`${limit0} ${g} = ${L}`)}.`,
      };
    }
    case "sinTan": {
      const p = rng.int(1, 3);
      const q = rng.int(1, 3);
      const L = p + q;
      const g = frac(tex`x${sin(p)} + ${formatTerm(q, tex`\tan^2 x`)}`, "x^2");
      return {
        g,
        L,
        wrongL: rat(p === 1 ? q : 1 + q),
        explain: `Khi ${m(tex`x \to 0`)}: ${m(tex`x${sin(p)} \sim ${formatTerm(p, "x^2")}`)} và ${m(tex`${formatTerm(q, tex`\tan^2 x`)} \sim ${formatTerm(q, "x^2")}`)}, nên ${m(tex`${limit0} ${g} = ${p} + ${q} = ${L}`)}.`,
      };
    }
    case "coshLike": {
      const k = rng.int(1, 3);
      const L = k * k;
      const g = frac(`${expBody(k)} + ${expBody(-k)} - 2`, "x^2");
      return {
        g,
        L,
        wrongL: rat(k * k, 2),
        explain: `Khai triển: ${m(tex`${expBody(k)} + ${expBody(-k)} - 2 = ${formatTerm(k * k, "x^2")} + o(x^2)`)} (các số hạng bậc nhất triệt tiêu nhau), nên ${m(tex`${limit0} ${g} = ${L}`)}.`,
      };
    }
    case "oneMinusCos": {
      const k = rng.pick([2, 4]);
      const L = (k * k) / 2;
      const g = frac(`1 - ${cos(k)}`, "x^2");
      return {
        g,
        L,
        wrongL: rat(k * k),
        explain: `Ta có ${m(tex`1 - ${cos(k)} \sim \dfrac{(${arg(k)})^2}{2} = ${formatTerm(L, "x^2")}`)}, nên ${m(tex`${limit0} ${g} = ${L}`)}.`,
      };
    }
    case "lnSin": {
      const q = rng.int(1, 2);
      const t = rng.int(1, 3);
      const p = q * t;
      const g = frac(tex`\ln(1 + ${formatTerm(p, "x")})`, sin(q));
      return {
        g,
        L: t,
        wrongL: rat(q, p),
        explain: `Ta có ${m(tex`\ln(1 + ${formatTerm(p, "x")}) \sim ${formatTerm(p, "x")}`)} và ${m(tex`${sin(q)} \sim ${arg(q)}`)}, nên ${m(tex`${limit0} ${g} = ${rat(p, q).toLatex()}`)}.`,
      };
    }
  }
}

const mOption = (value: Rational) => m(`m = ${value.toLatex()}`);
const NO_M = `Không tồn tại ${m("m")}`;

function continuityExists(rng: Rng): McqDraft {
  const fam = continuityFamily(rng);
  const styleB = rng.bool(0.4);
  let alpha: number;
  let beta: number;
  let mStar: number;
  let branch: string;
  let conds: [string, string];

  if (styleB) {
    const divisors = [1, 2, 3, -1, -2, -3].filter((d) => (fam.L - 1) % d === 0);
    alpha = rng.pick(divisors);
    mStar = (fam.L - 1) / alpha;
    beta = 1;
    branch = formatTerms([{ coef: 1, body: tex`\cos^2 x` }, { coef: alpha, body: "m" }]);
    conds = ["x < 0", tex`x \ge 0`];
  } else {
    alpha = rng.nonZero(-3, 3);
    mStar = rng.int(-3, 3);
    beta = fam.L - alpha * mStar;
    branch = formatTerms([{ coef: alpha, body: "m" }, { coef: beta }]);
    conds = [tex`x \ne 0`, "x = 0"];
  }

  const f = tex`f(x) = \begin{cases} ${fam.g}, & \text{khi } ${conds[0]} \\ ${branch}, & \text{khi } ${conds[1]} \end{cases}`;
  const stem = `Tìm ${m("m")} để hàm số ${m(f)} liên tục tại ${m("x = 0")}.`;
  const valueAt0 = formatTerms([{ coef: beta }, { coef: alpha, body: "m" }]);
  const solution = [
    fam.explain,
    styleB
      ? `Với ${m(tex`x \ge 0`)}: ${m(`f(x) = ${branch}`)} liên tục nên ${m(tex`${lim("0^+")} f(x) = f(0) = ${valueAt0}`)}. Hàm số liên tục tại ${m("x = 0")} khi và chỉ khi ${m(tex`${lim("0^-")} f(x) = f(0)`)}, tức ${m(`${valueAt0} = ${fam.L}`)}.`
      : `Hàm số liên tục tại ${m("x = 0")} khi và chỉ khi ${m(tex`${lim("0")} f(x) = f(0)`)}, tức ${m(`${branch} = ${fam.L}`)}.`,
    `Giải ra ${m(`m = ${mStar}`)}.`,
  ].join("\n\n");

  const distractors = [
    mOption(rat(fam.L)),
    mOption(fam.wrongL.sub(beta).div(alpha)),
    ...(mStar !== 0 ? [mOption(rat(-mStar))] : []),
    ...(styleB ? [mOption(rat(fam.L, alpha))] : [mOption(rat(fam.L + beta, alpha))]),
    mOption(rat(mStar + 1)),
    mOption(rat(mStar - 1)),
    mOption(rat(mStar + 2)),
  ];
  if (rng.bool()) distractors.splice(rng.int(0, 2), 0, NO_M);

  return { stem, correct: mOption(rat(mStar)), distractors, solution };
}

/** (sπ + c)/d với s = ±1, d > 0. */
function piOver(s: 1 | -1, c: number, d: number): string {
  if (d === 1) return formatTerms([{ coef: s, body: tex`\pi` }, { coef: c }]);
  const top = formatTerms([{ coef: 1, body: tex`\pi` }, { coef: s * c }]);
  return `${s < 0 ? "-" : ""}${frac(top, String(d))}`;
}

function continuityNone(rng: Rng): McqDraft {
  if (rng.bool(0.6)) {
    const x0 = rng.int(0, 3);
    const a = rng.nonZero(-3, 3);
    const b = rng.int(1, 3);
    const g = tex`\arctan\dfrac{1}{${linearFactor(x0)}}`;
    const branch = formatTerms([{ coef: a }, { coef: b, body: "m" }]);
    const f = tex`f(x) = \begin{cases} ${g}, & \text{khi } x \ne ${x0} \\ ${branch}, & \text{khi } x = ${x0} \end{cases}`;
    const stem = `Tìm ${m("m")} để hàm số ${m(f)} liên tục tại ${m(`x = ${x0}`)}.`;
    const solution = [
      `Khi ${m(tex`x \to ${x0}^+`)}: ${m(tex`\dfrac{1}{${linearFactor(x0)}} \to +\infty`)} nên ${m(tex`${g} \to \dfrac{\pi}{2}`)}.`,
      `Khi ${m(tex`x \to ${x0}^-`)}: ${m(tex`\dfrac{1}{${linearFactor(x0)}} \to -\infty`)} nên ${m(tex`${g} \to -\dfrac{\pi}{2}`)}.`,
      `Hai giới hạn một phía khác nhau nên không tồn tại ${m(tex`\lim_{x \to ${x0}} f(x)`)}. Do đó không có giá trị nào của ${m("m")} để ${m("f")} liên tục tại ${m(`x = ${x0}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: NO_M,
      distractors: [
        m(`m = ${piOver(1, -2 * a, 2 * b)}`),
        m(`m = ${piOver(-1, -2 * a, 2 * b)}`),
        mOption(rat(-a, b)),
        m(`m = ${piOver(1, -4 * a, 4 * b)}`),
      ],
      solution,
    };
  }

  const k = rng.int(1, 3);
  const alpha = rng.nonZero(-3, 3);
  const beta = rng.int(-3, 3);
  const g = frac(cos(k), "x");
  const branch = formatTerms([{ coef: alpha, body: "m" }, { coef: beta }]);
  const f = tex`f(x) = \begin{cases} ${g}, & \text{khi } x \ne 0 \\ ${branch}, & \text{khi } x = 0 \end{cases}`;
  const stem = `Tìm ${m("m")} để hàm số ${m(f)} liên tục tại ${m("x = 0")}.`;
  const solution = [
    `Khi ${m(tex`x \to 0`)}: ${m(tex`${cos(k)} \to 1`)} còn mẫu ${m(tex`x \to 0`)}, nên ${m(tex`${lim("0^+")} ${g} = +\infty`)} và ${m(tex`${lim("0^-")} ${g} = -\infty`)}.`,
    `Giới hạn của ${m("f")} tại ${m("x = 0")} không hữu hạn nên không có giá trị nào của ${m("m")} để ${m("f")} liên tục tại ${m("x = 0")}.`,
  ].join("\n\n");
  return {
    stem,
    correct: NO_M,
    distractors: [
      mOption(rat(1 - beta, alpha)),
      mOption(rat(k - beta, alpha)),
      mOption(rat(-beta, alpha)),
      mOption(rat(-1 - beta, alpha)),
      mOption(rat(2 - beta, alpha)),
      mOption(rat(3 - beta, alpha)),
    ],
    solution,
  };
}

export const gt15 = defineMcqGenerator({
  id: "gt-1.5",
  code: "1.5",
  title: "Tìm tham số để hàm số liên tục tại một điểm",
  topic: "Hàm số liên tục",
  difficulty: 2,
  draft: ({ rng, slot }) => (slot % 2 === 1 && rng.bool() ? continuityNone(rng) : continuityExists(rng)),
});

// =============================================================================
// Dạng 1.6 — Đạo hàm và vi phân cấp 1, cấp 2
// =============================================================================

const dyOption = (expr: string) => m(tex`\mathrm{d}y = ${expr}\,\mathrm{d}x`);
const d2yOption = (expr: string) => m(tex`\mathrm{d}^2y = ${expr}\,\mathrm{d}x^2`);

function firstDifferential(rng: Rng): McqDraft {
  const variant = rng.pick(["powerExp", "quotient", "arctanLn"] as const);

  if (variant === "powerExp") {
    const a = rng.int(2, 9);
    const ax = `${a}x`;
    const stem = `Tính vi phân của hàm số ${m(`y = (${ax})^x`)}.`;
    const solution = [
      `Lấy logarit hai vế: ${m(tex`\ln y = x\ln(${ax})`)}.`,
      `Đạo hàm hai vế theo ${m("x")}: ${m(tex`\dfrac{y'}{y} = \ln(${ax}) + x \cdot \dfrac{${a}}{${ax}} = \ln(${ax}) + 1`)}.`,
      `Suy ra ${m(tex`y' = (${ax})^x(\ln ${ax} + 1)`)} và ${dyOption(tex`(${ax})^x(\ln ${ax} + 1)`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: dyOption(tex`(${ax})^x(\ln ${ax} + 1)`),
      distractors: [
        dyOption(tex`(${ax})^x(\ln ${ax} + ${a})`),
        dyOption(tex`(\ln ${ax} + 1)`),
        dyOption(tex`(\ln ${ax} + ${a})`),
        dyOption(tex`${ax}(${ax})^{x - 1}`),
        dyOption(tex`(${ax})^x\ln ${ax}`),
      ],
      solution,
      difficulty: 2,
    };
  }

  if (variant === "quotient") {
    const a = rng.nonZero(-5, 5);
    const b = rng.int(1, 5);
    const E = expBody(a);
    const sq = tex`\sin^2 ${arg(b)}`;
    const opt = (inner: string, den = sq) => dyOption(tex`\dfrac{${E}\left(${inner}\right)}{${den}}`);
    const inner = formatTerms([{ coef: a, body: sin(b) }, { coef: -b, body: cos(b) }]);
    const stem = `Tính vi phân của hàm số ${m(tex`y = \dfrac{${E}}{${sin(b)}}`)}.`;
    const solution = [
      `Theo công thức đạo hàm thương: ${m(tex`y' = \dfrac{(${E})'${sin(b)} - ${E}(${sin(b)})'}{${sq}}`)}.`,
      `Với ${m(tex`(${E})' = ${formatTerm(a, E)}`)} và ${m(tex`(${sin(b)})' = ${formatTerm(b, cos(b))}`)} ta được ${m(tex`y' = \dfrac{${E}\left(${inner}\right)}{${sq}}`)}.`,
      `Vậy ${opt(inner)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(inner),
      distractors: [
        opt(formatTerms([{ coef: a, body: sin(b) }, { coef: b, body: cos(b) }])),
        opt(formatTerms([{ coef: b, body: cos(b) }, { coef: -a, body: sin(b) }])),
        ...(b !== 1 ? [opt(formatTerms([{ coef: a, body: sin(b) }, { coef: -1, body: cos(b) }]))] : []),
        ...(a !== 1 ? [opt(formatTerms([{ coef: 1, body: sin(b) }, { coef: -b, body: cos(b) }]))] : []),
        opt(inner, sin(b)),
      ],
      solution,
      difficulty: 2,
    };
  }

  const a = rng.int(2, 7);
  const a2 = a * a;
  const stem = `Tính vi phân của hàm số ${m(tex`y = \arctan\dfrac{\ln x}{${a}}`)}.`;
  const solution = [
    `${m(tex`y' = \dfrac{1}{1 + \left(\frac{\ln x}{${a}}\right)^2} \cdot \left(\dfrac{\ln x}{${a}}\right)' = \dfrac{${a2}}{${a2} + \ln^2 x} \cdot \dfrac{1}{${a}x} = \dfrac{${a}}{x(${a2} + \ln^2 x)}`)}.`,
    `Vậy ${dyOption(tex`\dfrac{${a}}{x(${a2} + \ln^2 x)}`)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: dyOption(tex`\dfrac{${a}}{x(${a2} + \ln^2 x)}`),
    distractors: [
      dyOption(tex`\dfrac{1}{x(${a2} + \ln^2 x)}`),
      dyOption(tex`\dfrac{${a}}{${a2} + \ln^2 x}`),
      dyOption(tex`\dfrac{1}{${a}x(1 + \ln^2 x)}`),
      dyOption(tex`\dfrac{${a2}}{x(${a2} + \ln^2 x)}`),
    ],
    solution,
    difficulty: 2,
  };
}

function secondDifferential(rng: Rng): McqDraft {
  const variant = rng.pick(["lnQuadratic", "arctanSquare", "expSquare", "lnLinear"] as const);

  if (variant === "lnQuadratic") {
    const a = rng.int(1, 6);
    const b = rng.int(1, 6);
    const inside = formatTerms([{ coef: a }, { coef: b, body: "x^2" }]);
    const D = `(${inside})^2`;
    const opt = (num: string, sign = "") => d2yOption(tex`${sign}\dfrac{${num}}{${D}}`);
    const correctNum = formatTerms([{ coef: 2 * a * b }, { coef: -2 * b * b, body: "x^2" }]);
    const bx = formatTerm(2 * b, "x");
    const stem = `Tính vi phân cấp hai của hàm số ${m(tex`y = \ln(${inside})`)}.`;
    const solution = [
      `${m(tex`y' = \dfrac{${bx}}{${inside}}`)}.`,
      `${m(tex`y'' = \dfrac{${2 * b}(${inside}) - ${bx} \cdot ${bx}}{${D}} = \dfrac{${correctNum}}{${D}}`)}.`,
      `Vậy ${opt(correctNum)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(correctNum),
      distractors: [
        opt(formatTerms([{ coef: 2 * b * b, body: "x^2" }, { coef: -2 * a * b }])),
        opt(formatTerms([{ coef: 2 * b * b, body: "x^2" }, { coef: 2 * a * b }])),
        opt(formatTerms([{ coef: 2 * b * b, body: "x^2" }, { coef: 2 * a * b }]), "-"),
        opt(String(2 * a * b)),
        opt(formatTerms([{ coef: 2 * a * b }, { coef: -4 * b * b, body: "x^2" }])),
      ],
      solution,
      difficulty: 2,
    };
  }

  if (variant === "arctanSquare") {
    const a = rng.int(1, 5);
    const inside = formatTerms([{ coef: 1 }, { coef: a * a, body: "x^4" }]);
    const D = `(${inside})^2`;
    const opt = (num: string) => d2yOption(tex`\dfrac{${num}}{${D}}`);
    const correctNum = formatTerms([{ coef: 2 * a }, { coef: -6 * a ** 3, body: "x^4" }]);
    const ax = formatTerm(2 * a, "x");
    const stem = `Tính vi phân cấp hai của hàm số ${m(tex`y = \arctan(${formatTerm(a, "x^2")})`)}.`;
    const solution = [
      `${m(tex`y' = \dfrac{${ax}}{${inside}}`)}.`,
      `${m(tex`y'' = \dfrac{${2 * a}(${inside}) - ${ax} \cdot ${formatTerm(4 * a * a, "x^3")}}{${D}} = \dfrac{${correctNum}}{${D}}`)}.`,
      `Vậy ${opt(correctNum)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(correctNum),
      distractors: [
        opt(formatTerms([{ coef: 6 * a ** 3, body: "x^4" }, { coef: -2 * a }])),
        opt(formatTerms([{ coef: 2 * a }, { coef: 6 * a ** 3, body: "x^4" }])),
        opt(String(2 * a)),
        opt(formatTerms([{ coef: 2 * a }, { coef: -2 * a ** 3, body: "x^4" }])),
      ],
      solution,
      difficulty: 2,
    };
  }

  if (variant === "expSquare") {
    // y = c·e^{a x^2}: y' = 2ac·x·e^{ax^2}, y'' = c(4a^2 x^2 + 2a)e^{ax^2}.
    const a = rng.nonZero(-4, 4);
    const c = rng.int(1, 3);
    const E = expBody(a, "x^2");
    const y = formatTerm(c, E);
    const opt = (x2: number, k: number) =>
      d2yOption(tex`\left(${formatTerms([{ coef: x2, body: "x^2" }, { coef: k }])}\right)${E}`);
    const stem = `Tính vi phân cấp hai của hàm số ${m(`y = ${y}`)}.`;
    const solution = [
      `${m(tex`y' = ${formatTerm(2 * a * c, `x${E}`)}`)}.`,
      `${m(tex`y'' = ${formatTerm(2 * a * c, E)} + ${paren(formatTerm(2 * a * c, "x"))} \cdot ${paren(formatTerm(2 * a, "x"))}${E} = \left(${formatTerms([{ coef: 4 * a * a * c, body: "x^2" }, { coef: 2 * a * c }])}\right)${E}`)}.`,
      `Vậy ${opt(4 * a * a * c, 2 * a * c)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(4 * a * a * c, 2 * a * c),
      distractors: [
        opt(4 * a * a * c, -2 * a * c),
        opt(2 * a * a * c, 2 * a * c),
        opt(4 * a * a * c, 0),
        opt(4 * a * c, 2 * a * c),
        opt(-4 * a * a * c, 2 * a * c),
      ],
      solution,
      difficulty: 2,
    };
  }

  // y = ln(a + bx): y' = b/(a + bx), y'' = -b^2/(a + bx)^2.
  const a = rng.int(1, 6);
  const b = rng.nonZero(-6, 6);
  const inside = formatTerms([{ coef: a }, { coef: b, body: "x" }]);
  const opt = (num: number, power = 2) =>
    d2yOption(coefFrac(num, "", power === 1 ? `(${inside})` : `(${inside})^${power}`));
  const stem = `Tính vi phân cấp hai của hàm số ${m(tex`y = \ln(${inside})`)}.`;
  const solution = [
    `${m(tex`y' = ${coefFrac(b, "", `(${inside})`)}`)}.`,
    `${m(tex`y'' = ${coefFrac(-b * b, "", `(${inside})^2`)}`)}.`,
    `Vậy ${opt(-b * b)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: opt(-b * b),
    distractors: [opt(b * b), opt(-b), opt(-b * b, 1), opt(-1), opt(b), opt(-2 * b * b)],
    solution,
    difficulty: 2,
  };
}

export const gt16 = defineMcqGenerator({
  id: "gt-1.6",
  code: "1.6",
  title: "Đạo hàm và vi phân cấp 1, cấp 2 của hàm một biến",
  topic: "Đạo hàm và vi phân",
  difficulty: 1,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? firstDifferential(rng) : secondDifferential(rng)),
});

// =============================================================================
// Dạng 1.7 — Tích phân bất định cơ bản
// =============================================================================

const intOption = (expr: string) => m(`I = ${expr} + C`);

function basicIntegral(rng: Rng): McqDraft {
  const variant = rng.pick(["reciprocal", "trig", "exponential", "partialFractions"] as const);

  if (variant === "reciprocal") {
    const a = rng.pick([2, 3, 4, 5, 7]);
    const b = rng.nonZero(-9, 9);
    const lin = formatTerms([{ coef: a, body: "x" }, { coef: b }]);
    const stem = `Tính ${m(tex`I = \displaystyle\int \dfrac{\mathrm{d}x}{${lin}}`)}.`;
    const solution = [
      `Đổi biến tuyến tính ${m(`t = ${lin}`)}, ${m(tex`\mathrm{d}t = ${a}\,\mathrm{d}x`)}: ${m(tex`I = \dfrac{1}{${a}}\displaystyle\int \dfrac{\mathrm{d}t}{t} = \dfrac{\ln|t|}{${a}} + C`)}.`,
      `Vậy ${intOption(tex`\dfrac{\ln|${lin}|}{${a}}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: intOption(tex`\dfrac{\ln|${lin}|}{${a}}`),
      distractors: [
        intOption(tex`\dfrac{\ln(${lin})}{${a}}`),
        intOption(tex`\ln|${lin}|`),
        intOption(tex`\ln(${lin})`),
        intOption(tex`${a}\ln|${lin}|`),
        intOption(tex`-\dfrac{\ln|${lin}|}{${a}}`),
      ],
      solution,
    };
  }

  if (variant === "trig") {
    const a = rng.pick([2, 3, 4, 5, 7]);
    const b = rng.nonZero(-5, 5);
    const lin = formatTerms([{ coef: a, body: "x" }, { coef: b }]);
    const useSin = rng.bool();
    const integrand = useSin ? tex`\sin(${lin})` : tex`\cos(${lin})`;
    const anti = useSin ? tex`\cos(${lin})` : tex`\sin(${lin})`;
    const sign = useSin ? "-" : "";
    const other = useSin ? "" : "-";
    const stem = `Tính ${m(tex`I = \displaystyle\int ${integrand}\,\mathrm{d}x`)}.`;
    const solution = [
      `Đặt ${m(`t = ${lin}`)}, ${m(tex`\mathrm{d}t = ${a}\,\mathrm{d}x`)}: ${m(tex`I = \dfrac{1}{${a}}\displaystyle\int ${useSin ? tex`\sin t` : tex`\cos t`}\,\mathrm{d}t = ${sign}\dfrac{${useSin ? tex`\cos t` : tex`\sin t`}}{${a}} + C`)}.`,
      `Vậy ${intOption(tex`${sign}\dfrac{${anti}}{${a}}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: intOption(tex`${sign}\dfrac{${anti}}{${a}}`),
      distractors: [
        intOption(tex`${other}\dfrac{${anti}}{${a}}`),
        intOption(`${sign}${anti}`),
        intOption(`${sign}${a}${anti}`),
        intOption(`${other}${anti}`),
      ],
      solution,
    };
  }

  if (variant === "exponential") {
    const a = rng.pick([2, 3, 4, 5, 7]);
    const b = rng.nonZero(-5, 5);
    const lin = formatTerms([{ coef: a, body: "x" }, { coef: b }]);
    const linPlus1 = formatTerms([{ coef: a, body: "x" }, { coef: b + 1 }]);
    const p = rng.pick(["2", "3", "5", "7", "e"]);
    const power = `${p}^{${lin}}`;
    const stem = `Tính ${m(tex`I = \displaystyle\int ${power}\,\mathrm{d}x`)}.`;
    if (p === "e") {
      const solution = [
        `Đặt ${m(`t = ${lin}`)}, ${m(tex`\mathrm{d}t = ${a}\,\mathrm{d}x`)}: ${m(tex`I = \dfrac{1}{${a}}\displaystyle\int e^t\,\mathrm{d}t = \dfrac{e^t}{${a}} + C`)}.`,
        `Vậy ${intOption(tex`\dfrac{${power}}{${a}}`)}.`,
      ].join("\n\n");
      return {
        stem,
        correct: intOption(tex`\dfrac{${power}}{${a}}`),
        distractors: [
          intOption(power),
          intOption(`${a}${power}`),
          intOption(tex`\dfrac{e^{${linPlus1}}}{${linPlus1}}`),
          intOption(tex`-\dfrac{${power}}{${a}}`),
        ],
        solution,
      };
    }
    const solution = [
      `Áp dụng ${m(tex`\displaystyle\int ${p}^t\,\mathrm{d}t = \dfrac{${p}^t}{\ln ${p}} + C`)} với ${m(`t = ${lin}`)}, ${m(tex`\mathrm{d}t = ${a}\,\mathrm{d}x`)}.`,
      `Vậy ${intOption(tex`\dfrac{${power}}{${a}\ln ${p}}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: intOption(tex`\dfrac{${power}}{${a}\ln ${p}}`),
      distractors: [
        intOption(tex`\dfrac{${power}}{${a}}`),
        intOption(tex`\dfrac{${power}\ln ${p}}{${a}}`),
        intOption(tex`\dfrac{${power}}{\ln ${p}}`),
        intOption(tex`\dfrac{${p}^{${linPlus1}}}{${linPlus1}}`),
      ],
      solution,
    };
  }

  const [x1, x2] = distinctPair(() => rng.int(-4, 4)).sort((u, v) => u - v);
  const den = poly([1, -(x1 + x2), x1 * x2]);
  const c = rat(1, x2 - x1);
  const fx1 = linearFactor(x1);
  const fx2 = linearFactor(x2);
  const lnAbs = tex`\ln\left|\dfrac{${fx2}}{${fx1}}\right|`;
  const stem = `Tính ${m(tex`I = \displaystyle\int \dfrac{\mathrm{d}x}{${den}}`)}.`;
  const solution = [
    `Mẫu số có hai nghiệm ${m(`x = ${x1}`)} và ${m(`x = ${x2}`)}: ${m(tex`\dfrac{1}{${den}} = \dfrac{1}{(${fx1})(${fx2})} = ${c.toLatex()}\left(\dfrac{1}{${fx2}} - \dfrac{1}{${fx1}}\right)`)}.`,
    `Do đó ${m(tex`I = ${c.toLatex()}\left(\ln|${fx2}| - \ln|${fx1}|\right) + C`)}.`,
    `Vậy ${intOption(formatTerm(c, lnAbs))}.`,
  ].join("\n\n");
  return {
    stem,
    correct: intOption(formatTerm(c, lnAbs)),
    distractors: [
      intOption(lnAbs),
      intOption(formatTerm(c, tex`\ln\dfrac{${fx2}}{${fx1}}`)),
      intOption(formatTerm(c, tex`\ln\left|\dfrac{${fx1}}{${fx2}}\right|`)),
      intOption(formatTerm(x2 - x1, lnAbs)),
      intOption(tex`\ln|(${fx1})(${fx2})|`),
    ],
    solution,
  };
}

export const gt17 = defineMcqGenerator({
  id: "gt-1.7",
  code: "1.7",
  title: "Tích phân bất định cơ bản, đổi biến tuyến tính, phân thức hữu tỉ",
  topic: "Tích phân bất định",
  difficulty: 1,
  draft: ({ rng }) => basicIntegral(rng),
});

// =============================================================================
// Dạng 1.8 — Đổi biến phi tuyến (câu 1) và tích phân từng phần (câu 2)
// =============================================================================

function substitutionIntegral(rng: Rng): McqDraft {
  const variant = rng.pick(["sqrtArctan", "sinOverSqrt", "expSqrt"] as const);

  if (variant === "sqrtArctan") {
    const a = rng.int(1, 6);
    const a2 = a * a;
    const atan = (inner: string) => (a === 1 ? tex`\arctan ${inner}` : tex`\arctan\dfrac{${inner}}{${a}}`);
    const body = atan(tex`\sqrt{x}`);
    const stem = `Tính ${m(tex`I = \displaystyle\int \dfrac{\mathrm{d}x}{\sqrt{x}\,(x + ${a2})}`)}.`;
    const solution = [
      `Đặt ${m(tex`t = \sqrt{x}`)} (${m("x > 0")}): ${m("x = t^2")}, ${m(tex`\mathrm{d}x = 2t\,\mathrm{d}t`)}.`,
      `${m(tex`I = \displaystyle\int \dfrac{2t\,\mathrm{d}t}{t(t^2 + ${a2})} = 2\displaystyle\int \dfrac{\mathrm{d}t}{t^2 + ${a2}} = ${formatTerm(rat(2, a), atan("t"))} + C`)}.`,
      `Vậy ${intOption(formatTerm(rat(2, a), body))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: intOption(formatTerm(rat(2, a), body)),
      distractors: [
        intOption(formatTerm(rat(1, a), body)),
        intOption(formatTerm(2 * a, body)),
        intOption(formatTerm(rat(2, a), atan("x"))),
        intOption(formatTerm(rat(1, 2 * a), body)),
        intOption(tex`2\ln(\sqrt{x} + ${a})`),
      ],
      solution,
      difficulty: 3,
    };
  }

  if (variant === "sinOverSqrt") {
    const a = rng.int(1, 6);
    const a2 = a * a;
    const ln = tex`\ln\left(\cos x + \sqrt{\cos^2 x + ${a2}}\right)`;
    const ratio = a === 1 ? tex`\cos x` : tex`\dfrac{\cos x}{${a}}`;
    const stem = `Tính ${m(tex`I = \displaystyle\int \dfrac{\sin x\,\mathrm{d}x}{\sqrt{\cos^2 x + ${a2}}}`)}.`;
    const solution = [
      `Đặt ${m(tex`t = \cos x`)}, ${m(tex`\mathrm{d}t = -\sin x\,\mathrm{d}x`)}.`,
      `${m(tex`I = -\displaystyle\int \dfrac{\mathrm{d}t}{\sqrt{t^2 + ${a2}}} = -\ln\left(t + \sqrt{t^2 + ${a2}}\right) + C`)}.`,
      `Vậy ${intOption(`-${ln}`)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: intOption(`-${ln}`),
      distractors: [
        intOption(ln),
        intOption(tex`-\arcsin${a === 1 ? tex`(\cos x)` : ratio}`),
        intOption(formatTerm(rat(-1, a), tex`\arctan${a === 1 ? tex`(\cos x)` : ratio}`)),
        intOption(tex`\ln\left(\sin x + \sqrt{\cos^2 x + ${a2}}\right)`),
      ],
      solution,
      difficulty: 3,
    };
  }

  const b = rng.int(1, 3);
  const d = rng.int(1, 5);
  const c = b * b + d;
  const k = rng.int(1, 4);
  const radicand = formatTerms([{ coef: 1, body: "e^{2x}" }, { coef: 2 * b, body: "e^x" }, { coef: c }]);
  const sqrt = tex`\sqrt{${radicand}}`;
  const ln = tex`\ln\left(e^x + ${b} + ${sqrt}\right)`;
  const stem = `Tính ${m(tex`I = \displaystyle\int \dfrac{${formatTerm(k, "e^x")}\,\mathrm{d}x}{${sqrt}}`)}.`;
  const solution = [
    `Đặt ${m(`t = e^x + ${b}`)}, ${m(tex`\mathrm{d}t = e^x\,\mathrm{d}x`)} và ${m(tex`${radicand} = (e^x + ${b})^2 + ${d} = t^2 + ${d}`)}.`,
    `${m(tex`I = ${k === 1 ? "" : k}\displaystyle\int \dfrac{\mathrm{d}t}{\sqrt{t^2 + ${d}}} = ${formatTerm(k, tex`\ln\left(t + \sqrt{t^2 + ${d}}\right)`)} + C`)}.`,
    `Vậy ${intOption(formatTerm(k, ln))}.`,
  ].join("\n\n");
  return {
    stem,
    correct: intOption(formatTerm(k, ln)),
    distractors: [
      intOption(formatTerm(-k, ln)),
      intOption(formatTerm(k, tex`\ln\left(e^x + ${sqrt}\right)`)),
      intOption(formatTerm(k, sqrt)),
      intOption(formatTerm(k, tex`\arctan(e^x + ${b})`)),
      intOption(formatTerm(k, tex`\arcsin(e^x + ${b})`)),
    ],
    solution,
    difficulty: 3,
  };
}

/** `\dfrac{r·inner}{den}` với hệ số hữu tỉ r gộp vào tử / mẫu (bỏ ngoặc khi hệ số tử bằng 1). */
function scaledFrac(r: Rational, inner: string, den: string): string {
  if (r.isZero()) return "0";
  const a = r.abs();
  const compound = /[+-]/.test(inner.replace(/^-/, ""));
  const top = a.num === 1 ? inner : compound ? `${a.num}(${inner})` : `${a.num}${inner}`;
  const bottom = a.den === 1 ? den : `${a.den}${den}`;
  const body = bottom === "" ? top : frac(top, bottom);
  return r.sign < 0 ? `-${body}` : body;
}

/** Hệ số hữu tỉ đứng trước một biểu thức: 1 → "", 2/3 → "\\dfrac{2}{3}". */
const coefTex = (r: Rational) => (r.equals(1) ? "" : r.toLatex({ dfrac: true }));

const lnOf = (a: number) => (a === 1 ? tex`\ln x` : tex`\ln(${a}x)`);

function byPartsIntegral(rng: Rng): McqDraft {
  const variant = rng.pick(["lnOverPower", "xSin", "xCos", "xPowerLn", "sinCosExp", "xExp"] as const);

  if (variant === "lnOverPower") {
    // I = ∫ c·ln(ax)/x^n dx = -c(k·ln(ax) + 1)/(k²·x^k) + C, k = n - 1.
    const n = rng.int(2, 6);
    const a = rng.int(1, 4);
    const c = rng.int(1, 5);
    const k = n - 1;
    const xk = k === 1 ? "x" : `x^${k}`;
    const L = lnOf(a);
    const numPlus = formatTerms([{ coef: k, body: L }, { coef: 1 }]);
    const numMinus = formatTerms([{ coef: k, body: L }, { coef: -1 }]);
    const opt = (r: Rational, inner: string) => intOption(scaledFrac(r, inner, xk));
    const r = rat(-c, k * k);
    const cTex = c === 1 ? "" : String(c);
    const stem = `Tính ${m(tex`I = \displaystyle\int \dfrac{${cTex}${L}}{x^${n}}\,\mathrm{d}x`)}.`;
    const solution = [
      `Tích phân từng phần: đặt ${m(tex`u = ${L}`)}, ${m(tex`\mathrm{d}v = ${c === 1 ? "" : c}x^{-${n}}\,\mathrm{d}x`)} ⇒ ${m(tex`\mathrm{d}u = \dfrac{\mathrm{d}x}{x}`)}, ${m(tex`v = ${scaledFrac(rat(-c, k), "1", xk)}`)}.`,
      `${m(tex`I = ${scaledFrac(rat(-c, k), L, xk)} + ${coefTex(rat(c, k))}\displaystyle\int x^{-${n}}\,\mathrm{d}x = ${scaledFrac(rat(-c, k), L, xk)} ${scaledFrac(rat(-c, k * k), "1", xk)} + C`)}.`,
      `Vậy ${opt(r, numPlus)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(r, numPlus),
      distractors: [
        opt(r, numMinus),
        opt(rat(-c, k), numPlus),
        opt(r.neg(), numPlus),
        opt(rat(-c), numPlus),
        opt(rat(-c, k), L),
        opt(rat(-c), numMinus),
        opt(rat(-c, n * n), formatTerms([{ coef: n, body: L }, { coef: 1 }])),
      ],
      solution,
      difficulty: 3,
    };
  }

  if (variant === "xSin" || variant === "xCos") {
    // ∫ c·x·sin(ax) dx = -(c/a)x·cos(ax) + (c/a²)sin(ax) + C;
    // ∫ c·x·cos(ax) dx =  (c/a)x·sin(ax) + (c/a²)cos(ax) + C.
    const a = rng.int(1, 6);
    const c = rng.int(1, 3);
    const isSin = variant === "xSin";
    const f = isSin ? sin(a) : cos(a);
    const g = isSin ? cos(a) : sin(a);
    const xg = isSin ? tex`x\cos ${arg(a)}` : tex`x\sin ${arg(a)}`;
    const s1 = isSin ? -1 : 1;
    const combo = (p: RationalLike, q: RationalLike) => intOption(formatTerms([{ coef: p, body: xg }, { coef: q, body: f }]));
    const p = rat(s1 * c, a);
    const q = rat(c, a * a);
    const integrand = `${c === 1 ? "" : c}x${isSin ? tex`\sin ${arg(a)}` : tex`\cos ${arg(a)}`}`;
    const stem = `Tính ${m(tex`I = \displaystyle\int ${integrand}\,\mathrm{d}x`)}.`;
    const v = formatTerm(rat(isSin ? -1 : 1, a), g);
    const solution = [
      `Tích phân từng phần: đặt ${m(`u = ${formatTerm(c, "x")}`)}, ${m(tex`\mathrm{d}v = ${isSin ? sin(a) : cos(a)}\,\mathrm{d}x`)} ⇒ ${m(tex`\mathrm{d}u = ${c === 1 ? "" : c}\,\mathrm{d}x`)}, ${m(`v = ${v}`)}.`,
      `${m(tex`I = ${formatTerm(p, xg)} ${isSin ? "+" : "-"} ${coefTex(rat(c, a))}\displaystyle\int ${g}\,\mathrm{d}x = ${formatTerms([{ coef: p, body: xg }, { coef: q, body: f }])} + C`)}.`,
      `Vậy ${combo(p, q)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: combo(p, q),
      distractors: [
        combo(p, q.neg()),
        combo(p.neg(), q),
        combo(p, rat(c, a)),
        combo(rat(s1 * c), rat(c)),
        combo(p.neg(), q.neg()),
        combo(p, q.mul(a * a * a)),
      ],
      solution,
      difficulty: 3,
    };
  }

  if (variant === "xPowerLn") {
    // ∫ c·x^p·ln(ax) dx = c·x^{p+1}/(p+1)·ln(ax) - c·x^{p+1}/(p+1)² + C.
    const p = rng.int(1, 3);
    const a = rng.int(1, 5);
    const c = rng.int(1, 3);
    const q = p + 1;
    const L = lnOf(a);
    const xp = p === 1 ? "x" : `x^${p}`;
    const xq = `x^${q}`;
    const opt = (u: RationalLike, w: RationalLike) =>
      intOption(formatTerms([{ coef: u, body: `${xq}${L}` }, { coef: w, body: xq }]));
    const u = rat(c, q);
    const w = rat(-c, q * q);
    const stem = `Tính ${m(tex`I = \displaystyle\int ${c === 1 ? "" : c}${xp}${L}\,\mathrm{d}x`)}.`;
    const solution = [
      `Tích phân từng phần: đặt ${m(tex`u = ${L}`)}, ${m(tex`\mathrm{d}v = ${formatTerm(c, xp)}\,\mathrm{d}x`)} ⇒ ${m(tex`\mathrm{d}u = \dfrac{\mathrm{d}x}{x}`)}, ${m(`v = ${formatTerm(u, xq)}`)}.`,
      `${m(tex`I = ${formatTerm(u, `${xq}${L}`)} - \displaystyle\int ${formatTerm(u, xp)}\,\mathrm{d}x = ${formatTerms([{ coef: u, body: `${xq}${L}` }, { coef: w, body: xq }])} + C`)}.`,
      `Vậy ${opt(u, w)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(u, w),
      distractors: [opt(u, w.neg()), opt(u, rat(-c, q)), opt(rat(c, p), rat(-c, p * p)), opt(u, 0), opt(rat(c), rat(-c)), opt(u.mul(2), w)],
      solution,
      difficulty: 3,
    };
  }

  if (variant === "sinCosExp") {
    const k = rng.int(1, 4);
    const E = k === 1 ? tex`e^{\sin x}` : tex`e^{${k}\sin x}`;
    const ks = formatTerm(k, tex`\sin x`);
    const opt = (sign: 1 | -1, den: number) => {
      const inner = `(${formatTerms([{ coef: k, body: tex`\sin x` }, { coef: sign }])})${E}`;
      return intOption(den === 1 ? inner : frac(inner, String(den)));
    };
    const stem = `Tính ${m(tex`I = \displaystyle\int \sin x\cos x\,${E}\,\mathrm{d}x`)}.`;
    const tE = k === 1 ? "e^t" : `e^{${k}t}`;
    const solution = [
      `Đặt ${m(tex`t = \sin x`)}, ${m(tex`\mathrm{d}t = \cos x\,\mathrm{d}x`)}: ${m(tex`I = \displaystyle\int t${tE}\,\mathrm{d}t`)}.`,
      `Tích phân từng phần với ${m("u = t")}, ${m(tex`\mathrm{d}v = ${tE}\,\mathrm{d}t`)}: ${m(tex`I = ${k === 1 ? `t${tE}` : tex`\dfrac{t${tE}}{${k}}`} - ${k === 1 ? tE : tex`\dfrac{${tE}}{${k * k}}`} + C = ${k === 1 ? `(t - 1)${tE}` : tex`\dfrac{(${k}t - 1)${tE}}{${k * k}}`} + C`)}.`,
      `Thay ${m(tex`t = \sin x`)}: ${opt(-1, k * k)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: opt(-1, k * k),
      distractors: [
        opt(1, k * k),
        ...(k !== 1 ? [opt(-1, k)] : []),
        intOption(k === 1 ? tex`\sin x\,${E}` : tex`\dfrac{\sin x\,${E}}{${k}}`),
        intOption(tex`\dfrac{\sin 2x\,${E}}{2}`),
        intOption(`${ks}${E}`),
      ],
      solution,
      difficulty: 3,
    };
  }

  const a = rng.int(1, 6);
  const E = expBody(a);
  const opt = (sign: 1 | -1, den: number) => {
    const inner = `(${formatTerms([{ coef: a, body: "x" }, { coef: sign }])})${E}`;
    return intOption(den === 1 ? inner : frac(inner, String(den)));
  };
  const stem = `Tính ${m(tex`I = \displaystyle\int x${E}\,\mathrm{d}x`)}.`;
  const solution = [
    `Tích phân từng phần: đặt ${m("u = x")}, ${m(tex`\mathrm{d}v = ${E}\,\mathrm{d}x`)} ⇒ ${m(tex`\mathrm{d}u = \mathrm{d}x`)}, ${m(tex`v = ${a === 1 ? E : tex`\dfrac{${E}}{${a}}`}`)}.`,
    `${m(tex`I = ${a === 1 ? `x${E}` : tex`\dfrac{x${E}}{${a}}`} - \displaystyle\int ${a === 1 ? E : tex`\dfrac{${E}}{${a}}`}\,\mathrm{d}x = ${a === 1 ? `x${E}` : tex`\dfrac{x${E}}{${a}}`} - ${a === 1 ? E : tex`\dfrac{${E}}{${a * a}}`} + C`)}.`,
    `Vậy ${opt(-1, a * a)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: opt(-1, a * a),
    distractors: [
      opt(1, a * a),
      ...(a !== 1 ? [opt(-1, a)] : []),
      intOption(a === 1 ? `x${E}` : tex`\dfrac{x${E}}{${a}}`),
      intOption(tex`\dfrac{x^2${E}}{2}`),
      opt(1, a),
    ],
    solution,
    difficulty: 3,
  };
}

export const gt18 = defineMcqGenerator({
  id: "gt-1.8",
  code: "1.8",
  title: "Tích phân bất định: đổi biến phi tuyến và tích phân từng phần",
  topic: "Tích phân bất định",
  difficulty: 3,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? substitutionIntegral(rng) : byPartsIntegral(rng)),
});

export const CHUONG_1 = [gt11, gt12, gt13, gt14, gt15, gt16, gt17, gt18];
