/**
 * Kiểm chứng bộ sinh đề Đại số tuyến tính vô hạn.
 *
 *   npx tsx scripts/verify-linalg-generator.ts [số lần mỗi template × độ khó, mặc định 1000]
 *
 * NGUYÊN TẮC: kiểm tra ĐỘC LẬP với bộ sinh. Script chỉ đọc chuỗi LaTeX của đề (đúng thứ
 * sinh viên nhìn thấy), tự phân tích ma trận / hệ / vectơ rồi giải lại bằng số hữu tỉ BigInt
 * viết riêng ở đây — không dùng matrix.ts, rational.ts hay dữ kiện nội bộ của template.
 *  - Phần I:   phương án đánh dấu phải đúng VÀ cả 3 phương án còn lại phải sai.
 *  - Phần II:  từng mệnh đề được đọc và xét lại chân lý; mệnh đề lạ → lỗi.
 *  - Phần III: đáp án được giải lại từ đề.
 */
import { fork } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import katex from "katex";
import { CORE_TEMPLATES, SAMPLE_TEMPLATES, generateLinearAlgebraExam } from "../src/lib/math/linear-algebra/exam-generator";
import { matchesShortAnswer, normalizeShortAnswer } from "../src/lib/math/linear-algebra/short-answer";
import {
  DIFFICULTIES,
  type Difficulty,
  type GeneratedItem,
  type McqItem,
  type QuestionTemplate,
  type ShortAnswerItem,
  type TemplateSet,
  type TrueFalseItem,
} from "../src/lib/math/linear-algebra/types";

const LIB = path.join(process.cwd(), "src/lib/math/linear-algebra");

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

// =============================================================================
// Số hữu tỉ BigInt + ma trận (cài đặt độc lập)
// =============================================================================

class Q {
  readonly n: bigint;
  readonly d: bigint;
  constructor(n: bigint | number, d: bigint | number = 1) {
    let [a, b] = [BigInt(n), BigInt(d)];
    check(b !== BigInt(0), "chia cho 0");
    let [x, y] = [a < 0 ? -a : a, b < 0 ? -b : b];
    while (y) [x, y] = [y, x % y];
    if (x === BigInt(0)) x = BigInt(1);
    if (b < 0) x = -x;
    a /= x;
    b /= x;
    this.n = a;
    this.d = b;
  }
  add(o: Q) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Q) { return this.add(o.neg()); }
  mul(o: Q) { return new Q(this.n * o.n, this.d * o.d); }
  div(o: Q) { return new Q(this.n * o.d, this.d * o.n); }
  neg() { return new Q(-this.n, this.d); }
  eq(o: Q) { return this.n === o.n && this.d === o.d; }
  get zero() { return this.n === BigInt(0); }
  get sign() { return this.n > 0 ? 1 : this.n < 0 ? -1 : 0; }
  toString() { return this.d === BigInt(1) ? `${this.n}` : `${this.n}/${this.d}`; }
}
type Vec = Q[];
type Mat = Q[][];
const q = (n: number, d = 1) => new Q(n, d);
const O = q(0);
const I1 = q(1);

const mul = (A: Mat, B: Mat): Mat => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s.add(x.mul(B[k][j])), O)));
const mulVec = (A: Mat, v: Vec): Vec => A.map((r) => dotQ(r, v));
const dotQ = (u: Vec, v: Vec): Q => { check(u.length === v.length, "lệch số chiều"); return u.reduce((s, x, i) => s.add(x.mul(v[i])), O); };
const eye = (n: number, k = I1): Mat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? k : O)));
const addMat = (A: Mat, B: Mat): Mat => A.map((r, i) => r.map((x, j) => x.add(B[i][j])));
const scaleMat = (A: Mat, k: Q): Mat => A.map((r) => r.map((x) => x.mul(k)));
const tr = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]));
const eqVec = (u: Vec, v: Vec) => u.length === v.length && u.every((x, i) => x.eq(v[i]));
const eqMat = (A: Mat, B: Mat) => A.length === B.length && A.every((r, i) => eqVec(r, B[i]));
const total = (v: Vec) => v.reduce((s, x) => s.add(x), O);
const traceQ = (A: Mat) => total(A.map((r, i) => r[i]));
/** Định thức theo định nghĩa hoán vị (khác thuật toán của bộ sinh). */
function detQ(A: Mat): Q {
  if (A.length === 1) return A[0][0];
  // Khai triển theo CỘT cuối.
  const c = A.length - 1;
  return A.reduce((s, r, i) => {
    if (r[c].zero) return s;
    const minor = detQ(A.filter((_, k) => k !== i).map((x) => x.slice(0, c)));
    const term = r[c].mul(minor);
    return (i + c) % 2 ? s.sub(term) : s.add(term);
  }, O);
}
function gauss(A: Mat): { R: Mat; pivots: number[] } {
  const R = A.map((r) => r.slice());
  const pivots: number[] = [];
  for (let c = 0; c < R[0].length && pivots.length < R.length; c++) {
    const r = pivots.length;
    const p = R.findIndex((row, i) => i >= r && !row[c].zero);
    if (p < 0) continue;
    [R[p], R[r]] = [R[r], R[p]];
    const inv = I1.div(R[r][c]);
    R[r] = R[r].map((x) => x.mul(inv));
    R.forEach((row, i) => { if (i !== r && !row[c].zero) { const f = row[c]; R[i] = row.map((x, k) => x.sub(f.mul(R[r][k]))); } });
    pivots.push(c);
  }
  return { R, pivots };
}
const rankQ = (A: Mat) => gauss(A).pivots.length;
const inverseQ = (A: Mat): Mat => {
  const { R, pivots } = gauss(A.map((r, i) => [...r, ...eye(A.length)[i]]));
  check(pivots.length === A.length && pivots.every((p, i) => p === i), "ma trận suy biến");
  return R.map((r) => r.slice(A.length));
};
/** Nghiệm duy nhất của Ax = b (ném lỗi nếu không duy nhất). */
function solveUnique(A: Mat, b: Vec): Vec {
  const n = A[0].length;
  const { R, pivots } = gauss(A.map((r, i) => [...r, b[i]]));
  check(pivots.length === n && pivots.every((p, i) => p === i), "hệ không có nghiệm duy nhất");
  return R.slice(0, n).map((r) => r[n]);
}
const powMat = (A: Mat, k: number): Mat => (k === 0 ? eye(A.length) : k % 2 ? mul(A, powMat(A, k - 1)) : powMat(mul(A, A), k / 2));
const adjugateQ = (A: Mat): Mat =>
  A.map((_, i) => A.map((_, j) => { const M = detQ(A.filter((_, r) => r !== j).map((r) => r.filter((_, c) => c !== i))); return (i + j) % 2 ? M.neg() : M; }));

// =============================================================================
// Đa thức nhiều biến và bộ đọc LaTeX
// =============================================================================

/** Khóa đơn thức: tên biến kèm bậc, sắp theo tên ("" = hằng số). */
type Poly = Map<string, Q>;
const constPoly = (c: Q): Poly => (c.zero ? new Map() : new Map([["", c]]));
const addPoly = (p: Poly, r: Poly, k = I1): Poly => {
  const out = new Map(p);
  for (const [key, c] of r) {
    const s = (out.get(key) ?? O).add(c.mul(k));
    if (s.zero) out.delete(key); else out.set(key, s);
  }
  return out;
};
const degreesOf = (key: string): Map<string, number> => new Map(key === "" ? [] : key.split("*").map((f) => { const [v, e] = f.split("^"); return [v, Number(e)] as const; }));
const mulPoly = (p: Poly, r: Poly): Poly => {
  let out: Poly = new Map();
  for (const [k1, c1] of p) for (const [k2, c2] of r) {
    const d = degreesOf(k1);
    for (const [v, e] of degreesOf(k2)) d.set(v, (d.get(v) ?? 0) + e);
    const key = [...d].sort(([x], [y]) => (x < y ? -1 : 1)).map(([v, e]) => `${v}^${e}`).join("*");
    out = addPoly(out, new Map([[key, c1.mul(c2)]]));
  }
  return out;
};
const powPoly = (p: Poly, e: number): Poly => { let out = constPoly(I1); for (let i = 0; i < e; i++) out = mulPoly(out, p); return out; };
const evalPolyAt = (p: Poly, env: Record<string, Q>): Q => {
  let s = O;
  for (const [key, c] of p) {
    let term = c;
    for (const [v, e] of degreesOf(key)) { check(env[v], `biến lạ ${v}`); for (let i = 0; i < e; i++) term = term.mul(env[v]); }
    s = s.add(term);
  }
  return s;
};
const coefOf = (p: Poly, key: string) => p.get(key) ?? O;
const varsOf = (p: Poly) => new Set([...p.keys()].flatMap((k) => [...degreesOf(k).keys()]));
const eqPoly = (p: Poly, r: Poly) => addPoly(p, r, q(-1)).size === 0;

const TOKEN = /\s+|\\left|\\right|\\[,;:! ]|\\d?frac|\\cdot|\\[a-zA-Z]+(?:_\d)?|[a-zA-Z](?:_\d)?|\d+|[-+^(){}]/y;

/** Đọc biểu thức đại số LaTeX (cộng, trừ, nhân, \frac, lũy thừa, ngoặc) thành đa thức. */
function parse(tex: string): Poly {
  const tokens: string[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < tex.length) {
    const at = TOKEN.lastIndex;
    const t = TOKEN.exec(tex);
    check(t, `không đọc được "${tex.slice(at, at + 20)}" trong "${tex}"`);
    if (!/^(\s+|\\left|\\right|\\[,;:! ])$/.test(t[0])) tokens.push(t[0]);
  }
  let i = 0;
  const expect = (t: string) => check(tokens[i++] === t, `thiếu "${t}" trong "${tex}"`);
  const expr = (): Poly => {
    let sign = I1;
    if (tokens[i] === "-") { sign = q(-1); i++; }
    let out = addPoly(new Map(), term(), sign);
    while (tokens[i] === "+" || tokens[i] === "-") { const s = tokens[i++] === "+" ? I1 : q(-1); out = addPoly(out, term(), s); }
    return out;
  };
  const term = (): Poly => {
    let out = factor();
    for (;;) {
      if (tokens[i] === "\\cdot") { i++; out = mulPoly(out, factor()); }
      else if (tokens[i] !== undefined && !/^[-+)}^]$/.test(tokens[i])) out = mulPoly(out, factor());
      else return out;
    }
  };
  const group = (): Poly => { expect("{"); const p = expr(); expect("}"); return p; };
  const factor = (): Poly => {
    const t = tokens[i++];
    check(t !== undefined, `biểu thức cụt "${tex}"`);
    let base: Poly;
    if (t === "(") { base = expr(); expect(")"); }
    else if (/^\d+$/.test(t)) base = constPoly(new Q(BigInt(t)));
    else if (/frac$/.test(t)) {
      const top = group();
      const bottom = group();
      check(bottom.size === 1 && bottom.has(""), `mẫu không phải hằng số trong "${tex}"`);
      base = addPoly(new Map(), top, I1.div(coefOf(bottom, "")));
    } else {
      check(/^(\\[a-zA-Z]+|[a-zA-Z])(_\d)?$/.test(t), `ký hiệu lạ "${t}" trong "${tex}"`);
      base = new Map([[`${t}^1`, I1]]);
    }
    if (tokens[i] === "^") {
      i++;
      if (tokens[i] === "{") { i++; const e = tokens[i++]; if (e === "-") i++; expect("}"); if (e === "-" && base.size === 1 && base.has("")) { const k = Number(tokens[i - 2]); check(k > 0, `số mũ lạ trong "${tex}"`); return powPoly(constPoly(I1.div(coefOf(base, ""))), k); } check(/^\d+$/.test(e), `số mũ lạ trong "${tex}"`); return powPoly(base, Number(e)); }
      // "x^2y": chữ số đầu là số mũ.
      const e = tokens[i++];
      check(/^\d$/.test(e), `số mũ lạ trong "${tex}"`);
      return powPoly(base, Number(e));
    }
    return base;
  };
  const result = expr();
  check(i === tokens.length, `thừa ký hiệu "${tokens.slice(i).join("")}" trong "${tex}"`);
  return result;
}

const number = (tex: string): Q => { const p = parse(tex); check(varsOf(p).size === 0, `"${tex}" không phải hằng số`); return coefOf(p, ""); };
const plain = (text: string) => text.replace(/\$/g, "").replace(/\s+/g, " ").trim();
/** Tách theo dấu phẩy / chấm phẩy ngoài mọi ngoặc. */
function split(text: string, separators: RegExp): string[] {
  const out = [""];
  let depth = 0;
  for (const ch of text) {
    if (/[({[]/.test(ch)) depth++;
    if (/[)}\]]/.test(ch)) depth--;
    if (depth === 0 && separators.test(ch)) out.push(""); else out[out.length - 1] += ch;
  }
  return out;
}
const polyTuple = (tex: string): Poly[] => {
  const inner = /^\s*(?:\\left)?\(([\s\S]*?)(?:\\right)?\)\s*$/.exec(tex);
  check(inner, `không phải bộ tọa độ: "${tex}"`);
  return split(inner[1], /[,;]/).map(parse);
};
const vec = (tex: string): Vec => polyTuple(tex).map((p) => { check(varsOf(p).size === 0, `"${tex}" chứa biến`); return coefOf(p, ""); });
const setOf = (tex: string): Q[] => { const inner = /^\s*\\\{(.*)\\\}\s*$/.exec(tex); check(inner, `không phải tập hợp: "${tex}"`); return inner[1].split(";").map(number); };

const polyMats = (text: string): Poly[][][] =>
  [...text.matchAll(/\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/g)].map((x) => x[1].split("\\\\").map((r) => r.split("&").map(parse)));
const mats = (text: string): Mat[] => polyMats(text).map((A) => A.map((r) => r.map((p) => { check(varsOf(p).size === 0, "ma trận chứa biến"); return coefOf(p, ""); })));
const mat = (text: string): Mat => { const all = mats(text); check(all.length === 1, `cần đúng 1 ma trận, có ${all.length}`); return all[0]; };
const at = (A: Poly[][], name: string, t: Q): Mat => A.map((r) => r.map((p) => evalPolyAt(p, { [name]: t })));

/** Bộ ký hiệu vectơ `v_1 = (...)`, theo thứ tự xuất hiện. */
const named = (text: string, letter: string): Poly[][] =>
  [...plain(text).matchAll(new RegExp(`(?<![a-zA-Z])${letter}_\\d = ((?:\\\\left)?\\([^()]*(?:\\\\right)?\\))`, "g"))].map((x) => polyTuple(x[1]));
const asQ = (v: Poly[]): Vec => v.map((p) => { check(varsOf(p).size === 0, "vectơ chứa biến"); return coefOf(p, ""); });
const namedOne = (text: string, name: string): Poly[] => {
  const x = new RegExp(`(?<![a-zA-Z_])${name} = ((?:\\\\left)?\\([^()]*\\))`).exec(plain(text));
  check(x, `không thấy vectơ ${name}`);
  return polyTuple(x[1]);
};

interface System { A: Poly[][]; b: Poly[] }
/** Đọc hệ `cases`: hệ số của từng ẩn là đa thức theo tham số. */
function system(text: string, unknowns: string[]): System {
  const body = /\\begin\{cases\}([\s\S]*?)\\end\{cases\}/.exec(text);
  check(body, "không thấy hệ phương trình");
  const A: Poly[][] = [];
  const b: Poly[] = [];
  for (const line of body[1].split("\\\\")) {
    const sides = line.split("=");
    check(sides.length === 2, `phương trình lạ: ${line}`);
    const left = parse(sides[0]);
    const row = unknowns.map(() => new Map() as Poly);
    for (const [key, c] of left) {
      const d = degreesOf(key);
      const hit = unknowns.findIndex((u) => d.get(u) === 1);
      check(hit >= 0, `số hạng tự do ở vế trái: ${line}`);
      d.delete(unknowns[hit]);
      row[hit] = addPoly(row[hit], new Map([[[...d].map(([v, e]) => `${v}^${e}`).join("*"), c]]));
    }
    A.push(row);
    b.push(parse(sides[1]));
  }
  return { A, b };
}
const numericSystem = (s: System): { A: Mat; b: Vec } => ({ A: s.A.map(asQ), b: asQ(s.b) });

const detPoly = (A: Poly[][]): Poly => {
  if (A.length === 1) return A[0][0];
  const c = A.length - 1;
  return A.reduce<Poly>((s, r, i) => addPoly(s, mulPoly(r[c], detPoly(A.filter((_, k) => k !== i).map((x) => x.slice(0, c)))), (i + c) % 2 ? q(-1) : I1), new Map());
};

/** Mọi nghiệm của đa thức một biến; lỗi nếu không tách hoàn toàn thành nghiệm nguyên. */
function allRoots(p: Poly, name: string): number[] {
  const degree = Math.max(...[...p.keys()].map((k) => degreesOf(k).get(name) ?? 0));
  let coefs = Array.from({ length: degree + 1 }, (_, i) => coefOf(p, degree - i === 0 ? "" : `${name}^${degree - i}`));
  const roots: number[] = [];
  for (let r = -80; r <= 80 && coefs.length > 1; r++) {
    for (;;) {
      const next: Q[] = [];
      let acc = O;
      for (const c of coefs) { acc = acc.mul(q(r)).add(c); next.push(acc); }
      if (!acc.zero || coefs.length === 1) break;
      coefs = next.slice(0, -1);
      roots.push(r);
    }
  }
  check(coefs.length === 1 && !coefs[0].zero, "đa thức không tách hết thành nghiệm nguyên");
  return roots;
}
const unique = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);

/** Điều kiện tham số đọc từ "m = a", "m \in {..}", "m \notin {..}", "m \ne a". */
interface Condition { inside: boolean; values: string }
const keyOf = (values: Q[]) => [...new Set(values.map(String))].sort().join("|");
function condition(tex: string, name: string): Condition {
  const x = plain(tex);
  const v = name.replace("\\", "\\\\");
  const single = new RegExp(`^${v} (=|\\\\ne) (.+)$`).exec(x);
  if (single) return { inside: single[1] === "=", values: keyOf([number(single[2])]) };
  const many = new RegExp(`^${v} (\\\\in|\\\\notin) (.+)$`).exec(x);
  check(many, `điều kiện lạ: ${x}`);
  return { inside: many[1] === "\\in", values: keyOf(setOf(many[2])) };
}
const sameCondition = (c: Condition, inside: boolean, values: number[]) => c.inside === inside && c.values === keyOf(values.map((v) => q(v)));

const systemKind = (A: Mat, b: Vec): "none" | "infinite" | "unique" => {
  const r = rankQ(A);
  return rankQ(A.map((x, i) => [...x, b[i]])) > r ? "none" : r < A[0].length ? "infinite" : "unique";
};
/** Mọi giá trị tham số làm hệ 3×3 vô nghiệm / vô số nghiệm. */
function specialValues(s: System, name: string) {
  const roots = unique(allRoots(detPoly(s.A), name));
  const kind = (t: number) => systemKind(at(s.A, name, q(t)), at([s.b], name, q(t))[0]);
  return { roots, none: roots.filter((t) => kind(t) === "none"), infinite: roots.filter((t) => kind(t) === "infinite") };
}

/** Giá trị riêng nguyên (kể cả bội), từ det(A - tI) khai triển bằng đa thức. */
const eigenvalues = (A: Mat): number[] =>
  allRoots(detPoly(A.map((r, i) => r.map((x, j) => addPoly(constPoly(x), i === j ? new Map([["t^1", q(-1)]]) : new Map())))), "t");
const isEigenvector = (A: Mat, v: Vec): boolean => v.some((x) => !x.zero) && rankQ([v, mulVec(A, v)]) === 1;
const shift = (A: Mat, t: number) => addMat(A, eye(A.length, q(-t)));
const isDiagonalizable = (A: Mat) => unique(eigenvalues(A)).reduce((s, t) => s + A.length - rankQ(shift(A, t)), 0) === A.length;

/** Tính biểu thức ma trận "2A^2B^{-1}A^* - 3I" với các ma trận cụ thể. */
function matrixExpression(tex: string, env: Record<string, Mat>): Mat {
  const x = plain(tex).replace(/\\left|\\right|[()]/g, "");
  const n = Object.values(env)[0].length;
  let out = eye(n, O);
  for (const t of x.matchAll(/\s*([-+]?)\s*(\\frac\{\d+\}\{\d+\}|\d*)((?:[A-Z](?:\^(?:T|\*|\d|\{-?\d+\}))?)+)/g)) {
    let M = eye(n, (t[2] === "" ? I1 : number(t[2])).mul(q(t[1] === "-" ? -1 : 1)));
    for (const f of t[3].matchAll(/([A-Z])(?:\^(T|\*|\d|\{-?\d+\}))?/g)) {
      const base = f[1] === "I" ? eye(n) : env[f[1]];
      check(base, `ma trận lạ ${f[1]}`);
      const e = f[2]?.replace(/[{}]/g, "");
      const F = e === undefined ? base : e === "T" ? tr(base) : e === "*" ? adjugateQ(base) : Number(e) < 0 ? powMat(inverseQ(base), -Number(e)) : powMat(base, Number(e));
      M = mul(M, F);
    }
    out = addMat(out, M);
  }
  return out;
}

/**
 * Biểu thức ma trận có ngoặc: "A^2(B - 2A)B^2", "2(A^2B^3 - 2A^3B^2)^{-1}". Đọc đệ quy và
 * giữ nguyên thứ tự nhân.
 */
function matrixAlgebra(tex: string, env: Record<string, Mat>): Mat {
  const n = Object.values(env)[0].length;
  const tokens = plain(tex).replace(/\\left|\\right/g, "").match(/\^\{-?\d+\}|\^\d|\d+|[A-Z()+-]|\S/g) ?? [];
  let i = 0;
  const sumOf = (): Mat => {
    let out = eye(n, O);
    let sign = I1;
    if (tokens[i] === "-") { sign = q(-1); i++; }
    for (;;) {
      out = addMat(out, scaleMat(productOf(), sign));
      if (tokens[i] !== "+" && tokens[i] !== "-") return out;
      sign = tokens[i++] === "-" ? q(-1) : I1;
    }
  };
  const productOf = (): Mat => {
    let out: Mat = eye(n);
    let factors = 0;
    while (tokens[i] !== undefined && !/^[-+)]$/.test(tokens[i])) {
      const t = tokens[i++];
      let base: Mat;
      if (t === "(") { base = sumOf(); check(tokens[i++] === ")", `thiếu ")" trong ${tex}`); }
      else if (/^\d+$/.test(t)) base = eye(n, number(t));
      else { base = t === "I" ? eye(n) : env[t]; check(base, `ký hiệu lạ "${t}" trong ${tex}`); }
      if (tokens[i]?.startsWith("^")) {
        const e = Number(tokens[i++].replace(/[\^{}]/g, ""));
        base = e < 0 ? powMat(inverseQ(base), -e) : powMat(base, e);
      }
      out = mul(out, base);
      factors++;
    }
    check(factors > 0, `tích rỗng trong ${tex}`);
    return out;
  };
  const result = sumOf();
  check(i === tokens.length, `thừa ký hiệu trong ${tex}`);
  return result;
}

/** Giá trị vectơ của "3a_1 - a_2 + 2x" khi biết từng vectơ. */
const vectorExpression = (tex: string, env: Record<string, Vec>): Vec => {
  const p = parse(tex);
  check([...p.keys()].every((k) => env[k.replace("^1", "")]), `vectơ lạ trong ${tex}`);
  const names = Object.keys(env);
  return env[names[0]].map((_, i) => names.reduce((s, name) => s.add(coefOf(p, `${name}^1`).mul(env[name][i])), O));
};

/** Ma trận của ánh xạ từ công thức `f(x) = (2x_1 + x_2; ...)`. */
function mapMatrix(stem: string): Mat {
  const rows = polyTuple(grab(stem, /f\(x\) = (\([^()]*\))/));
  const n = Number(grab(stem, /f: \\mathbb\{R\}\^(\d)/));
  return rows.map((p) => {
    const row = Array.from({ length: n }, (_, j) => coefOf(p, `x_${j + 1}^1`));
    check(row.filter((x) => !x.zero).length === p.size, "công thức ánh xạ có số hạng lạ");
    return row;
  });
}

/** Các hệ k vectơ tiêu biểu trong R^n: độc lập, có vectơ không, có vectơ tỉ lệ, có tổ hợp tuyến tính... */
function families(n: number, k: number): Mat[] {
  const e = (i: number, c = 1): Vec => Array.from({ length: n }, (_, j) => (j === i % n ? q(c) : O));
  const base = Array.from({ length: k }, (_, i) => e(i));
  const withLast = (v: Vec) => [...base.slice(0, k - 1), v];
  return [
    base,
    base.map((v, i) => (i === 0 ? v : v.map((x, j) => x.add(base[i - 1][j])))),
    withLast(e(0, 0)),
    withLast(e(0, 2)),
    withLast(Array.from({ length: n }, () => I1)),
    [e(0), e(0, 2), ...base.slice(2)].slice(0, k),
    [e(0, 0), ...base.slice(1)],
    base.map((_, i) => e(0, i + 1)),
  ];
}

/** Ma trận đặc (không đường chéo) có định thức cho trước, vài mẫu khác nhau. */
const samplesWithDet = (n: number, d: Q): Mat[] =>
  [1, 2, 3].map((k) => {
    const L = eye(n).map((r, i) => r.map((x, j) => (j < i ? q(((i + j + k) % 3) - 1) : x)));
    const U = eye(n).map((r, i) => r.map((x, j) => (j > i ? q(((i * k + j) % 4) - 1) : x)));
    const D = eye(n);
    D[k % n][k % n] = d;
    return mul(mul(L, D), U);
  });
const quadraticMatrix = (tex: string, n: number): Mat => {
  const p = parse(tex);
  const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? coefOf(p, `x_${i + 1}^2`) : coefOf(p, `x_${Math.min(i, j) + 1}^1*x_${Math.max(i, j) + 1}^1`).div(q(2)))));
  const used = A.flatMap((r, i) => r.filter((x, j) => j >= i && !x.zero)).length;
  check(used === p.size, "dạng toàn phương có số hạng lạ");
  return A;
};
const canonicalCoefs = (tex: string, n: number): string => {
  const p = parse(tex);
  const c = Array.from({ length: n }, (_, i) => coefOf(p, `y_${i + 1}^2`));
  check(c.filter((x) => !x.zero).length === p.size, "dạng chính tắc có số hạng lạ");
  return c.map(String).sort().join("|");
};
/** Hình chiếu trực giao lên span(basis): kiểm tra bằng định nghĩa. */
const isProjection = (p: Vec, u: Vec, basis: Mat) =>
  rankQ([...basis, p]) === rankQ(basis) && basis.every((b) => dotQ(b, u.map((x, i) => x.sub(p[i]))).zero);
/** Vectơ thứ k của Gram–Schmidt: vuông góc với span(v₁..v_{k−1}) và v_k − u ∈ span đó. */
const isGramSchmidt = (u: Vec, previous: Mat, v: Vec) => isProjection(v.map((x, i) => x.sub(u[i])), v, previous);

const grab = (text: string, re: RegExp): string => { const x = re.exec(plain(text)); check(x, `không khớp ${re}`); return x[1]; };

// =============================================================================
// Phần I — với mỗi đề trả về hàm xét một phương án là đúng hay sai
// =============================================================================

type OptionJudge = (item: McqItem) => (option: string) => boolean;

const MCQ: Record<string, OptionJudge> = {
  p1_det_scaling: ({ stem }) => {
    const n = Number(grab(stem, /vuông cấp (\d)/));
    const [a, b] = [number(grab(stem, /\\det A = (-?\d+)/)), number(grab(stem, /\\det B = (-?\d+)/))];
    const values = samplesWithDet(n, a).map((A, i) => detQ(matrixExpression(grab(stem, /\\det\\left\((.*?)\\right\)/), { A, B: tr(samplesWithDet(n, b)[2 - i]) })));
    check(values.every((v) => v.eq(values[0])), "giá trị phụ thuộc A, B");
    return (o) => number(plain(o)).eq(values[0]);
  },
  p1_inverse_matrix: ({ stem }) => {
    const [A, B] = mats(stem);
    if (!B) return (o) => eqMat(mul(A, mat(o)), eye(3));
    return stem.includes("$AX = B$") ? (o) => eqMat(mul(A, mat(o)), B) : (o) => eqMat(mul(mat(o), A), B);
  },
  p1_singular_param: ({ stem }) => {
    const roots = unique(allRoots(detPoly(polyMats(stem)[0]), "m"));
    return (o) => sameCondition(condition(o, "m"), !stem.includes("khả nghịch khi và chỉ khi"), roots);
  },
  p1_matrix_power: ({ stem }) => {
    const A = mat(stem);
    const n = Number(grab(stem, /A\^\{(\d+)\}/));
    const An = powMat(A, n);
    if (stem.includes("Tổng tất cả")) return (o) => number(plain(o)).eq(total(An.flat()));
    return (o) => {
      const x = /^(-?)(\d+)\^\{(\d+)\}A$/.exec(plain(o));
      check(x, `phương án lạ ${o}`);
      return eqMat(An, scaleMat(A, new Q((x[1] ? BigInt(-1) : BigInt(1)) * BigInt(x[2]) ** BigInt(x[3]))));
    };
  },
  p1_polynomial_inverse: ({ stem }) => {
    const p = parse(grab(stem, /thỏa mãn (.*?) = 0/));
    // Ma trận đồng hành của x² + bx + c (sau khi chia cho hệ số đầu).
    const [b, c] = [coefOf(p, "A^1").div(coefOf(p, "A^2")), coefOf(p, "I^1").div(coefOf(p, "A^2"))];
    check(p.size === 3, "đẳng thức lạ");
    const A = [[O, c.neg()], [I1, b.neg()]];
    const target = matrixExpression(grab(stem, /Khi đó \(?(A[^)]*?)\)?\^\{-1\} bằng/), { A });
    return (o) => eqMat(mul(target, matrixExpression(o, { A })), eye(2));
  },
  p1_system_param: ({ stem }) => {
    const s = specialValues(system(stem, ["x", "y", "z"]), "m");
    return (o) => sameCondition(condition(o, "m"), true, stem.includes("Hệ vô nghiệm khi") ? s.none : s.infinite);
  },
  p1_system_combo: ({ stem }) => {
    const names = stem.includes("x_4") ? ["x_1", "x_2", "x_3", "x_4"] : ["x", "y", "z"];
    const { A, b } = numericSystem(system(stem, names));
    const x = solveUnique(A, b);
    const value = evalPolyAt(parse(grab(stem, /T = (.*?) bằng/)), Object.fromEntries(names.map((n, i) => [n, x[i]])));
    return (o) => number(plain(o)).eq(value);
  },
  p1_homogeneous_dimension: ({ stem }) => {
    const A = polyMats(stem)[0];
    if (stem.includes("Số chiều của không gian nghiệm")) {
      const M = A.map(asQ);
      return (o) => number(plain(o)).eq(q(M[0].length - rankQ(M)));
    }
    // Hạng giảm chỉ có thể xảy ra tại nghiệm của một định thức con cấp 3 khác đa thức 0.
    const minor = [0, 1, 2, 3].map((skip) => detPoly(A.map((r) => r.filter((_, j) => j !== skip)))).find((p, i) => p.size > 0 && i >= 2);
    check(minor, "không có định thức con phù hợp");
    const values = unique(allRoots(minor, "m")).filter((t) => 4 - rankQ(at(A, "m", q(t))) === 2);
    return (o) => sameCondition(condition(o, "m"), true, values);
  },
  p1_general_solution: ({ stem }) => {
    const names = stem.includes("x_4") ? ["x_1", "x_2", "x_3", "x_4"] : ["x", "y", "z"];
    const { A, b } = numericSystem(system(stem, names));
    return (o) => {
      const x = polyTuple(grab(o, /^\(.*?\) = (.*)$/));
      const solves = A.every((r, i) => eqPoly(x.reduce<Poly>((s, p, j) => addPoly(s, p, r[j]), new Map()), constPoly(b[i])));
      const directions = ["s", "t"].map((p) => x.map((c) => coefOf(c, `${p}^1`)));
      return solves && rankQ(directions) === names.length - rankQ(A);
    };
  },
  p1_coordinates: ({ stem }) => {
    const polynomial = stem.includes("P_2[x]");
    const coefs = (p: Poly) => [coefOf(p, ""), coefOf(p, "x^1"), coefOf(p, "x^2")];
    const basis = polynomial ? [1, 2, 3].map((i) => coefs(parse(grab(stem, new RegExp(`p_${i} = ([^,]*?)(?:,|\\. Tọa)`))))) : named(stem, "v").map(asQ);
    const u = polynomial ? coefs(parse(grab(stem, / q = (.*?) trong/))) : asQ(namedOne(stem, "u"));
    const x = solveUnique(tr(basis), u);
    return (o) => eqVec(vec(plain(o)), x);
  },
  p1_transition_matrix: ({ stem }) => {
    const [B, C] = [tr(named(stem, "v").map(asQ)), tr(named(stem, "w").map(asQ))];
    check(rankQ(B) === B.length && rankQ(C) === C.length, "không phải cơ sở");
    return (o) => eqMat(mul(B, mat(o)), C);
  },
  p1_param_rank: ({ stem }) => {
    const A = named(stem, "v");
    const roots = unique(allRoots(detPoly(A), "m"));
    const values = stem.includes("phụ thuộc tuyến tính") ? roots : roots.filter((t) => rankQ(at(A, "m", q(t))) === 2);
    return (o) => sameCondition(condition(o, "m"), true, values);
  },
  p1_eigen_polynomial: ({ stem }) => {
    const text = plain(stem);
    const given = /đặc trưng \\det\(A - \\lambda I\) = (.*?)\. /.exec(text);
    const eigen = given ? allRoots(parse(given[1]), "\\lambda") : grab(stem, /giá trị riêng là (.*?)\. /).split(/;(?:\\;)?/).map((x) => Number(number(x).n));
    check(eigen.length === 3 && (!given || coefOf(parse(given[1]), "\\lambda^3").eq(q(-1))), "đa thức đặc trưng lạ");
    const A = [[q(eigen[0]), q(1), q(2)], [O, q(eigen[1]), q(-1)], [O, O, q(eigen[2])]];
    const value = text.includes("Vết của ma trận") ? traceQ(matrixExpression(grab(stem, /Vết của ma trận (.*?) bằng/), { A })) : detQ(matrixExpression(grab(stem, /Giá trị của \\det\\left\((.*?)\\right\) bằng/), { A }));
    return (o) => number(plain(o)).eq(value);
  },
  p1_linear_map_image: ({ stem }) => {
    const pairs = [...plain(stem).matchAll(/f(\([^()]*\)) = (\([^()]*\))/g)].map((x) => [vec(x[1]), vec(x[2])]);
    const F = tr(mul(inverseQ(pairs.map((p) => p[0])), pairs.map((p) => p[1])));
    const image = mulVec(F, vec(grab(stem, /Khi đó f(\(.*?\)) bằng/)));
    return (o) => eqVec(vec(plain(o)), image);
  },
  p1_eigenvector: ({ stem }) => {
    const [A, D] = mats(stem);
    if (D) return (o) => { const P = mat(o); return !detQ(P).zero && eqMat(mul(A, P), mul(P, D)); };
    const t = number(grab(stem, /\\lambda = (-?\d+)/));
    return (o) => { const v = vec(plain(o)); return v.some((x) => !x.zero) && eqVec(mulVec(A, v), v.map((x) => x.mul(t))); };
  },
  p1_diagonalizable_param: ({ stem }) => {
    const A = polyMats(stem)[0];
    // Giá trị riêng không phụ thuộc m (kiểm ở 3 giá trị), rồi quét mọi m nguyên.
    const spectra = [-7, 0, 11].map((t) => eigenvalues(at(A, "m", q(t))).join());
    check(new Set(spectra).size === 1, "giá trị riêng phụ thuộc m");
    const values: number[] = [];
    for (let t = -40; t <= 40; t++) if (isDiagonalizable(at(A, "m", q(t)))) values.push(t);
    check(values.length === 1, "số giá trị m chéo hóa được khác 1");
    return (o) => sameCondition(condition(o, "m"), true, values);
  },
  dm_det_shift: ({ stem }) => {
    const value = detQ(matrixAlgebra(grab(stem, /Giá trị của \\det\\left\((.*?)\\right\) là/), { A: mat(stem) }));
    return (o) => number(plain(o)).eq(value);
  },
  dm_rank_choice: ({ stem, options }) => {
    const r = Number(grab(stem, /có hạng bằng (\d)/));
    const listed = Object.values(options);
    const others = listed.filter((o) => o.includes("pmatrix"));
    check(others.length === 3 && options.D === "Tất cả các đáp án còn lại", "phương án D phải là 'Tất cả các đáp án còn lại'");
    const hits = others.filter((o) => rankQ(mat(o)) === r).length;
    check(hits === 1 || hits === 3, `có ${hits} ma trận hạng ${r}`);
    return (o) => (o === options.D ? hits === 3 : hits === 1 && rankQ(mat(o)) === r);
  },
  dm_cramer_matrix: () => (o) => {
    const M = mat(o);
    return M[0].length === M.length + 1 && !detQ(M.map((r) => r.slice(0, -1))).zero;
  },
  dm_general_solution: ({ stem }) => {
    const names = stem.includes("x_5") ? ["x_1", "x_2", "x_3", "x_4", "x_5"] : ["x_1", "x_2", "x_3", "x_4"];
    const { A, b } = numericSystem(system(stem, names));
    check(A.length === 3 && rankQ(A) === 3, "hạng của hệ khác 3");
    return (o) => {
      const parts = /^x = (\(.*\)),\\; (.*) \\in \\mathbb\{R\}$/.exec(plain(o));
      check(parts, `phương án lạ ${o}`);
      const x = polyTuple(parts[1]);
      const free = parts[2].split(", ");
      check(x.every((p) => [...varsOf(p)].every((v) => free.includes(v))), "biến không khai báo là ẩn tự do");
      const solves = A.every((r, i) => eqPoly(x.reduce<Poly>((s, p, j) => addPoly(s, p, r[j]), new Map()), constPoly(b[i])));
      return solves && rankQ(free.map((v) => x.map((c) => coefOf(c, `${v}^1`)))) === names.length - 3;
    };
  },
  dm_vector_combination: ({ stem }) => {
    const a = named(stem, "a").map(asQ);
    const [left, right] = grab(stem, /biết (.*?), là$/).split(" = ");
    return (o) => {
      const env = { x: vec(plain(o)), ...Object.fromEntries(a.map((v, i) => [`a_${i + 1}`, v])) };
      return eqVec(vectorExpression(left, env), vectorExpression(right, env));
    };
  },
  dm_coordinates: ({ stem }) => {
    if (!stem.includes("(b)")) {
      const a = named(stem, "a").map(asQ);
      check(rankQ(a) === 3, "(a) không phải cơ sở");
      const x = asQ(namedOne(stem, "x"));
      return (o) => eqVec(mulVec(tr(a), vec(plain(o))), x);
    }
    const T = [1, 2, 3].map((i) => { const x = new RegExp(`\\$b_${i} = ([^$]+)\\$`).exec(stem); check(x, "thiếu b_i"); const p = parse(x[1]); return [1, 2, 3].map((j) => coefOf(p, `a_${j}^1`)); });
    check(rankQ(T) === 3, "(b) không phải cơ sở");
    const x = vec(grab(stem, /có tọa độ (\([^()]*\)) theo cơ sở \(a\)/));
    return (o) => eqVec(mulVec(tr(T), vec(plain(o))), x);
  },
  dm_map_value: ({ stem }) => {
    const A = mapMatrix(stem);
    const twice = stem.includes("f\\left(f(");
    const u = vec(grab(stem, twice ? /Vectơ f\\left\(f(\(.*?\))\\right\) là/ : /Vectơ f(\(.*?\)) là/));
    const value = twice ? mulVec(A, mulVec(A, u)) : mulVec(A, u);
    return (o) => eqVec(vec(plain(o)), value);
  },
  dm_linearity: ({ stem }) => {
    const args = (tex: string) => { const p = parse(tex); return [coefOf(p, "x^1"), coefOf(p, "y^1")]; };
    const known = [...plain(stem).matchAll(/f\(([^()]*)\) = (\([^()]*\))/g)].map((x) => [args(x[1]), vec(x[2])]);
    check(known.length === 2, "cần đúng 2 dữ kiện");
    const fxy = mul(inverseQ(known.map((k) => k[0])), known.map((k) => k[1]));
    const [target] = mul([args(grab(stem, /Khi đó f\(([^()]*)\) là/))], fxy);
    return (o) => eqVec(vec(plain(o)), target);
  },
  eu_p1_norm_combination: ({ stem }) => {
    const text = plain(stem);
    const [a, b] = [number(grab(stem, /\\\|u\\\| = (\d+)/)), number(grab(stem, /\\\|v\\\| = (\d+)/))];
    const inner = /\\langle u, v \\rangle = (-?\d+)/.exec(text);
    const uv = inner ? number(inner[1]) : number(grab(stem, /\\\|u \+ v\\\|\^2 = (\d+)/)).sub(a.mul(a)).sub(b.mul(b)).div(q(2));
    check(uv.mul(uv).sub(a.mul(a).mul(b).mul(b)).sign < 0, "vi phạm bất đẳng thức Cauchy–Schwarz");
    const combo = parse(grab(stem, /Giá trị của \\\|(.*?)\\\|\^2 bằng/));
    const [c, d] = [coefOf(combo, "u^1"), coefOf(combo, "v^1")];
    const value = c.mul(c).mul(a).mul(a).add(q(2).mul(c).mul(d).mul(uv)).add(d.mul(d).mul(b).mul(b));
    return (o) => number(plain(o)).eq(value);
  },
  eu_p1_gram_schmidt: ({ stem }) => {
    const v = named(stem, "v").map(asQ);
    return (o) => isGramSchmidt(vec(plain(o)), v.slice(0, -1), v[v.length - 1]);
  },
  eu_p1_projection: ({ stem }) => {
    const basis = named(stem, "w").map(asQ);
    const u = asQ(namedOne(stem, "u"));
    return (o) => isProjection(vec(plain(o)), u, basis);
  },
  eu_p1_canonical_form: ({ stem }) => {
    const n = stem.includes("x_3") ? 3 : 2;
    const eigen = eigenvalues(quadraticMatrix(grab(stem, /q = (.*?) về dạng/), n)).map((t) => String(t)).sort().join("|");
    return (o) => canonicalCoefs(plain(o), n) === eigen;
  },
};

// =============================================================================
// Phần II — mỗi mệnh đề khớp đúng một mẫu và được xét lại chân lý
// =============================================================================

type StatementRule = [RegExp, (...groups: string[]) => boolean];
const TF: Record<string, (item: TrueFalseItem) => StatementRule[]> = {
  p2_det_properties: ({ stem }) => {
    const n = Number(grab(stem, /vuông cấp (\d)/));
    const As = samplesWithDet(n, number(grab(stem, /\\det A = (-?\d+)/)));
    const Bs = samplesWithDet(n, number(grab(stem, /\\det B = (-?\d+)/))).map(tr);
    const pairs = As.flatMap((A) => Bs.map((B) => ({ A, B })));
    const always = (f: (env: { A: Mat; B: Mat }) => boolean) => pairs.every(f);
    const sums = new Set(pairs.map(({ A, B }) => String(detQ(addMat(A, B)))));
    return [
      [/^\\det\((.*?)\) = (\S+?)(?:, trong đó A\^\* là ma trận phụ hợp của A)?\.$/, (e, v) => always((env) => detQ(matrixExpression(e, env)).eq(number(v)))],
      [/^Ma trận phụ hợp A\^\* của A có \\det\(A\^\*\) = (\S+)\.$/, (v) => always(({ A }) => detQ(adjugateQ(A)).eq(number(v)))],
      [/^Với mọi ma trận A, B thỏa mãn giả thiết, ta có \(AB\)\^\{-1\} = (\S+)\.$/, (e) => always((env) => eqMat(mul(mul(env.A, env.B), matrixExpression(e, env)), eye(n)))],
      [/^Hạng của ma trận AB bằng (\d)\.$/, (v) => always(({ A, B }) => rankQ(mul(A, B)) === Number(v))],
      [/^Với mọi ma trận A, B thỏa mãn giả thiết, ta có \\det\(A \+ B\) = (\S+)\.$/, (v) => sums.size === 1 && sums.has(v)],
      [/^Giả thiết đã cho chưa đủ để xác định giá trị của \\det\(A \+ B\)\.$/, () => sums.size > 1],
      [/^Ma trận phụ hợp A\^\* của A khả nghịch và \(A\^\*\)\^\{-1\} = (\S+)\.$/, (e) => always((env) => eqMat(mul(matrixExpression(e, env), adjugateQ(env.A)), eye(n)))],
    ];
  },
  p2_param_matrix: ({ stem }) => {
    const A = polyMats(stem)[0];
    const roots = unique(allRoots(detPoly(A), "m"));
    const here = (t: string) => at(A, "m", number(t));
    return [
      [/^Với m = (\S+) thì \\det A = (\S+)\.$/, (t, v) => detQ(here(t)).eq(number(v))],
      [/^Ma trận A khả nghịch khi và chỉ khi (.*)\.$/, (c) => sameCondition(condition(c, "m"), false, roots)],
      [/^Với m = (\S+) thì hạng của ma trận A bằng (\d)\.$/, (t, v) => rankQ(here(t)) === Number(v)],
      [/^Có đúng (\d+) giá trị nguyên của m thuộc đoạn \[(-?\d+); (-?\d+)\] để ma trận A khả nghịch\.$/, (v, lo, hi) => { let c = 0; for (let t = Number(lo); t <= Number(hi); t++) if (!detQ(at(A, "m", q(t))).zero) c++; return c === Number(v); }],
      [/^Tổng tất cả các giá trị của m để ma trận A suy biến bằng (\S+)\.$/, (v) => total(roots.map((r) => q(r))).eq(number(v))],
      [/^Với m = (\S+) thì \\det\(2A\^\{-1\}\) = (.+)\.$/, (t, v) => detQ(scaleMat(inverseQ(here(t)), q(2))).eq(number(v))],
      [/^Với m = (\S+), hệ thuần nhất AX = 0 (có nghiệm không tầm thường|chỉ có nghiệm tầm thường)\.$/, (t, w) => (rankQ(here(t)) < 3) === w.startsWith("có")],
    ];
  },
  p2_system_lambda: ({ stem }) => {
    const s = system(stem, ["x", "y", "z"]);
    const L = "\\lambda";
    const { roots } = specialValues(s, L);
    const here = (t: string) => ({ A: at(s.A, L, number(t)), b: at([s.b], L, number(t))[0] });
    const kind = (t: string) => { const { A, b } = here(t); return systemKind(A, b); };
    return [
      [/^Hệ có nghiệm duy nhất khi và chỉ khi (.*)\.$/, (c) => sameCondition(condition(c, L), false, roots)],
      [/^Với \\lambda = (\S+), hệ (có vô số nghiệm|vô nghiệm)\.$/, (t, w) => kind(t) === (w === "vô nghiệm" ? "none" : "infinite")],
      [/^Với \\lambda = (\S+), hệ có nghiệm duy nhất \(x, y, z\) = (.*)\.$/, (t, v) => { const { A, b } = here(t); return eqVec(solveUnique(A, b), vec(v)); }],
      [/^Với \\lambda = (\S+) thì r\(A\) = (\d),\\; r\(\\bar\{A\}\) = (\d)\.$/, (t, p, r) => { const { A, b } = here(t); return rankQ(A) === Number(p) && rankQ(A.map((x, i) => [...x, b[i]])) === Number(r); }],
      [/^Có đúng (\d) giá trị của \\lambda để hệ \*\*không\*\* có nghiệm duy nhất\.$/, (v) => roots.length === Number(v)],
    ];
  },
  p2_homogeneous_system: ({ stem }) => {
    const P = polyMats(stem)[0];
    if (!stem.includes("tham số thực")) {
      const A = P.map(asQ);
      const r = rankQ(A);
      const dim = A[0].length - r;
      return [
        [/^Hạng của ma trận A bằng (\d)\.$/, (v) => r === Number(v)],
        [/^Không gian nghiệm của hệ có số chiều bằng (\d)\.$/, (v) => dim === Number(v)],
        [/^Vectơ v = (.*) là một nghiệm của hệ\.$/, (v) => mulVec(A, vec(v)).every((x) => x.zero)],
        [/^Hệ AX = b có nghiệm với mọi b \\in \\mathbb\{R\}\^(\d)\.$/, (n) => { check(Number(n) === A.length, "sai số hàng"); return r === A.length; }],
        [/^Tồn tại b \\in \\mathbb\{R\}\^(\d) để hệ AX = b vô nghiệm\.$/, (n) => { check(Number(n) === A.length, "sai số hàng"); return r < A.length; }],
        [/^Mọi họ gồm (\d) nghiệm của hệ đều phụ thuộc tuyến tính\.$/, (k) => Number(k) > dim],
        [/^Tồn tại (\d) nghiệm của hệ độc lập tuyến tính\.$/, (k) => Number(k) <= dim],
        [/^Hệ có vô số nghiệm\.$/, () => dim > 0],
        [/^Hệ chỉ có nghiệm tầm thường\.$/, () => dim === 0],
      ];
    }
    // Các giá trị làm giảm hạng nằm trong nghiệm của định thức con (cột 1, 2, 3).
    const special = unique(allRoots(detPoly(P.map((r) => r.slice(0, 3))), "m"));
    const drops = special.some((t) => rankQ(at(P, "m", q(t))) < 3);
    const here = (t: string) => at(P, "m", number(t));
    return [
      [/^Với m = (\S+) thì hạng của ma trận A bằng (\d)\.$/, (t, v) => rankQ(here(t)) === Number(v)],
      [/^Với m = (\S+), không gian nghiệm của hệ có số chiều bằng (\d)\.$/, (t, v) => 4 - rankQ(here(t)) === Number(v)],
      [/^Với m = (\S+), vectơ v = (.*) là một nghiệm của hệ\.$/, (t, v) => mulVec(here(t), vec(v)).every((x) => x.zero)],
      [/^Với mọi giá trị của m, hệ luôn có nghiệm không tầm thường\.$/, () => P[0].length > P.length],
      [/^Tồn tại giá trị của m để hệ chỉ có nghiệm tầm thường\.$/, () => P[0].length <= P.length],
      [/^Tồn tại giá trị của m để không gian nghiệm của hệ có số chiều bằng 2\.$/, () => special.some((t) => rankQ(at(P, "m", q(t))) === 2)],
      [/^Với mọi giá trị của m, không gian nghiệm của hệ có số chiều khác 2\.$/, () => !special.some((t) => rankQ(at(P, "m", q(t))) === 2)],
      [/^Với mọi m và mọi b \\in \\mathbb\{R\}\^3, hệ AX = b có nghiệm\.$/, () => !drops],
      [/^Tồn tại m và b \\in \\mathbb\{R\}\^3 để hệ AX = b vô nghiệm\.$/, () => drops],
    ];
  },
  p2_vector_family: ({ stem }) => {
    const V = named(stem, "v");
    const roots = unique(allRoots(detPoly(V), "m"));
    const here = (t: string) => at(V, "m", number(t));
    const inSpan = (t: string, w: string) => rankQ([...here(t), vec(w)]) === rankQ(here(t));
    const F = "\\\\\\{v_1, v_2, v_3\\\\\\}";
    return [
      [new RegExp(`^Họ ${F} là một cơ sở của \\\\mathbb\\{R\\}\\^3 khi và chỉ khi (.*)\\.$`), (c) => sameCondition(condition(c, "m"), false, roots)],
      [new RegExp(`^Với m = (\\S+), họ ${F} (phụ thuộc|độc lập) tuyến tính\\.$`), (t, w) => (rankQ(here(t)) < 3) === (w === "phụ thuộc")],
      [new RegExp(`^Với m = (\\S+), hạng của họ vectơ ${F} bằng (\\d)\\.$`), (t, v) => rankQ(here(t)) === Number(v)],
      [new RegExp(`^Với m = (\\S+), vectơ u = (.*) có tọa độ (.*) trong cơ sở ${F}\\.$`), (t, u, c) => eqVec(solveUnique(tr(here(t)), vec(u)), vec(c))],
      [/^Với m = (\S+), vectơ w = (.*?\)) biểu diễn tuyến tính được qua v_1, v_2, v_3\.$/, inSpan],
      [/^Với m = (\S+), vectơ w = (.*?\)) không biểu diễn tuyến tính được qua v_1, v_2, v_3\.$/, (t, w) => !inSpan(t, w)],
      [/^Với mọi m, họ \\\{v_1, v_2, v_3, w_0\\\} với w_0 = (.*) phụ thuộc tuyến tính\.$/, (w) => vec(w).length < 4],
      [/^Tồn tại m để họ \\\{v_1, v_2, v_3, w_0\\\} với w_0 = (.*) độc lập tuyến tính\.$/, (w) => vec(w).length >= 4],
    ];
  },
  p2_basis_change: ({ stem }) => {
    const [B, C] = [tr(named(stem, "v").map(asQ)), tr(named(stem, "w").map(asQ))];
    const P = mul(inverseQ(B), C);
    const [b, c] = ["\\\\mathcal\\{B\\}", "\\\\mathcal\\{B\\}'"];
    return [
      [/^P = (.*)\.$/, (M) => eqMat(mul(B, mat(M)), C)],
      [new RegExp(`^Ma trận chuyển cơ sở từ ${c} sang ${b} là (.*)\\.$`), (M) => eqMat(mul(C, mat(M)), B)],
      [/^\\det P = (\S+)\.$/, (v) => detQ(P).eq(number(v))],
      [new RegExp(`^Vectơ u = (.*) có tọa độ (.*) trong cơ sở ${b}\\.$`), (u, x) => eqVec(mulVec(B, vec(x)), vec(u))],
      [new RegExp(`^Nếu vectơ x có tọa độ (.*) trong cơ sở ${c} thì x có tọa độ (.*) trong cơ sở ${b}\\.$`), (y, x) => eqVec(mulVec(C, vec(y)), mulVec(B, vec(x)))],
      [new RegExp(`^Với mọi vectơ x \\\\in \\\\mathbb\\{R\\}\\^\\d, ta có \\[x\\]_\\{(.*?)\\} = P\\[x\\]_\\{(.*?)\\}\\.$`), (l, r) => { check(l !== r, "công thức lạ"); return eqMat(P, l.endsWith("'") ? inverseQ(P) : P); }],
    ];
  },
  p2_eigen_diagonalization: ({ stem }) => {
    const A = mat(stem);
    const eigen = eigenvalues(A);
    return [
      [/^\\lambda = (\S+) là một giá trị riêng của A\.$/, (t) => detQ(shift(A, Number(t))).zero],
      [/^v = (.*) là một vectơ riêng của A\.$/, (v) => isEigenvector(A, vec(v))],
      [/^Ma trận A (không )?chéo hóa được trên \\mathbb\{R\}\.$/, (no) => isDiagonalizable(A) === (no === undefined)],
      [/^Không gian riêng của A ứng với giá trị riêng \\lambda = (\S+) có số chiều bằng (\d)\.$/, (t, v) => { check(eigen.includes(Number(t)), "không phải giá trị riêng"); return 3 - rankQ(shift(A, Number(t))) === Number(v); }],
      [/^\\det A = (\S+)\.$/, (v) => detQ(A).eq(number(v))],
      [/^Vết của ma trận A\^(\d) bằng (\S+)\.$/, (k, v) => traceQ(powMat(A, Number(k))).eq(number(v))],
      [/^\\mu = (\S+) là một giá trị riêng của ma trận (.*)\.$/, (t, e) => detQ(shift(matrixExpression(e, { A }), Number(t))).zero],
    ];
  },
  p2_linear_map: ({ stem }) => {
    const names = stem.includes("x_4") ? ["x_1", "x_2", "x_3", "x_4"] : ["x", "y", "z"];
    const f = polyTuple(grab(stem, /xác định bởi f\([^()]*\) = (\([^()]*\))/));
    const A = f.map((p) => { check([...p.keys()].every((k) => names.includes(k.replace("^1", ""))), "không tuyến tính"); return names.map((n) => coefOf(p, `${n}^1`)); });
    const r = rankQ(A);
    const inImage = (w: string) => rankQ(A.map((x, i) => [...x, vec(w)[i]])) === r;
    return [
      [/^\\dim\(\\operatorname\{Ker\} f\) = (\d)\.$/, (v) => names.length - r === Number(v)],
      [/^f(\([^()]*\)) = (.*)\.$/, (u, w) => eqVec(mulVec(A, vec(u)), vec(w))],
      [/^Ánh xạ f (là|không là) đơn ánh\.$/, (w) => (r === names.length) === (w === "là")],
      [/^Ánh xạ f (là|không là) toàn ánh\.$/, (w) => (r === 3) === (w === "là")],
      [/^Vectơ w = (.*?\)) thuộc \\operatorname\{Im\} f\.$/, inImage],
      [/^Vectơ w = (.*?\)) không thuộc \\operatorname\{Im\} f\.$/, (w) => !inImage(w)],
      [/^Cột thứ (\d) của ma trận của f trong các cơ sở chính tắc là (.*) \(viết theo hàng\)\.$/, (j, v) => eqVec(tr(A)[Number(j) - 1], vec(v))],
      [/^Vectơ v = (.*) thuộc \\operatorname\{Ker\} f\.$/, (v) => mulVec(A, vec(v)).every((x) => x.zero)],
    ];
  },
  eu_p2_vectors: ({ stem }) => {
    const [u, v] = [asQ(namedOne(stem, "u")), asQ(namedOne(stem, "v"))];
    const w = namedOne(stem, "w");
    const minus = u.map((x, i) => x.sub(v[i]));
    const uv = dotQ(u, v);
    return [
      [/^\\langle u, v \\rangle = (\S+)\.$/, (s) => uv.eq(number(s))],
      [/^Vectơ w trực giao với u khi và chỉ khi m = (\S+)\.$/, (t) => { const p = w.reduce<Poly>((s, x, i) => addPoly(s, x, u[i]), new Map()); return !coefOf(p, "m^1").zero && evalPolyAt(p, { m: number(t) }).zero; }],
      [/^Góc giữa hai vectơ u và v là góc (nhọn|tù)\.$/, (k) => uv.sign === (k === "nhọn" ? 1 : -1)],
      [/^\\\|u - v\\\|\^2 = (\S+)\.$/, (s) => dotQ(minus, minus).eq(number(s))],
      [/^Trực giao hóa Gram–Schmidt họ .*? vectơ thứ hai thu được là (.*)\.$/, (x) => isGramSchmidt(vec(x), [u], v)],
      [/^\\cos\^2\(u, v\) = (\S+)\.$/, (s) => uv.mul(uv).div(dotQ(u, u).mul(dotQ(v, v))).eq(number(s))],
    ];
  },
  eu_p2_quadratic: ({ stem }) => {
    const n = stem.includes("x_3") ? 3 : 2;
    const A = quadraticMatrix(grab(stem, /q\(x\) = (.*?)\. Gọi/), n);
    const eigen = eigenvalues(A);
    // Tiêu chuẩn Sylvester, độc lập với giá trị riêng.
    const definite = A.every((_, k) => detQ(A.slice(0, k + 1).map((r) => r.slice(0, k + 1))).sign > 0);
    return [
      [/^A = (.*)\.$/, (M) => eqMat(mat(M), A)],
      [/^\\lambda = (\S+) là một giá trị riêng của A\.$/, (t) => detQ(shift(A, Number(t))).zero],
      [/^Dạng toàn phương q (không )?xác định dương\.$/, (no) => definite === (no === undefined)],
      [/^Tồn tại phép biến đổi trực giao đưa q về dạng (.*)\.$/, (f) => canonicalCoefs(f, n) === eigen.map(String).sort().join("|")],
      [/^Trong dạng chính tắc của q có đúng (\d) hệ số dương\.$/, (v) => eigen.filter((t) => t > 0).length === Number(v)],
      [/^q(\([^()]*\)) = (\S+)\.$/, (x, v) => dotQ(vec(x), mulVec(A, vec(x))).eq(number(v))],
      [/^Giá trị lớn nhất của q\(x\) trên mặt cầu đơn vị \\\|x\\\| = 1 bằng (\S+)\.$/, (v) => Math.max(...eigen) === Number(v)],
    ];
  },
  dm_two_matrices: ({ stem }) => {
    const [A, B] = mats(stem);
    const env = { A, B };
    return [
      [/^\\det ([AB]) = (\S+)\.$/, (name, v) => detQ(env[name as "A" | "B"]).eq(number(v))],
      [/^\\det\\left\((.*)\\right\) = (\S+)\.$/, (e, v) => detQ(matrixAlgebra(e, env)).eq(number(v))],
      [/^([A-Z].*) = ([A-Z].*)\.$/, (l, r) => eqMat(matrixAlgebra(l, env), matrixAlgebra(r, env))],
    ];
  },
  dm_system_five_unknowns: ({ stem }) => {
    const names = ["x_1", "x_2", "x_3", "x_4", "x_5"];
    const { A, b } = numericSystem(system(stem, names));
    const augmented = A.map((r, i) => [...r, b[i]]);
    const canonical = (M: Mat) => gauss(M).R.filter((r) => r.some((x) => !x.zero));
    const reduced = canonical(augmented);
    check(systemKind(A, b) === "infinite" && gauss(A).pivots.join() === "0,1,2", "x_4, x_5 không phải ẩn tự do");
    return [
      [/ta có thể thu được ma trận (.*)\.$/, (M) => eqMat(canonical(mat(M)), reduced)],
      [/^Hệ phương trình có vô số nghiệm với (\d) ẩn tự do\.$/, (v) => 5 - rankQ(A) === Number(v)],
      [/^x = (\(.*\)) là một nghiệm của hệ phương trình thuần nhất tương ứng với hệ đã cho\.$/, (x) => mulVec(A, vec(x)).every((y) => y.zero)],
      [/đều thỏa mãn x_1 \+ x_2 \+ x_3 \+ x_4 \+ x_5 = (.*)\.$/, (e) => {
        // Đẳng thức đúng với mọi nghiệm ⇔ thêm nó vào hệ không làm tăng hạng.
        const p = parse(e);
        const row = [...names.map((n) => I1.sub(coefOf(p, `${n}^1`))), coefOf(p, "")];
        return rankQ([...augmented, row]) === rankQ(augmented);
      }],
    ];
  },
  dm_vector_theory: ({ stem }) => {
    const n = Number(grab(stem, /\\mathbb\{R\}\^(\d)/));
    const S = "\\\\mathbb\\{R\\}\\^\\d";
    const F = "\\\\\\{([^{}]*)\\\\\\}";
    const re = (text: string) => new RegExp(`^${text.replace(/S/g, () => S).replace(/F/g, () => F)}\\.$`);
    const free = (f: Mat) => rankQ(f) === f.length;
    const spans = (f: Mat) => rankQ(f) === n;
    const zero = (v: Vec) => v.every((x) => x.zero);
    const every = Array.from({ length: n + 2 }, (_, k) => families(n, k + 1)).flat();
    const full = families(n, n);
    const sub = (f: Mat, list: string) => f.slice(0, list.split(", ").length);
    const inSpan = (f: Mat, i: number) => { const rest = f.filter((_, k) => k !== i); return rankQ(rest) === rankQ(f); };
    const kind = (f: Mat, word: string) => (word === "độc lập" ? free(f) : !free(f));
    /** Mệnh đề "Nếu p thì c" trên các hệ n vectơ tiêu biểu. */
    const implies = (p: (f: Mat) => boolean, c: (f: Mat) => boolean) => { check(full.some(p), "giả thiết không bao giờ xảy ra"); return full.filter(p).every(c); };
    return [
      [re("Mọi cơ sở của S đều có (\\d) vectơ"), (k) => every.filter((f) => free(f) && spans(f)).every((f) => f.length === Number(k))],
      [re("Có một cơ sở của S gồm (\\d) vectơ"), (k) => every.some((f) => free(f) && spans(f) && f.length === Number(k))],
      [re("Mọi hệ gồm (\\d) vectơ (độc lập tuyến tính|khác vectơ không) trong S đều là cơ sở của S"), (k, w) => families(n, Number(k)).filter((f) => (w.startsWith("độc") ? free(f) : !f.some(zero))).every((f) => free(f) && spans(f))],
      [re("Mọi hệ sinh của S đều có (ít nhất|đúng) (\\d) vectơ"), (w, k) => every.filter(spans).every((f) => (w === "đúng" ? f.length === Number(k) : f.length >= Number(k)))],
      [re("Mọi hệ vectơ (độc lập tuyến tính )?trong S không thể có quá (\\d) vectơ"), (w, k) => every.filter((f) => !w || free(f)).every((f) => f.length <= Number(k))],
      [re("Mọi hệ gồm (\\d) vectơ trong S đều phụ thuộc tuyến tính"), (k) => !families(n, Number(k)).some(free)],
      [re("Có một hệ gồm (\\d) vectơ trong S độc lập tuyến tính"), (k) => families(n, Number(k)).some(free)],
      [re("Mọi hệ gồm (\\d) vectơ trong S đều (không phải )?là hệ sinh của S"), (k, no) => families(n, Number(k)).every((f) => spans(f) === !no)],
      [re("Nếu hệ vectơ F (độc lập|phụ thuộc) tuyến tính thì hệ F cũng (độc lập|phụ thuộc) tuyến tính"), (a, u, b, v) => implies((f) => kind(sub(f, a), u), (f) => kind(sub(f, b), v))],
      [re("Nếu hệ vectơ F chứa vectơ không thì hệ phụ thuộc tuyến tính"), () => implies((f) => f.some(zero), (f) => !free(f))],
      [re("Nếu hệ vectơ F phụ thuộc tuyến tính thì hệ chứa vectơ không"), () => implies((f) => !free(f), (f) => f.some(zero))],
      [re("Nếu hệ vectơ F phụ thuộc tuyến tính thì (có ít nhất một|mỗi) vectơ của hệ (?:đều )?biểu diễn tuyến tính được qua các vectơ còn lại"), (_, w) => implies((f) => !free(f), (f) => (w === "mỗi" ? f.every((__, i) => inSpan(f, i)) : f.some((__, i) => inSpan(f, i))))],
      [re("Nếu hệ vectơ F độc lập tuyến tính thì hạng của hệ bằng (\\d)"), (a, k) => implies((f) => free(sub(f, a)), (f) => rankQ(sub(f, a)) === Number(k))],
      [re("Nếu hệ vectơ F có hạng bằng (\\d) thì hệ độc lập tuyến tính"), (a, k) => implies((f) => rankQ(sub(f, a)) === Number(k), (f) => free(sub(f, a)))],
      [re("Nếu hệ vectơ F độc lập tuyến tính và a_\\d (khác vectơ không|không biểu diễn tuyến tính được qua hệ đó) thì hệ F độc lập tuyến tính"), (a, w, b) => implies((f) => free(sub(f, a)) && (w.startsWith("khác") ? !zero(f[n - 1]) : !inSpan(f, n - 1)), (f) => free(sub(f, b)))],
    ];
  },
  dm_map_eigen: ({ stem }) => {
    const A = mapMatrix(stem);
    const eigen = unique(eigenvalues(A));
    const [low, high] = [eigen[0], eigen[eigen.length - 1]];
    return [
      [/^a_\{(\d)(\d)\} \+ a_\{(\d)(\d)\} = (\S+)\.$/, (i, j, k, l, v) => A[+i - 1][+j - 1].add(A[+k - 1][+l - 1]).eq(number(v))],
      [/^Tổng các giá trị riêng \*\*phân biệt\*\* của (A(?:\^\d)?) là (\S+)\.$/, (e, v) => unique(eigenvalues(matrixAlgebra(e, { A }))).reduce((s, t) => s + t, 0) === Number(v)],
      [/^x = (\(.*\)) là một vectơ riêng ứng với giá trị riêng lớn nhất của A\.$/, (x) => { const v = vec(x); return v.some((y) => !y.zero) && mulVec(shift(A, high), v).every((y) => y.zero); }],
      [/^Các vectơ riêng ứng với giá trị riêng nhỏ nhất của A hợp với vectơ không tạo thành một không gian con (\d) chiều\.$/, (d) => 3 - rankQ(shift(A, low)) === Number(d)],
    ];
  },
};

// =============================================================================
// Phần III — giải lại đáp án từ đề
// =============================================================================

const SHORT: Record<string, (item: ShortAnswerItem) => Q> = {
  p3_inverse_sum: ({ stem }) => {
    const [A, B] = mats(stem);
    if (!B) return total(inverseQ(A).flat());
    const right = parse(grab(stem, /thỏa mãn AX = (.*?)\. /));
    check(coefOf(right, "B^1").eq(I1) && right.size === 2, "phương trình ma trận lạ");
    return total(mul(inverseQ(addMat(A, eye(3, coefOf(right, "X^1").neg()))), B).flat());
  },
  p3_determinant_roots: ({ stem }) => {
    const roots = unique(allRoots(detPoly(polyMats(stem)[0]), "m"));
    return total(roots.map((r) => q(stem.includes("tổng bình phương") ? r * r : r)));
  },
  p3_system_lambda: ({ stem }) => {
    const s = specialValues(system(stem, ["x", "y", "z"]), "\\lambda");
    const expr = /Tính (\d a - \d b|\da - \db)\./.exec(plain(stem));
    if (!expr) return total(s.roots.map((r) => q(r)));
    check(s.infinite.length === 1 && s.none.length === 1, "a hoặc b không duy nhất");
    return evalPolyAt(parse(expr[1]), { a: q(s.infinite[0]), b: q(s.none[0]) });
  },
  p3_interpolation: ({ stem }) => {
    const generic = parse(grab(stem, /f\(x\) = (.*?) thỏa mãn/));
    const letters = [...generic.keys()].map((k) => [...degreesOf(k)].find(([v]) => v !== "x")![0]).sort();
    const points = [...plain(stem).matchAll(/f\((-?\d+)\) = (-?\d+)/g)].map((x) => [number(x[1]), number(x[2])]);
    const rows = points.map(([x]) => letters.map((l) => evalPolyAt(generic, { x, ...Object.fromEntries(letters.map((k) => [k, k === l ? I1 : O])) })));
    const c = solveUnique(rows, points.map((p) => p[1]));
    return evalPolyAt(parse(grab(stem, /T = (.*?)\.$/)), Object.fromEntries(letters.map((l, i) => [l, c[i]])));
  },
  p3_coordinate_sum: ({ stem }) => {
    const B = tr(named(stem, "v").map(asQ));
    const W = named(stem, "w").map(asQ);
    if (W.length === 0) return total(solveUnique(B, asQ(namedOne(stem, "u"))));
    return total(solveUnique(tr(W), mulVec(B, vec(grab(stem, /Biết vectơ u có tọa độ (\(.*?\)) trong cơ sở/)))));
  },
  p3_span_param: ({ stem }) => {
    const [v1, v2] = named(stem, "v").map(asQ);
    const u = namedOne(stem, "u");
    // u = αv₁ + βv₂: hệ tuyến tính theo (α, β, tham số).
    const names = [...new Set(u.flatMap((p) => [...varsOf(p)]))].sort();
    const x = solveUnique(u.map((p, i) => [v1[i], v2[i], ...names.map((n) => coefOf(p, `${n}^1`).neg())]), u.map((p) => coefOf(p, "")));
    if (names.length === 1) return x[2];
    return evalPolyAt(parse(grab(stem, /Tính (.*?)\.$/)), Object.fromEntries(names.map((n, i) => [n, x[2 + i]])));
  },
  p3_eigen_unknown: ({ stem }) => {
    const A = polyMats(stem)[0];
    const v = asQ(namedOne(stem, "v"));
    const names = [...new Set(A.flat().flatMap((p) => [...varsOf(p)]))].sort();
    const rows = A.map((r, i) => [...names.map((n) => r.reduce((s, p, j) => s.add(coefOf(p, `${n}^1`).mul(v[j])), O)), v[i].neg()]);
    const rhs = A.map((r) => r.reduce((s, p, j) => s.sub(coefOf(p, "").mul(v[j])), O));
    const trace = /vết của A bằng (-?\d+)/.exec(plain(stem));
    if (trace) {
      rows.push([...names.map((n) => total(A.map((r, i) => coefOf(r[i], `${n}^1`)))), O]);
      rhs.push(number(trace[1]).sub(total(A.map((r, i) => coefOf(r[i], "")))));
    }
    return total(solveUnique(rows, rhs));
  },
  p3_eigen_trace: ({ stem }) => traceQ(matrixExpression(grab(stem, /của ma trận (A\S*(?: [-+] \S+)?)(?: \(viết|\.)/), { A: mat(stem) })),
  eu_p3_distance_squared: ({ stem }) => {
    const u = asQ(namedOne(stem, "u"));
    const basis = [asQ(namedOne(stem, "a")), ...(stem.includes("$b = ") ? [asQ(namedOne(stem, "b"))] : [])];
    // Khoảng cách² = det Gram(basis, u) / det Gram(basis).
    const gram = (vs: Mat) => detQ(vs.map((x) => vs.map((y) => dotQ(x, y))));
    return gram([...basis, u]).div(gram(basis));
  },
  eu_p3_orthogonal_params: ({ stem }) => {
    const x = namedOne(stem, "x");
    const names = [...new Set(x.flatMap((p) => [...varsOf(p)]))].sort();
    const vs = named(stem, "v").map(asQ);
    return total(solveUnique(
      vs.map((v) => names.map((n) => x.reduce((s, p, i) => s.add(coefOf(p, `${n}^1`).mul(v[i])), O))),
      vs.map((v) => x.reduce((s, p, i) => s.sub(coefOf(p, "").mul(v[i])), O)),
    ));
  },
  dm_inverse_fraction: ({ stem }) => {
    const B = inverseQ(mat(stem));
    const expr = grab(stem, /(?:Tổng|Giá trị của biểu thức) (.*?) là \\dfrac\{m\}\{n\}/);
    const terms = [...expr.matchAll(/\s*([-+]?)\s*(\d*)b_\{(\d)(\d)\}/g)];
    check(terms.length === 3 && terms.map((t) => t[0]).join("") === expr, `biểu thức lạ ${expr}`);
    const value = total(terms.map(([, sign, k, i, j]) => B[+i - 1][+j - 1].mul(q((sign === "-" ? -1 : 1) * Number(k || 1)))));
    const sumOf = value.n + value.d;
    return new Q(sumOf < 0 ? -sumOf : sumOf);
  },
  dm_fixed_unknown: ({ stem }) => {
    const names = ["x_1", "x_2", "x_3", "x_4"];
    const { A, b } = numericSystem(system(stem, names));
    check(A.length === 4 && systemKind(A, b) === "infinite", "hệ không có vô số nghiệm");
    const target = parse(/T = /.test(plain(stem)) ? grab(stem, /biểu thức T = (.*?) nhận/) : grab(stem, /vô số nghiệm và (x_\d) là ẩn/));
    const row = names.map((n) => coefOf(target, `${n}^1`));
    // Biểu thức không đổi trên tập nghiệm ⇔ hàng hệ số của nó thuộc không gian hàng của A.
    check(rankQ([...A, row]) === rankQ(A), "biểu thức phụ thuộc ẩn tự do");
    if (row.filter((x) => !x.zero).length === 1) names.forEach((_, i) => check(!row[i].zero || rankQ([...A, eye(4)[i]]) > rankQ(A), "có hai ẩn cùng không đổi"));
    return dotQ(row, solveUnique([...gauss(A).R.filter((r) => r.some((x) => !x.zero)), [O, O, O, I1]], [...gauss(A.map((r, i) => [...r, b[i]])).R.slice(0, 3).map((r) => r[4]), q(7)]));
  },
  dm_transition_det: ({ stem }) => {
    const MA = tr(named(stem, "a").map(asQ));
    const hard = stem.includes("[x]_b");
    check(plain(stem).includes(`[x]_a = T[x]_${hard ? "b" : "e"}`), "đề không nêu quy ước");
    const MB = hard ? tr(named(stem, "b").map(asQ)) : eye(3);
    // Cột j của T là tọa độ theo (a) của vectơ thứ j của cơ sở nguồn.
    return detQ(tr(tr(MB).map((v) => solveUnique(MA, v))));
  },
  dm_preimage: ({ stem }) => {
    const A = mat(stem);
    const names = A[0].map((_, i) => `x_${i + 1}`);
    const image = vec(grab(stem, /thỏa mãn f\(x\) = (\([^()]*\))/));
    const [, left, right, ask] = /\) và (.*?) = (-?\d+)\. Tìm (x_\d)\.$/.exec(plain(stem)) ?? [];
    check(ask, "đề lạ");
    const p = parse(left);
    return solveUnique([...A, names.map((n) => coefOf(p, `${n}^1`))], [...image, number(right)])[names.indexOf(ask)];
  },
};

// =============================================================================
// LaTeX
// =============================================================================

const katexCache = new Set<string>();
const katexParse = (katex as unknown as { __parse(tex: string, options: object): unknown }).__parse;

function assertBalanced(tex: string): void {
  let depth = 0;
  for (let i = 0; i < tex.length; i++) {
    if (tex[i] === "\\") { i++; continue; }
    if (tex[i] === "{") depth++;
    if (tex[i] === "}") check(--depth >= 0, `thừa "}" trong ${tex}`);
  }
  check(depth === 0, `thiếu "}" trong ${tex}`);
  const stack: string[] = [];
  for (const [, kind, name] of tex.matchAll(/\\(begin|end)\{(\w+)\}/g)) {
    if (kind === "begin") stack.push(name); else check(stack.pop() === name, `\\end{${name}} lệch cặp trong ${tex}`);
  }
  check(stack.length === 0, `thiếu \\end trong ${tex}`);
  check((tex.match(/\\left(?![a-z])/g) ?? []).length === (tex.match(/\\right(?![a-z])/g) ?? []).length, `\\left/\\right lệch cặp trong ${tex}`);
}

/** Trả về các công thức; kiểm tra ký tự xấu, cặp $, ngoặc, dấu kép và cú pháp KaTeX. */
function verifyLatex(text: string, render: boolean): string[] {
  const bad = /NaN|Infinity|undefined|\bnull\b|\[object|\d\.\d|\de[-+]\d/.exec(text);
  check(!bad, `văn bản chứa "${bad?.[0]}": ${text.slice(0, 200)}`);
  check(text.trim() !== "", "văn bản rỗng");
  check((text.replace(/\$\$/g, "").match(/\$/g) ?? []).length % 2 === 0 && (text.match(/\$\$/g) ?? []).length % 2 === 0, `lẻ dấu $: ${text.slice(0, 200)}`);
  check((text.match(/\*\*/g) ?? []).length % 2 === 0, `lẻ dấu **: ${text.slice(0, 200)}`);
  const formulas: string[] = [];
  const outside = text.replace(/\$\$([^$]+)\$\$|\$([^$]+)\$/g, (_, d: string | undefined, i: string | undefined) => { formulas.push((d ?? i)!); return " "; });
  check(!/[\\$^{}]/.test(outside), `LaTeX nằm ngoài $...$: ${outside.slice(0, 200)}`);
  for (const tex of formulas) {
    if (katexCache.has(tex)) continue;
    assertBalanced(tex);
    const ugly = /[-+]\s*[-+]\s*[\d\\a-zA-Z(]|\\cdot\s*-|(?<![\d}_])1(?:[a-z](?![a-z])|\\lambda|A|I)|(?<![\d.])0[a-zA-Z]/.exec(tex.replace(/\\\\|&/g, " ; "));
    check(!ugly, `biểu thức viết xấu "${ugly?.[0]}" trong ${tex}`);
    if (render) katex.renderToString(tex, { throwOnError: true, strict: "error", displayMode: true });
    else katexParse(tex, { throwOnError: true, strict: "error", displayMode: true });
    if (katexCache.size > 50000) katexCache.clear();
    katexCache.add(tex);
  }
  return formulas;
}

/**
 * Giá trị của biểu thức ma trận SỐ: tổng các tích `k·M₁M₂…` với M là pmatrix, ma trận bổ
 * sung hoặc bộ tọa độ (coi là cột). Trả về null nếu có ký hiệu chữ hay dạng khác.
 */
function numericMatrix(tex: string): Mat | null {
  const store: Mat[] = [];
  const put = (M: Mat) => `@${store.push(M) - 1}@`;
  // Một bộ tọa độ có phép tính bên trong: "(2 \\cdot 3 + 1; 4)".
  if (/^\s*(?:\\left)?\(/.test(tex)) {
    try { const v = vec(tex); if (v.length > 1) return v.map((x) => [x]); } catch { /* dạng khác */ }
  }
  const cells = (body: string) => body.split("\\\\").map((r) => r.split("&").map(number));
  try {
    const text = tex
      .replace(/\\left\(\\begin\{array\}\{[c|]+\}([\s\S]*?)\\end\{array\}\\right\)/g, (_, body: string) => put(cells(body)))
      .replace(/\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/g, (_, body: string) => put(cells(body)))
      .replace(/(?:\\left)?\([^()@]*[,;][^()@]*\)/g, (t) => put(vec(t).map((x) => [x])))
      .replace(/\s+/g, "");
    if (store.length === 0 || !/^(?:[-+]?[^@+]*?(?:@\d+@)+)+$/.test(text)) return null;
    let out: Mat | null = null;
    for (const [, sign, k, factors] of text.matchAll(/([-+]?)([^@]*?)((?:@\d+@)+)/g)) {
      const scalar = (k === "" ? I1 : number(k.replace(/\\cdot$/, ""))).mul(q(sign === "-" ? -1 : 1));
      const product = [...factors.matchAll(/@(\d+)@/g)].map((x) => store[Number(x[1])]).reduce(mul);
      out = out ? addMat(out, scaleMat(product, scalar)) : scaleMat(product, scalar);
    }
    return out;
  } catch {
    return null;
  }
}

/** Tính lại mọi chuỗi "x = y = z" đọc được trong lời giải; trả về số đẳng thức đã kiểm. */
function verifyEqualities(formulas: string[]): number {
  let checked = 0;
  for (const tex of formulas) {
    if (/\\to(?![a-z])|\\ne(?![a-z])/.test(tex)) continue;
    if (tex.includes("\\longrightarrow")) {
      // Biến đổi sơ cấp trên hàng phải giữ nguyên dạng bậc thang rút gọn.
      const sides = tex.replace(/\.\s*$/, "").split("\\longrightarrow").map(numericMatrix);
      check(sides.length === 2 && sides[0] && sides[1], `phép biến đổi hàng lạ: ${tex}`);
      const [before, after] = sides.map((M) => gauss(M!).R.filter((r) => r.some((x) => !x.zero)));
      check(eqMat(before, after), `hai ma trận không tương đương hàng: ${tex}`);
      checked++;
      continue;
    }
    for (const part of tex.split(/\\Leftrightarrow|\\Rightarrow|\\quad|\\;/).flatMap((x) => split(x.replace(/\.\s*$/, ""), /[,;]/))) {
      const texts = split(part, /=/);
      const sides = texts.map((s) => { try { return parse(s); } catch { return null; } });
      const matrixSides = texts.map(numericMatrix);
      for (let i = 1; i < sides.length; i++) {
        const [l, r] = [sides[i - 1], sides[i]];
        const [L, R] = [matrixSides[i - 1], matrixSides[i]];
        if (L && R) {
          check(eqMat(L, R), `lời giải có đẳng thức ma trận sai: ${part}`);
          checked++;
        }
        if (!l || !r) continue;
        const names = new Set([...varsOf(l), ...varsOf(r)]);
        // "m = 3" là phép gán; chỉ so hai hằng số hoặc hai đa thức cùng một tham số.
        const comparable = names.size === 0 || (names.size === 1 && (names.has("m") || names.has("\\lambda")) && varsOf(l).size === 1 && varsOf(r).size === 1);
        if (!comparable) continue;
        check(eqPoly(l, r), `lời giải có đẳng thức sai: ${part}`);
        checked++;
      }
    }
  }
  return checked;
}

// =============================================================================
// Kiểm tra một câu
// =============================================================================

function verifyItem(item: GeneratedItem, template: QuestionTemplate, seed: number, difficulty: Difficulty, render: boolean): number {
  const { metadata: md } = item;
  check(md.templateId === template.templateId && md.seed === seed && md.difficulty === difficulty, "metadata sai");
  check(md.part === template.part && item.part === template.part && md.chapter === template.chapter, "metadata phần/chương sai");
  check(md.isEuclid === template.isEuclid && md.isEuclid === (md.chapter === "euclid"), "cờ isEuclid sai");
  verifyLatex(item.stem, render);
  const equalities = verifyEqualities(verifyLatex(item.solution, render));
  check(item.solution.length > 80, "lời giải quá ngắn");

  if (item.part === "part1_mcq") {
    const entries = Object.entries(item.options);
    check(entries.map(([k]) => k).join("") === "ABCD", "thiếu phương án");
    check(new Set(entries.map(([, o]) => o.replace(/\s+/g, ""))).size === 4, "phương án trùng nhau");
    const judge = MCQ[md.templateId];
    check(judge, "chưa có bộ kiểm chứng độc lập");
    const isCorrect = judge(item);
    // Kết quả của phương án đúng phải xuất hiện trong lời giải.
    const core = plain(item.options[item.correct]);
    check(plain(item.solution).includes(core), `lời giải không nêu đáp án ${core}`);
    for (const [key, option] of entries) {
      verifyLatex(option, render);
      const truth = isCorrect(option);
      check(truth === (key === item.correct), `phương án ${key} (${option}) thực tế ${truth ? "đúng" : "sai"}, đáp án ghi ${item.correct}`);
    }
  } else if (item.part === "part2_tf") {
    const rules = TF[md.templateId]?.(item);
    check(rules, "chưa có bộ kiểm chứng độc lập");
    check(item.answers.length === 4 && item.answers.includes(true) && item.answers.includes(false), "phải có cả ý Đúng và ý Sai");
    const keys = ["a", "b", "c", "d"] as const;
    check(new Set(keys.map((k) => item.statements[k])).size === 4, "mệnh đề trùng nhau");
    keys.forEach((key, i) => {
      const text = item.statements[key];
      verifyLatex(text, render);
      verifyLatex(item.statementSolutions[key], render);
      const hits = rules.flatMap(([re, judge]) => { const x = re.exec(plain(text)); return x ? [{ judge, groups: x.slice(1) }] : []; });
      check(hits.length === 1, `mệnh đề khớp ${hits.length} mẫu: ${text}`);
      const truth = hits[0].judge(...hits[0].groups);
      check(truth === item.answers[i], `ý ${key} thực tế ${truth ? "Đúng" : "Sai"}: ${text}`);
      check(item.statementSolutions[key].startsWith(truth ? "**Đúng.**" : "**Sai.**"), `lời giải ý ${key} không khớp đáp án`);
      check(item.solution.includes(item.statementSolutions[key]), `lời giải chung thiếu ý ${key}`);
    });
  } else {
    const solve = SHORT[md.templateId];
    check(solve, "chưa có bộ kiểm chứng độc lập");
    const value = solve(item);
    check(item.answerType === "SCALAR" && item.answer === String(value), `đáp án ${item.answer}, giải lại được ${value}`);
    verifyLatex(`$${item.answerLatex}$`, render);
    check(number(item.answerLatex).eq(value), "answerLatex khác answer");
    check(item.solution.endsWith(`**Đáp án:** $${item.answerLatex}$.`), "lời giải không kết thúc bằng đáp án");
    check(matchesShortAnswer(` ${value.n} / ${value.d} `, item.answer) && matchesShortAnswer(item.answerLatex, item.answer), "không nhận đáp án đúng");
    check(!matchesShortAnswer(String(value.add(I1)), item.answer), "nhận đáp án sai");
  }
  return equalities;
}

// =============================================================================
// Các nhóm kiểm tra
// =============================================================================

interface Report { label: string; ok: boolean; detail: string }

const flatten = (set: TemplateSet): QuestionTemplate[] => [...set.part1, ...set.part2, ...set.part3];
const allTemplates = async () => [...flatten(SAMPLE_TEMPLATES), ...flatten(CORE_TEMPLATES), ...flatten((await import("../src/lib/math/linear-algebra/euclid")).EUCLID_TEMPLATES)];

/** Các bản sao bị làm sai đáp án — bộ kiểm chứng PHẢI phát hiện được. */
function corrupted(item: GeneratedItem): GeneratedItem[] {
  if (item.part === "part1_mcq") return (["A", "B", "C", "D"] as const).filter((k) => k !== item.correct).map((correct) => ({ ...item, correct }));
  if (item.part === "part2_tf") return [0, 1, 2, 3].map((k) => ({ ...item, answers: item.answers.map((v, i) => (i === k ? !v : v)) as TrueFalseItem["answers"] }));
  return [{ ...item, answer: `${item.answer}1` }];
}

function verifyTemplate(template: QuestionTemplate, difficulty: Difficulty, runs: number): Report {
  const failures: string[] = [];
  const stems = new Set<string>();
  const seen = new Set<string>();
  let equalities = 0;
  for (let i = 0; i < runs; i++) {
    // Nửa đầu là seed nhỏ liên tiếp, nửa sau trải khắp 32 bit.
    const seed = i < runs / 2 ? i : Math.imul(i, 0x9e3779b1) >>> 0;
    try {
      const item = template.generate(seed, difficulty);
      equalities += verifyItem(item, template, seed, difficulty, i % 40 === 0);
      if (i % 50 === 0) {
        for (const bad of corrupted(item)) {
          let caught = false;
          try { verifyItem(bad, template, seed, difficulty, false); } catch { caught = true; }
          check(caught, "bộ kiểm chứng bỏ lọt đáp án sai");
        }
      }
      if (i % 50 === 0) check(JSON.stringify(template.generate(seed, difficulty)) === JSON.stringify(item), "không tái lập theo seed");
      stems.add(JSON.stringify({ ...item, metadata: null }));
      if (item.part === "part1_mcq") seen.add(item.correct);
      if (item.part === "part2_tf") item.answers.forEach((v, k) => seen.add(`${k}${v}`));
    } catch (error) {
      failures.push(`seed ${seed}: ${(error as Error).message}`);
    }
  }
  if (runs >= 200) {
    if (template.part === "part1_mcq" && seen.size !== 4) failures.push(`đáp án chỉ rơi vào ${[...seen].join("")}`);
    if (template.part === "part2_tf" && seen.size !== 8) failures.push("có ý a–d không bao giờ đổi Đúng/Sai");
  }
  return {
    label: `${template.templateId} · ${difficulty}`,
    ok: failures.length === 0,
    detail: failures.length ? `${failures.length}/${runs} lỗi\n      ${failures.slice(0, 4).join("\n      ")}` : `${runs} câu, ${stems.size} câu khác nhau, ${equalities} phép tính trong lời giải`,
  };
}

const euclidLoaded = () => Object.keys(require.cache).some((file) => /linear-algebra[\\/]euclid\.ts$/.test(file));

async function verifyExams(difficulty: Difficulty, includeEuclid: boolean, runs: number): Promise<Report> {
  const failures: string[] = [];
  check(!euclidLoaded(), "euclid.ts đã bị nạp trước khi sinh đề");
  for (let seed = 0; seed < runs; seed++) {
    try {
      const options = { difficulty, seed, ...(includeEuclid ? { includeEuclid } : seed % 2 ? { includeEuclid: false } : {}) };
      const exam = await generateLinearAlgebraExam(options);
      const items: GeneratedItem[] = [...exam.part1_mcq, ...exam.part2_tf, ...exam.part3_short];
      check(exam.part1_mcq.length === 8 && exam.part2_tf.length === 4 && exam.part3_short.length === 4, "sai cấu trúc 8–4–4");
      check(exam.totalPoints === 10, `tổng điểm ${exam.totalPoints}`);
      check(new Set(items.map((x) => x.metadata.templateId)).size === 16, "lặp templateId trong đề");
      const order = flatten(SAMPLE_TEMPLATES).map((t) => t.templateId);
      const kept = items.filter((x) => !x.metadata.isEuclid).map((x) => x.metadata.templateId);
      check(kept.join() === order.filter((id) => kept.includes(id)).join(), "sai dạng hoặc sai thứ tự so với đề mẫu");
      check(items.every((x) => x.metadata.difficulty === difficulty), "sai độ khó");
      const euclid = items.filter((x) => x.metadata.isEuclid || x.metadata.chapter === "euclid" || x.metadata.templateId.startsWith("eu_"));
      check(includeEuclid ? euclid.length === 4 : euclid.length === 0, `có ${euclid.length} câu Euclid`);
      if (!includeEuclid) check(!/Euclid|trực giao|tích vô hướng|Gram|toàn phương|\\langle|\\\|/.test(JSON.stringify(items.map((x) => ({ ...x, metadata: null })))), "nội dung Euclid lọt vào đề mặc định");
      check(["matrix_determinant", "linear_system", "vector_space", "linear_map_eigen"].every((c) => exam.part1_mcq.some((x) => x.metadata.chapter === c)), "Phần I thiếu chương");
      if (seed % 100 === 0) check(JSON.stringify(await generateLinearAlgebraExam(options)) === JSON.stringify(exam), "đề không tái lập theo seed");
    } catch (error) {
      failures.push(`seed ${seed}: ${(error as Error).message}`);
    }
  }
  if (euclidLoaded() !== includeEuclid) failures.push(`euclid.ts ${includeEuclid ? "không được nạp" : "bị nạp"} khi includeEuclid = ${includeEuclid}`);
  return {
    label: `Đề hoàn chỉnh · ${difficulty} · includeEuclid: ${includeEuclid}`,
    ok: failures.length === 0,
    detail: failures.length ? `${failures.length}/${runs} lỗi\n      ${failures.slice(0, 4).join("\n      ")}` : `${runs} đề đúng cấu trúc 8–4–4`,
  };
}

function verifyStatic(): Report[] {
  const reports: Report[] = [];
  const run = (label: string, f: () => string) => {
    try { reports.push({ label, ok: true, detail: f() }); } catch (e) { reports.push({ label, ok: false, detail: (e as Error).message }); }
  };
  run("Số lượng template lõi", () => {
    const { part1, part2, part3 } = CORE_TEMPLATES;
    check(part1.length >= 12 && part2.length >= 8 && part3.length >= 8, "chưa đủ 12/8/8");
    const sample = SAMPLE_TEMPLATES;
    check(sample.part1.length === 8 && sample.part2.length === 4 && sample.part3.length === 4, "đề mẫu phải đủ 8/4/4");
    check([...flatten(CORE_TEMPLATES), ...flatten(sample)].every((t) => !t.isEuclid), "template Euclid nằm trong nhóm lõi");
    return `đề mẫu 8 / 4 / 4, mở rộng ${part1.length} / ${part2.length} / ${part3.length}`;
  });
  run("euclid.ts không bị import tĩnh", () => {
    for (const file of readdirSync(LIB)) check(!/from\s+["'][^"']*euclid["']/.test(readFileSync(path.join(LIB, file), "utf8")), `${file} import tĩnh euclid`);
    return "chỉ có dynamic import";
  });
  run("normalizeShortAnswer", () => {
    const scalar: [string, string | null][] = [
      ["1/2", "1/2"], ["0.5", "1/2"], [" 0,50 ", "1/2"], ["  1 /  2 ", "1/2"], ["2/4", "1/2"], ["-3/-6", "1/2"], ["\\frac{1}{2}", "1/2"], ["$\\dfrac{2}{4}$", "1/2"],
      [".5", "1/2"], ["+7", "7"], ["−3", "-3"], ["3/-4", "-3/4"], ["-\\frac{3}{4}", "-3/4"], ["m = 3", "3"], ["\\lambda=-1", "-1"], ["-0", "0"], ["6/3", "2"], ["1.5/3", "1/2"],
      ["", null], ["abc", null], ["1/0", null], ["1 1/2", null], ["1 000", null], ["1/2/3", null], ["--1", null], ["99999999999999999999", null],
    ];
    for (const [input, expected] of scalar) check(normalizeShortAnswer(input, "SCALAR") === expected, `"${input}" → ${normalizeShortAnswer(input, "SCALAR")}, cần ${expected}`);
    check(normalizeShortAnswer("( 1; 0.5 ; -2)", "VECTOR") === "(1;1/2;-2)" && normalizeShortAnswer("(1, 2)", "VECTOR") === "(1;2)", "VECTOR sai");
    check(normalizeShortAnswer("{2; -1; 2}", "SET") === "{-1;2}" && normalizeShortAnswer("\\{-1; 2\\}", "SET") === "{-1;2}", "SET sai");
    check(matchesShortAnswer("0.5", "1/2") && !matchesShortAnswer("0.33", "1/3") && !matchesShortAnswer("", "0"), "matchesShortAnswer sai");
    return `${scalar.length} trường hợp SCALAR + VECTOR + SET`;
  });
  return reports;
}

// =============================================================================
// Chạy song song: mỗi tiến trình con lấy một phần công việc
// =============================================================================

type Job = { kind: "template"; index: number; difficulty: Difficulty } | { kind: "exam"; difficulty: Difficulty; includeEuclid: boolean };

async function runJob(job: Job, runs: number): Promise<Report> {
  if (job.kind === "exam") return verifyExams(job.difficulty, job.includeEuclid, runs);
  return verifyTemplate((await allTemplates())[job.index], job.difficulty, runs);
}

function runWorker(jobs: Job[], runs: number): Promise<Report[]> {
  return new Promise((resolve, reject) => {
    const child = fork(__filename, [String(runs)], { env: { ...process.env, LINALG_VERIFY_JOBS: JSON.stringify(jobs) } });
    let reports: Report[] | null = null;
    child.on("message", (message) => { reports = message as Report[]; });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 && reports ? resolve(reports) : reject(new Error(`tiến trình kiểm tra thoát với mã ${code}`))));
  });
}

async function main(): Promise<void> {
  const runs = Number(process.argv[2] ?? 1000);
  check(Number.isInteger(runs) && runs > 0, "số lần chạy không hợp lệ");
  if (process.env.LINALG_VERIFY_JOBS) {
    const reports: Report[] = [];
    for (const job of JSON.parse(process.env.LINALG_VERIFY_JOBS) as Job[]) reports.push(await runJob(job, runs));
    process.send!(reports);
    return;
  }
  const started = performance.now();
  const reports = verifyStatic();
  const templates = await allTemplates();
  const templateJobs: Job[] = templates.flatMap((_, index) => DIFFICULTIES.map((difficulty) => ({ kind: "template" as const, index, difficulty })));
  // Mỗi cấu hình đề chạy trong tiến trình riêng để xác nhận euclid.ts có bị nạp hay không.
  const examJobs: Job[] = DIFFICULTIES.flatMap((difficulty) => [false, true].map((includeEuclid) => ({ kind: "exam" as const, difficulty, includeEuclid })));
  const workers = Math.max(1, Math.min(8, availableParallelism() - 2));
  const queue: Job[][] = [...examJobs.map((job) => [job]), ...templateJobs.reduce<Job[][]>((acc, job, i) => { (acc[i % 24] ??= []).push(job); return acc; }, [])];
  await Promise.all(Array.from({ length: workers }, async () => {
    for (let jobs = queue.shift(); jobs; jobs = queue.shift()) reports.push(...(await runWorker(jobs, runs)));
  }));

  for (const r of reports.sort((a, b) => a.label.localeCompare(b.label))) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.label.padEnd(48)} ${r.detail}`);
  const failed = reports.filter((r) => !r.ok).length;
  console.log(`\n${failed === 0 ? "PASS 100%" : `FAIL ${failed}/${reports.length} nhóm`} — ${templates.length} template × ${DIFFICULTIES.length} độ khó × ${runs} lần, ${examJobs.length} × ${runs} đề, ${((performance.now() - started) / 1000).toFixed(1)}s`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
