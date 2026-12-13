/**
 * Giải tích — CHƯƠNG 4: PHƯƠNG TRÌNH SAI PHÂN (8 câu).
 * Dạng 4.1 → 4.5 theo docs/specs/cau_truc_sinh_de_giai_tich_kinh_te.md.
 */
import { formatTerm, formatTerms, monomial, normalizeSigns, poly, powerOf } from "../../math/latexFormat";
import { Rational, gcd, rat } from "../../math/rational";
import { defineMcqGenerator, type McqDraft } from "../mcq";
import type { Rng } from "../random";
import { combo, frac, m, tex } from "./helpers";

const TOPIC = "Phương trình sai phân";

const joinSigned = (parts: string[]) => normalizeSigns(parts.filter((p) => p && p !== "0").join(" + ")) || "0";

/** `y_n`, `y_{n+1}`, `y_{n-1}`. */
const yIdx = (shift: number) => (shift === 0 ? "y_n" : shift > 0 ? `y_{n+${shift}}` : `y_{n-${-shift}}`);

const lhs = (a: number, b: number, c: number) =>
  formatTerms([{ coef: a, body: "y_{n+2}" }, { coef: b, body: "y_{n+1}" }, { coef: c, body: "y_n" }]);

/** Trình bày phương trình thuần nhất theo một trong ba cách (chuẩn / cô lập y_{n+2} / cô lập y_n). */
function presentHomogeneous(rng: Rng, a: number, b: number, c: number): string {
  const style = rng.pick(["standard", "standard", "isolateTop", "isolateBottom"] as const);
  if (style === "isolateTop") {
    return `${formatTerm(a, "y_{n+2}")} = ${formatTerms([{ coef: -b, body: "y_{n+1}" }, { coef: -c, body: "y_n" }])}`;
  }
  if (style === "isolateBottom") {
    return `${formatTerm(-c, "y_n")} = ${formatTerms([{ coef: a, body: "y_{n+2}" }, { coef: b, body: "y_{n+1}" }])}`;
  }
  return `${lhs(a, b, c)} = 0`;
}

const charEq = (a: number, b: number, c: number) => `${poly([a, b, c], "k")} = 0`;

/** Hệ số nguyên tối giản (a > 0) của a·k² + b·k + c có hai nghiệm k1, k2. */
function fromRoots(k1: Rational, k2: Rational): [number, number, number] {
  const a = k1.den * k2.den;
  const b = -(k1.den * k2.num + k2.den * k1.num);
  const c = k1.num * k2.num;
  const g = gcd(gcd(a, b), c);
  return [a / g, b / g, c / g];
}

/** `C_i \cdot k^n` (k = 1 → `C_i`). */
function cPow(i: number, k: Rational): string {
  const pw = powerOf(k);
  if (!pw) return `C_${i}`;
  return /^[0-9]/.test(pw) ? `C_${i} \\cdot ${pw}` : `C_${i}${pw}`;
}

/** Nghiệm thuần nhất `C_1 k_1^n + C_2 k_2^n`, hai nghiệm được xếp theo giá trị để chuỗi là chính tắc. */
function homGeneral(k1: Rational, k2: Rational): string {
  const [lo, hi] = k1.compare(k2) <= 0 ? [k1, k2] : [k2, k1];
  return `${cPow(1, hi)} + ${cPow(2, lo)}`;
}

const ynOpt = (expr: string) => m(`y_n = ${expr}`);

// =============================================================================
// Dạng 4.1 — Nhận diện PTSP, cấp và phương trình đặc trưng
// =============================================================================

function characteristicEquation(rng: Rng): McqDraft {
  const a = rng.pick([1, 1, 2, 3]);
  let b = 0;
  let c = 0;
  do {
    b = rng.int(-6, 6);
    c = rng.nonZero(-6, 6);
  } while (b === c);
  const eq = presentHomogeneous(rng, a, b, c);
  const stem = `Phương trình đặc trưng của phương trình sai phân ${m(eq)} là`;
  const solution = [
    `Chuyển mọi số hạng sang vế trái: ${m(`${lhs(a, b, c)} = 0`)}.`,
    `Thay ${m("y_n = k^n")} rồi chia cho ${m("k^n")}: phương trình đặc trưng là ${m(charEq(a, b, c))} (hệ số của ${m("y_{n+2}")}, ${m("y_{n+1}")}, ${m("y_n")} lần lượt ứng với ${m("k^2")}, ${m("k")}, ${m("1")}).`,
  ].join("\n\n");
  return {
    stem,
    correct: m(charEq(a, b, c)),
    distractors: [
      m(charEq(a, c, b)),
      m(charEq(a, b, 0)),
      m(charEq(a, -b, -c)),
      m(charEq(a, c, 0)),
      m(charEq(c, b, a)),
    ],
    solution,
    difficulty: 1,
  };
}

function whichSecondOrder(rng: Rng): McqDraft {
  const p = rng.nonZero(-5, 5);
  const q = rng.int(1, 5);
  const r = rng.nonZero(-4, 4);
  const t = rng.nonZero(-4, 4);
  const g = rng.pick([tex`\sqrt{n}`, "2^n", "n^2", String(rng.int(1, 9))]);
  const e1 = `${formatTerms([{ coef: 1, body: "y_{n+2}" }, { coef: p, body: "y_{n+1}" }])} = n + ${q}`;
  const e2 = `${formatTerms([{ coef: 1, body: "y''" }, { coef: -p, body: "y" }])} = x + ${q}`;
  const e3 = `${formatTerms([{ coef: 1, body: "y_{n+1}" }, { coef: r, body: "y_n" }, { coef: t, body: "y_{n-1}" }])} = ${g}`;
  const order = rng.shuffle([1, 2, 3]);
  const [l1, l2, l3] = order;
  const items = [
    [l1, e1],
    [l2, e2],
    [l3, e3],
  ] as const;
  const listing = [...items]
    .sort((u, v) => u[0] - v[0])
    .map(([label, eq]) => `(${label}): ${m(eq)}`)
    .join("; ");
  const one = (l: number) => `Phương trình (${l})`;
  const two = (x: number, y: number) => `Phương trình (${Math.min(x, y)}) và (${Math.max(x, y)})`;
  const stem = `Cho các phương trình ${listing}. Phương trình nào là phương trình sai phân tuyến tính cấp hai?`;
  const solution = [
    `Phương trình (${l1}) chỉ chứa ${m("y_{n+2}")} và ${m("y_{n+1}")}: cấp bằng ${m("(n+2) - (n+1) = 1")}.`,
    `Phương trình (${l2}) chứa đạo hàm ${m("y''")}: đó là phương trình vi phân, không phải phương trình sai phân.`,
    `Phương trình (${l3}) chứa ${m("y_{n+1}")}, ${m("y_n")}, ${m("y_{n-1}")}: cấp bằng ${m("(n+1) - (n-1) = 2")}, tuyến tính. Vậy chọn phương trình (${l3}).`,
  ].join("\n\n");
  return {
    stem,
    correct: one(l3),
    distractors: [one(l1), one(l2), two(l1, l3), two(l1, l2)],
    solution,
    difficulty: 1,
  };
}

function orderOfEquation(rng: Rng): McqDraft {
  const pool = rng.shuffle([-1, 0, 1, 2, 3]);
  const count = rng.int(2, 3);
  const shifts = pool.slice(0, count).sort((u, v) => v - u);
  const hi = shifts[0];
  const lo = shifts[shifts.length - 1];
  const ord = hi - lo;
  const coefs = shifts.map((_, i) => (i === 0 ? 1 : rng.nonZero(-5, 5)));
  const f = rng.pick(["n + 1", "2^n", tex`\sqrt{n}`, "3n^2", "5"]);
  const eq = `${formatTerms(shifts.map((s, i) => ({ coef: coefs[i], body: yIdx(s) })))} = ${f}`;
  const stem = `Cấp của phương trình sai phân ${m(eq)} là`;
  const idx = (s: number) => (s === 0 ? "n" : s > 0 ? `n+${s}` : `n-${-s}`);
  const solution = [
    `Cấp của phương trình sai phân bằng hiệu giữa chỉ số lớn nhất và nhỏ nhất của ẩn xuất hiện trong phương trình.`,
    `Chỉ số lớn nhất là ${m(idx(hi))}, nhỏ nhất là ${m(idx(lo))}, nên cấp bằng ${m(`(${idx(hi)}) - (${idx(lo)}) = ${ord}`)}.`,
  ].join("\n\n");
  const candidates = [hi, count, ord + 1, ord - 1, ord + 2, 1, 2, 3, 4].filter((v) => v > 0 && v !== ord);
  return {
    stem,
    correct: m(String(ord)),
    distractors: candidates.map((v) => m(String(v))),
    solution,
    difficulty: 1,
  };
}

export const gt41 = defineMcqGenerator({
  id: "gt-4.1",
  code: "4.1",
  title: "Nhận diện phương trình sai phân, cấp và phương trình đặc trưng",
  topic: TOPIC,
  difficulty: 1,
  draft: ({ rng }) => rng.pick([characteristicEquation, characteristicEquation, whichSecondOrder, orderOfEquation])(rng),
});

// =============================================================================
// Dạng 4.2 — Nghiệm tổng quát PTSP tuyến tính cấp 2 thuần nhất
// =============================================================================

const ROOT_POOL: Rational[] = [
  ...[1, -1, 2, -2, 3, -3, 4, -4, 5, -5].map((v) => rat(v)),
  rat(1, 2),
  rat(-1, 2),
  rat(1, 3),
  rat(-1, 3),
  rat(2, 3),
  rat(-2, 3),
  rat(3, 2),
  rat(-3, 2),
];

function pickRootPair(rng: Rng, pool = ROOT_POOL): [Rational, Rational] {
  for (;;) {
    const k1 = rng.pick(pool);
    const k2 = rng.pick(pool);
    if (k1.equals(k2) || k1.equals(k2.neg())) continue;
    const [a, b, c] = fromRoots(k1, k2);
    if (Math.max(a, Math.abs(b), Math.abs(c)) <= 30) return [k1, k2];
  }
}

function realOrDoubleGeneral(rng: Rng): McqDraft {
  if (rng.bool(0.65)) {
    const [k1, k2] = pickRootPair(rng);
    const [a, b, c] = fromRoots(k1, k2);
    const eq = presentHomogeneous(rng, a, b, c);
    const stem = `Nghiệm tổng quát của phương trình sai phân ${m(eq)} là`;
    const solution = [
      `Đưa về dạng ${m(`${lhs(a, b, c)} = 0`)}; phương trình đặc trưng ${m(charEq(a, b, c))} có hai nghiệm thực phân biệt ${m(`k_1 = ${k1.toLatex()}`)}, ${m(`k_2 = ${k2.toLatex()}`)}.`,
      `Vậy ${ynOpt(homGeneral(k1, k2))}.`,
    ].join("\n\n");
    return {
      stem,
      correct: ynOpt(homGeneral(k1, k2)),
      distractors: [
        ynOpt(homGeneral(k1.neg(), k2.neg())),
        ynOpt(homGeneral(k1.neg(), k2)),
        ynOpt(homGeneral(k1, k2.neg())),
        ynOpt(homGeneral(k1.inv(), k2.inv())),
      ],
      solution,
      difficulty: 1,
    };
  }

  const k0 = rng.pick([1, -1, 2, -2, 3, -3, 5, -5].map((v) => rat(v)).concat([rat(1, 2), rat(-1, 2)]));
  const a = k0.den * k0.den;
  const b = -2 * k0.num * k0.den;
  const c = k0.num * k0.num;
  const eq = presentHomogeneous(rng, a, b, c);
  const dbl = (k: Rational, inner = "C_1 + C_2n") => {
    const pw = powerOf(k);
    if (!pw) return inner;
    return /^[0-9]/.test(pw) ? `(${inner}) \\cdot ${pw}` : `(${inner})${pw}`;
  };
  const pw0 = powerOf(k0);
  const stem = `Nghiệm tổng quát của phương trình sai phân ${m(eq)} là`;
  const solution = [
    `Phương trình đặc trưng ${m(charEq(a, b, c))} có nghiệm kép ${m(`k_0 = ${k0.toLatex()}`)}.`,
    `Vậy ${ynOpt(dbl(k0))} (hằng số ${m("C_2")} được nhân với ${m("n")}).`,
  ].join("\n\n");
  return {
    stem,
    correct: ynOpt(dbl(k0)),
    distractors: [
      ynOpt(dbl(k0.neg())),
      ynOpt(pw0 ? `C_1 + C_2n${/^[0-9]/.test(pw0) ? ` \\cdot ${pw0}` : pw0}` : "C_1 + C_2"),
      ynOpt(dbl(k0, "C_1 + C_2n + C_3n^2")),
      ynOpt(`${cPow(1, k0)} + ${cPow(2, k0.neg())}`),
    ],
    solution,
    difficulty: 1,
  };
}

interface ComplexCase {
  b: number;
  c: number;
  r: string;
  rPow: string;
  r2Pow: string;
  phi: Rational;
  roots: string;
}

const COMPLEX_CASES: ComplexCase[] = [
  { b: -1, c: 1, r: "1", rPow: "", r2Pow: "", phi: rat(1, 3), roots: tex`\frac{1}{2} \pm \frac{\sqrt{3}}{2}i` },
  { b: 1, c: 1, r: "1", rPow: "", r2Pow: "", phi: rat(2, 3), roots: tex`-\frac{1}{2} \pm \frac{\sqrt{3}}{2}i` },
  { b: 0, c: 1, r: "1", rPow: "", r2Pow: "", phi: rat(1, 2), roots: tex`\pm i` },
  { b: -2, c: 2, r: tex`\sqrt{2}`, rPow: tex`2^{\frac{n}{2}}`, r2Pow: "2^n", phi: rat(1, 4), roots: tex`1 \pm i` },
  { b: 2, c: 2, r: tex`\sqrt{2}`, rPow: tex`2^{\frac{n}{2}}`, r2Pow: "2^n", phi: rat(3, 4), roots: tex`-1 \pm i` },
  { b: 0, c: 2, r: tex`\sqrt{2}`, rPow: tex`2^{\frac{n}{2}}`, r2Pow: "2^n", phi: rat(1, 2), roots: tex`\pm\sqrt{2}i` },
  { b: -2, c: 4, r: "2", rPow: "2^n", r2Pow: "4^n", phi: rat(1, 3), roots: tex`1 \pm \sqrt{3}i` },
  { b: 2, c: 4, r: "2", rPow: "2^n", r2Pow: "4^n", phi: rat(2, 3), roots: tex`-1 \pm \sqrt{3}i` },
  { b: 0, c: 4, r: "2", rPow: "2^n", r2Pow: "4^n", phi: rat(1, 2), roots: tex`\pm 2i` },
  { b: -3, c: 3, r: tex`\sqrt{3}`, rPow: tex`3^{\frac{n}{2}}`, r2Pow: "3^n", phi: rat(1, 6), roots: tex`\frac{3}{2} \pm \frac{\sqrt{3}}{2}i` },
  { b: 3, c: 3, r: tex`\sqrt{3}`, rPow: tex`3^{\frac{n}{2}}`, r2Pow: "3^n", phi: rat(5, 6), roots: tex`-\frac{3}{2} \pm \frac{\sqrt{3}}{2}i` },
  { b: 0, c: 3, r: tex`\sqrt{3}`, rPow: tex`3^{\frac{n}{2}}`, r2Pow: "3^n", phi: rat(1, 2), roots: tex`\pm\sqrt{3}i` },
];

const NICE_ANGLES = [rat(1, 6), rat(1, 4), rat(1, 3), rat(1, 2), rat(2, 3), rat(3, 4), rat(5, 6)];

/** nφ với φ = (p/q)π: `\frac{n\pi}{3}`, `\frac{3n\pi}{4}`. */
function angleTex(phi: Rational): string {
  const top = `${phi.num === 1 ? "" : phi.num}n\\pi`;
  return phi.den === 1 ? top : tex`\frac{${top}}{${phi.den}}`;
}

function complexSolution(rPow: string, phi: Rational): string {
  const A = angleTex(phi);
  const trig = tex`C_1\cos ${A} + C_2\sin ${A}`;
  return rPow ? tex`${rPow}\left(${trig}\right)` : trig;
}

function complexGeneral(rng: Rng): McqDraft {
  const cs = rng.pick(COMPLEX_CASES);
  const a = rng.pick([1, 1, 2]);
  const eq = presentHomogeneous(rng, a, a * cs.b, a * cs.c);
  const supplementary = rat(1).sub(cs.phi);
  const others = NICE_ANGLES.filter((x) => !x.equals(cs.phi) && !x.equals(supplementary));
  const stem = `Nghiệm tổng quát của phương trình sai phân ${m(eq)} là`;
  const solution = [
    `Phương trình đặc trưng ${m(charEq(a, a * cs.b, a * cs.c))} có hai nghiệm phức ${m(`k = ${cs.roots}`)}.`,
    `Môđun ${m(`r = ${cs.r}`)}; góc ${m(tex`\varphi = ${phiTex(cs.phi)}`)} (xét đúng dấu phần thực và phần ảo để chọn góc phần tư).`,
    `Vậy ${ynOpt(complexSolution(cs.rPow, cs.phi))}.`,
  ].join("\n\n");
  return {
    stem,
    correct: ynOpt(complexSolution(cs.rPow, cs.phi)),
    distractors: [
      ...(!supplementary.equals(cs.phi) ? [ynOpt(complexSolution(cs.rPow, supplementary))] : []),
      ...(cs.rPow ? [ynOpt(complexSolution("", cs.phi)), ynOpt(complexSolution(cs.r2Pow, cs.phi))] : []),
      ...rng.shuffle(others).map((x) => ynOpt(complexSolution(cs.rPow, x))),
    ],
    solution,
    difficulty: 2,
  };
}

function phiTex(phi: Rational): string {
  const top = `${phi.num === 1 ? "" : phi.num}\\pi`;
  return phi.den === 1 ? top : tex`\frac{${top}}{${phi.den}}`;
}

export const gt42 = defineMcqGenerator({
  id: "gt-4.2",
  code: "4.2",
  title: "Nghiệm tổng quát của phương trình sai phân tuyến tính cấp 2 thuần nhất",
  topic: TOPIC,
  difficulty: 1,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? realOrDoubleGeneral(rng) : complexGeneral(rng)),
});

// =============================================================================
// Dạng 4.3 — Nghiệm riêng PTSP thuần nhất theo điều kiện đầu
// =============================================================================

function initialValueProblem(rng: Rng): McqDraft {
  if (rng.bool()) {
    let k1 = 0;
    let k2 = 0;
    let y0 = 0;
    let y1 = 0;
    let C1 = rat(0);
    let C2 = rat(0);
    for (;;) {
      k1 = rng.nonZero(-3, 3);
      k2 = rng.nonZero(-3, 3);
      if (k1 === k2 || Math.abs(k1 - k2) > 3) continue;
      y0 = rng.int(-4, 4);
      y1 = rng.int(-6, 6);
      C1 = rat(y1 - k2 * y0, k1 - k2);
      C2 = rat(k1 * y0 - y1, k1 - k2);
      if (!C1.isZero() && !C2.isZero()) break;
    }
    if (k1 < k2) {
      [k1, k2] = [k2, k1];
      [C1, C2] = [C2, C1];
    }
    const b = -(k1 + k2);
    const c = k1 * k2;
    const expr = (c1: Rational, c2: Rational) =>
      ynOpt(formatTerms([{ coef: c1, body: powerOf(k1) }, { coef: c2, body: powerOf(k2) }]));
    const stem = `Nghiệm riêng của phương trình sai phân ${m(`${lhs(1, b, c)} = 0`)} thỏa mãn ${m(`y_0 = ${y0}, y_1 = ${y1}`)} là`;
    const solution = [
      `Phương trình đặc trưng ${m(charEq(1, b, c))} có nghiệm ${m(`k_1 = ${k1}`)}, ${m(`k_2 = ${k2}`)}: ${ynOpt(homGeneral(rat(k1), rat(k2)))}.`,
      `Điều kiện đầu: ${m(tex`\begin{cases} C_1 + C_2 = ${y0} \\ ${formatTerms([{ coef: k1, body: "C_1" }, { coef: k2, body: "C_2" }])} = ${y1} \end{cases}`)} (với ${m("C_1")} ứng với ${m(`k_1 = ${k1}`)}), suy ra ${m(`C_1 = ${C1.toLatex()}`)}, ${m(`C_2 = ${C2.toLatex()}`)}.`,
      `Vậy ${expr(C1, C2)}.`,
    ].join("\n\n");
    return {
      stem,
      correct: expr(C1, C2),
      distractors: [expr(C1.neg(), C2), expr(C1, C2.neg()), expr(C1.neg(), C2.neg()), expr(C2, C1)],
      solution,
    };
  }

  const k0 = rng.pick([2, 3, -2, -3]);
  const C1 = rng.nonZero(-3, 3);
  const C2 = rng.nonZero(-3, 3);
  const y0 = C1;
  const y1 = (C1 + C2) * k0;
  const pw = powerOf(k0);
  const expr = (c2: Rational | number, c1: Rational | number) => ynOpt(`(${formatTerms([{ coef: c2, body: "n" }, { coef: c1 }])})${pw}`);
  const stem = `Nghiệm riêng của phương trình sai phân ${m(`${lhs(1, -2 * k0, k0 * k0)} = 0`)} thỏa mãn ${m(`y_0 = ${y0}, y_1 = ${y1}`)} là`;
  const solution = [
    `Phương trình đặc trưng ${m(charEq(1, -2 * k0, k0 * k0))} có nghiệm kép ${m(`k_0 = ${k0}`)}: ${m(`y_n = (C_1 + C_2n)${pw}`)}.`,
    `${m(`y_0 = C_1 = ${y0}`)}; ${m(`y_1 = (C_1 + C_2) \\cdot ${k0 < 0 ? `(${k0})` : k0} = ${y1}`)} nên ${m(`C_1 + C_2 = ${C1 + C2}`)}, tức ${m(`C_2 = ${C2}`)}.`,
    `Vậy ${expr(C2, C1)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: expr(C2, C1),
    distractors: [
      expr(y1 - y0, C1),
      expr(rat(y1, k0), C1),
      expr(C2, -C1),
      expr(-C2, C1),
      expr(C1, C2),
    ],
    solution,
  };
}

export const gt43 = defineMcqGenerator({
  id: "gt-4.3",
  code: "4.3",
  title: "Nghiệm riêng của phương trình sai phân thuần nhất theo điều kiện đầu",
  topic: TOPIC,
  difficulty: 2,
  draft: ({ rng }) => initialValueProblem(rng),
});

// =============================================================================
// Dạng 4.4 — Dạng nghiệm riêng y_n* và tìm tham số
// =============================================================================

const LETTERS = ["A", "B", "C", "D"];

function particularForm(s: number, alpha: number, deg: number, leadingOnly = false): string {
  const count = leadingOnly ? 1 : deg + 1;
  const terms = Array.from({ length: count }, (_, i) => `${LETTERS[i]}${monomial("n", deg - i + s)}`);
  const pw = powerOf(alpha);
  if (!pw) return terms.join(" + ");
  if (terms.length === 1) return `${terms[0]} \\cdot ${pw}`;
  return `${pw}(${terms.join(" + ")})`;
}

function identifyDifferenceParticular(rng: Rng): McqDraft {
  const s = rng.int(0, 2);
  const alpha = rng.pick([1, 1, 2, 3, -1, -2]);
  const deg = rng.int(0, 2);
  let k1 = alpha;
  let k2 = alpha;
  if (s === 0) {
    do {
      k1 = rng.nonZero(-3, 3);
      k2 = rng.nonZero(-3, 3);
    } while (k1 === k2 || k1 === alpha || k2 === alpha);
  } else if (s === 1) {
    do {
      k2 = rng.nonZero(-3, 3);
    } while (k2 === alpha);
  }
  const b = -(k1 + k2);
  const c = k1 * k2;
  const P = [rng.nonZero(-3, 3), ...Array.from({ length: deg }, () => rng.int(-4, 4))];
  const pw = powerOf(alpha);
  const f = !pw ? poly(P, "n") : deg === 0 ? formatTerm(P[0], pw) : `${pw}(${poly(P, "n")})`;
  const yStar = (form: string) => m(`y_n^* = ${form}`);
  const stem = `Phương trình sai phân ${m(`${lhs(1, b, c)} = ${f}`)} có một nghiệm riêng dạng`;
  const rootsText = k1 === k2 ? `nghiệm kép ${m(`k = ${k1}`)}` : `hai nghiệm ${m(`k_1 = ${Math.min(k1, k2)}`)}, ${m(`k_2 = ${Math.max(k1, k2)}`)}`;
  const mult = ["không là nghiệm", "là nghiệm đơn", "là nghiệm kép"][s];
  const solution = [
    `Phương trình đặc trưng ${m(charEq(1, b, c))} có ${rootsText}.`,
    `Vế phải có dạng ${m(tex`\alpha^n P_m(n)`)} với ${m(tex`\alpha = ${alpha}`)}, ${m(`m = ${deg}`)}; ${m(tex`\alpha = ${alpha}`)} ${mult} của phương trình đặc trưng nên ${m(`s = ${s}`)}.`,
    `Do đó ${m(tex`y_n^* = n^s\alpha^n Q_m(n)`)}, tức ${yStar(particularForm(s, alpha, deg))}.`,
  ].join("\n\n");
  return {
    stem,
    correct: yStar(particularForm(s, alpha, deg)),
    distractors: [
      ...[0, 1, 2].filter((t) => t !== s).map((t) => yStar(particularForm(t, alpha, deg))),
      ...(alpha !== 1 ? [yStar(particularForm(s, 1, deg))] : []),
      ...(deg >= 1 ? [yStar(particularForm(s, alpha, deg, true))] : []),
      yStar(particularForm(s, alpha, deg + 1)),
    ],
    solution,
  };
}

const abOpt = (A: number | Rational, B: number | Rational) =>
  m(`A = ${rat(0).add(A).toLatex()};\\ B = ${rat(0).add(B).toLatex()}`);

function findParameters(rng: Rng): McqDraft {
  if (rng.bool(0.6)) {
    // k = 1 là nghiệm đơn: y_n = An² + B'n.
    let k2 = 1;
    while (k2 === 0 || k2 === 1) k2 = rng.int(-5, 5);
    const b = -(1 + k2);
    const c = k2;
    const A = rng.nonZero(-3, 3);
    const Bt = rng.int(-3, 3);
    const p = A * (4 + 2 * b);
    const q = A * (4 + b) + Bt * (2 + b);
    const minus = rng.bool();
    const Bshown = minus ? -Bt : Bt;
    const form = minus ? "An^2 - Bn" : "An^2 + Bn";
    const stem = `Với giá trị nào của ${m("A, B")} thì ${m(`y_n = ${form}`)} là nghiệm của phương trình ${m(`${lhs(1, b, c)} = ${formatTerms([{ coef: p, body: "n" }, { coef: q }])}`)}?`;
    const Bvar = minus ? "B'" : "B";
    const solution = [
      `${minus ? `Viết ${m("y_n = An^2 + B'n")} với ${m("B' = -B")}. ` : ""}Thay vào vế trái: ${m(tex`A\left[(n+2)^2 ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}(n+1)^2 ${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}n^2\right] + ${Bvar}\left[(n+2) ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}(n+1) ${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}n\right]`)}.`,
      `Hệ số ${m("n^2")} triệt tiêu (vì ${m("k = 1")} là nghiệm của phương trình đặc trưng); còn lại ${m(`${formatTerms([{ coef: 4 + 2 * b, body: "An" }, { coef: 4 + b, body: "A" }, { coef: 2 + b, body: Bvar }])}`)}.`,
      `Đồng nhất với ${m(formatTerms([{ coef: p, body: "n" }, { coef: q }]))}: ${m(`A = ${A}`)}, ${m(`${Bvar} = ${Bt}`)}${minus ? `, tức ${m(`B = ${Bshown}`)}` : ""}.`,
    ].join("\n\n");
    return {
      stem,
      correct: abOpt(A, Bshown),
      distractors: [
        abOpt(Bshown, A),
        abOpt(A, -Bshown),
        abOpt(-A, Bshown),
        abOpt(A, Bshown + 1),
        abOpt(A + 1, Bshown),
        abOpt(A, Bshown - 1),
      ],
      solution,
    };
  }

  let k1 = 0;
  let k2 = 0;
  do {
    k1 = rng.nonZero(-3, 3);
    k2 = rng.nonZero(-3, 3);
  } while (k1 === 1 || k2 === 1);
  const b = -(k1 + k2);
  const c = k1 * k2;
  const S = 1 + b + c;
  const A = rng.nonZero(-3, 3);
  const B = rng.int(-3, 3);
  const p = A * S;
  const q = A * (2 + b) + B * S;
  const stem = `Với giá trị nào của ${m("A, B")} thì ${m("y_n = An + B")} là nghiệm của phương trình ${m(`${lhs(1, b, c)} = ${formatTerms([{ coef: p, body: "n" }, { coef: q }])}`)}?`;
  const solution = [
    `Thay ${m("y_n = An + B")}: vế trái ${m(tex`= A\left[(n+2) ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}(n+1) ${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}n\right] + B(${S})`)}.`,
    `Rút gọn: ${m(formatTerms([{ coef: S, body: "An" }, { coef: 2 + b, body: "A" }, { coef: S, body: "B" }]))}.`,
    `Đồng nhất với ${m(formatTerms([{ coef: p, body: "n" }, { coef: q }]))}: ${m(`A = ${A}`)}, ${m(`B = ${B}`)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: abOpt(A, B),
    distractors: [abOpt(B, A), abOpt(A, -B), abOpt(-A, B), abOpt(A, B + 1), abOpt(A + 1, B), abOpt(A, B - 1)],
    solution,
  };
}

export const gt44 = defineMcqGenerator({
  id: "gt-4.4",
  code: "4.4",
  title: "Dạng nghiệm riêng và tìm tham số của PTSP không thuần nhất",
  topic: TOPIC,
  difficulty: 2,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? identifyDifferenceParticular(rng) : findParameters(rng)),
});

// =============================================================================
// Dạng 4.5 — Nghiệm tổng quát / nghiệm riêng PTSP không thuần nhất
// =============================================================================

const SMALL_ROOTS: Rational[] = [
  ...[1, -1, 2, -2, 3, -3].map((v) => rat(v)),
  rat(1, 2),
  rat(-1, 2),
  rat(1, 3),
  rat(-1, 3),
];

function exponentialRhs(rng: Rng): McqDraft {
  let k1: Rational;
  let k2: Rational;
  let alpha = 0;
  let M = 0;
  const integerRoots = rng.bool();
  const pool = integerRoots ? SMALL_ROOTS.filter((r) => r.isInteger()) : SMALL_ROOTS;
  let coefs: [number, number, number];
  for (;;) {
    [k1, k2] = pickRootPair(rng, pool);
    coefs = fromRoots(k1, k2);
    alpha = rng.pick([2, 3, -2, -1, 1]);
    const [a, b, c] = coefs;
    M = a * alpha * alpha + b * alpha + c;
    if (M !== 0 && Math.abs(M) <= 15) break;
  }
  const [a, b, c] = coefs;
  const shifted = alpha !== 1 && rng.bool();
  const d = shifted ? 1 : rng.nonZero(-3, 3);
  const factor = shifted ? alpha : 1;
  const cs = rat(d * factor, M);
  const pw = powerOf(alpha);
  const rhs = shifted ? formatTerm(d, powerOf(alpha, "n + 1")) : formatTerm(d, pw);
  const eq = `${lhs(a, b, c)} = ${rhs}`;
  const hom = homGeneral(k1, k2);
  const ystarLine = `Vì ${m(tex`\alpha = ${alpha}`)} không là nghiệm của phương trình đặc trưng, tìm ${m(`y_n^* = ${pw ? `A \\cdot ${pw}` : "A"}`)}: thay vào được ${m(`A(${formatTerms([{ coef: a, body: tex`\alpha^2` }, { coef: b, body: tex`\alpha` }, { coef: c }])}) = ${d * factor}`)} với ${m(tex`\alpha = ${alpha}`)}, tức ${m(`${M}A = ${d * factor}`)}, nên ${m(`A = ${cs.toLatex()}`)}.`;
  const rootsLine = `Phương trình đặc trưng ${m(charEq(a, b, c))} có nghiệm ${m(`k_1 = ${k1.toLatex()}`)}, ${m(`k_2 = ${k2.toLatex()}`)}.`;

  if (!integerRoots || rng.bool()) {
    const general = (ystar: string, h = hom) => ynOpt(joinSigned([h, ystar]));
    const stem = `Nghiệm tổng quát của phương trình sai phân ${m(eq)} là`;
    const solution = [rootsLine, ystarLine, `Vậy ${general(formatTerm(cs, pw))}.`].join("\n\n");
    return {
      stem,
      correct: general(formatTerm(cs, pw)),
      distractors: [
        ...(shifted ? [general(formatTerm(cs, powerOf(alpha, "n + 1")))] : []),
        general(shifted ? formatTerm(d, powerOf(alpha, "n + 1")) : formatTerm(d, pw)),
        ...(shifted ? [general(formatTerm(rat(d, M), pw))] : []),
        ...(!rat(alpha, M).equals(1) ? [general(formatTerm(d, powerOf(rat(alpha, M))))] : []),
        general(formatTerm(cs.neg(), pw)),
        general(formatTerm(cs, pw), homGeneral(k1.neg(), k2.neg())),
        general(formatTerm(cs.mul(2), pw)),
        general(formatTerm(cs, pw), homGeneral(k1.neg(), k2)),
      ],
      solution,
      difficulty: 3,
    };
  }

  const r1 = k1.num;
  const r2 = k2.num;
  const solveC = (cstar: Rational, h0: number, h1: number) => {
    const u0 = rat(h0).sub(cstar);
    const u1 = rat(h1).sub(cstar.mul(alpha));
    return [u1.sub(u0.mul(r2)).div(r1 - r2), u0.mul(r1).sub(u1).div(r1 - r2)] as const;
  };
  let y0 = 0;
  let y1 = 0;
  let C: readonly [Rational, Rational];
  do {
    y0 = rng.int(-3, 3);
    y1 = rng.int(-5, 5);
    C = solveC(cs, y0, y1);
  } while (C[0].isZero() || C[1].isZero());
  const particular = (cstar: Rational, c1: Rational, c2: Rational) =>
    ynOpt(
      combo([
        { coef: c1, body: powerOf(r1) },
        { coef: c2, body: powerOf(r2) },
        { coef: cstar, body: pw },
      ]),
    );
  const homOnly = solveC(rat(0), y0, y1);
  const neg = solveC(cs.neg(), y0, y1);
  const undivided = solveC(rat(d * factor), y0, y1);
  const stem = `Nghiệm riêng của phương trình sai phân ${m(eq)} thỏa mãn ${m(`y_0 = ${y0}, y_1 = ${y1}`)} là`;
  const solution = [
    rootsLine,
    ystarLine,
    `Thay điều kiện đầu vào nghiệm ĐẦY ĐỦ ${m(`y_n = ${joinSigned([`${cPow(1, k1)} + ${cPow(2, k2)}`, formatTerm(cs, pw)])}`)}: ${m(`C_1 = ${C[0].toLatex()}`)}, ${m(`C_2 = ${C[1].toLatex()}`)}.`,
    `Vậy ${particular(cs, C[0], C[1])}.`,
  ].join("\n\n");
  return {
    stem,
    correct: particular(cs, C[0], C[1]),
    distractors: [
      particular(cs, homOnly[0], homOnly[1]),
      particular(cs.neg(), neg[0], neg[1]),
      particular(cs, C[1], C[0]),
      particular(rat(d * factor), undivided[0], undivided[1]),
      particular(cs, C[0].neg(), C[1]),
      particular(cs, C[0], C[1].neg()),
    ],
    solution,
    difficulty: 3,
  };
}

/** A n² + B n với hệ số hữu tỉ, viết gọn: `-\dfrac{n^2 + 11n}{2}`. */
function quadraticPart(A: Rational, B: Rational): string {
  const d = A.den * B.den / gcd(A.den, B.den);
  const N2 = A.mul(d).num;
  const N1 = B.mul(d).num;
  if (d === 1) return formatTerms([{ coef: N2, body: "n^2" }, { coef: N1, body: "n" }]);
  if (N2 < 0) return `-${frac(formatTerms([{ coef: -N2, body: "n^2" }, { coef: -N1, body: "n" }]), String(d))}`;
  return frac(formatTerms([{ coef: N2, body: "n^2" }, { coef: N1, body: "n" }]), String(d));
}

function linearRhsWithUnitRoot(rng: Rng): McqDraft {
  let k2 = 1;
  let A = rat(0);
  let B = rat(0);
  let p = 0;
  let q = 0;
  for (;;) {
    k2 = rng.pick([2, 3, -1, -2, -3, 4]);
    const a1 = rng.nonZero(-3, 3);
    const b1 = rng.int(-12, 12);
    A = rat(a1, 2);
    B = rat(b1, 2);
    p = a1 * (1 - k2);
    const q2 = a1 * (3 - k2) + b1 * (1 - k2);
    if (q2 % 2 !== 0 || B.isZero()) continue;
    q = q2 / 2;
    if (q !== 0) break;
  }
  const b = -(1 + k2);
  const c = k2;
  const eq = `${lhs(1, b, c)} = ${formatTerms([{ coef: p, body: "n" }, { coef: q }])}`;
  const homPart = (k: number) => `${cPow(1, rat(k))} + C_2`;
  const general = (A2: Rational, B2: Rational, k = k2) => ynOpt(joinSigned([quadraticPart(A2, B2), homPart(k)]));
  const Bwrong = rat(q).add(A.mul(3 - k2)).div(1 - k2);
  const stem = `Nghiệm tổng quát của phương trình sai phân ${m(eq)} là`;
  const solution = [
    `Phương trình đặc trưng ${m(charEq(1, b, c))} có nghiệm ${m("k_1 = 1")}, ${m(`k_2 = ${k2}`)}: ${m(`y_n^{\\text{tn}} = ${homPart(k2)}`)}.`,
    `Vế phải là đa thức bậc 1 và ${m("k = 1")} là nghiệm đơn nên tìm ${m("y_n^* = n(An + B) = An^2 + Bn")}.`,
    `Thay vào: ${m(`${formatTerms([{ coef: 2 * (1 - k2), body: "An" }, { coef: 3 - k2, body: "A" }, { coef: 1 - k2, body: "B" }])} = ${formatTerms([{ coef: p, body: "n" }, { coef: q }])}`)}, nên ${m(`A = ${A.toLatex()}`)}, ${m(`B = ${B.toLatex()}`)}.`,
    `Vậy ${general(A, B)}.`,
  ].join("\n\n");
  return {
    stem,
    correct: general(A, B),
    distractors: [
      general(A.neg(), B.neg()),
      ...(!Bwrong.isZero() ? [general(A, Bwrong), general(A.neg(), Bwrong.neg())] : []),
      general(A, B, -k2),
      general(A, B.neg()),
    ],
    solution,
    difficulty: 3,
  };
}

export const gt45 = defineMcqGenerator({
  id: "gt-4.5",
  code: "4.5",
  title: "Nghiệm tổng quát và nghiệm riêng của PTSP tuyến tính cấp 2 không thuần nhất",
  topic: TOPIC,
  difficulty: 3,
  draft: ({ rng, slot }) => (slot % 2 === 0 ? exponentialRhs(rng) : linearRhsWithUnitRoot(rng)),
});

export const CHUONG_4 = [gt41, gt42, gt43, gt44, gt45];
