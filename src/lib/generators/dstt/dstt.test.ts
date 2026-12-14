/**
 * Kiểm thử bộ sinh đề Đại số tuyến tính (17 dạng):
 *  - 100 vòng/dạng (1 700 câu), luân phiên các biến thể;
 *  - mỗi câu: hợp lệ theo schema, KaTeX render được (throwOnError + strict), có lời giải;
 *  - đối chiếu chéo bằng matrix.ts: A·A⁻¹ = I, A·X₀ = b, A·Vᵢ = 0, AP = PD, det, hạng, giá trị riêng;
 *  - đáp án khớp dữ kiện; bộ chấm chấp nhận bài làm lý tưởng, hoán vị đường chéo,
 *    tham số hóa tương đương và từ chối bài làm sai;
 *  - lắp đề 16 câu đúng ma trận 8 – 4 – 4, Phần III phủ đủ 5 kiểu ô nhập.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import katex from "katex";
import { DAI_SO_TUYEN_TINH_BLUEPRINT } from "../../exam/blueprint";
import { texForKey, texForResponse } from "../../exam/format";
import { gradeShortAnswer } from "../../grading/grade";
import * as M from "../../math/matrix";
import type { Matrix } from "../../math/matrix";
import { rationalRoots } from "../../math/polynomial";
import { Rational } from "../../math/rational";
import { splitMath } from "../../math/segments";
import {
  STATEMENT_KEYS,
  type ShortAnswerKey,
  type ShortAnswerQuestion,
  type ShortAnswerResponse,
  type UnifiedQuestion,
} from "../../types/question";
import { assembleExam } from "../engine";
import { createRng, uuidFromRng, type Rng } from "../random";
import { assertValidQuestion, questionTexts } from "../validate";
import { SUBJECT_SLUG, type Built, type DsttGenerator, type Fact } from "./helpers";
import { DSTT_GENERATORS, DSTT_PLAN_SHORT_ANSWER, DSTT_SUITE, dsttC13, dsttC14, dsttC15, dsttC16 } from "./index";

const ROUNDS = 100;

function build(g: DsttGenerator, round: number, variant?: string): Built {
  const rng = createRng(0x9e3779b1 ^ (round * 2654435761) ^ g.id.length * 7919);
  return g.build({ rng, slot: round, id: uuidFromRng(rng), subjectSlug: SUBJECT_SLUG }, variant);
}

/** Sinh 100 câu cho một dạng, luân phiên đều các biến thể. */
function buildRounds(g: DsttGenerator): Built[] {
  return Array.from({ length: ROUNDS }, (_, r) => build(g, r, g.variants[r % g.variants.length]));
}

const cache = new Map<string, Built[]>();
const rounds = (g: DsttGenerator) => {
  if (!cache.has(g.id)) cache.set(g.id, buildRounds(g));
  return cache.get(g.id)!;
};

// -----------------------------------------------------------------------------
// KaTeX
// -----------------------------------------------------------------------------

function renderAll(text: string, where: string): void {
  for (const seg of splitMath(text)) {
    if (seg.kind === "math") {
      try {
        katex.renderToString(seg.value, { throwOnError: true, strict: "error", displayMode: seg.display });
      } catch (error) {
        assert.fail(`${where}: KaTeX lỗi "${(error as Error).message}" trong: ${seg.value.slice(0, 200)}`);
      }
    } else {
      assert.ok(!/[\\$]/.test(seg.value), `${where}: phần chữ chứa \\ hoặc $: ${seg.value.slice(0, 120)}`);
    }
  }
}

/**
 * Chuỗi LaTeX của trang Xem lại (format.ts) — render với đúng cấu hình của MathText
 * (`strict: "ignore"`, vì format.ts chủ ý viết chữ Việt trong \text{và}/\text{hoặc}),
 * nhưng vẫn throwOnError để bắt lỗi cú pháp.
 */
function renderTex(tex: string, where: string): void {
  try {
    katex.renderToString(tex, { throwOnError: true, strict: "ignore", displayMode: true });
  } catch (error) {
    assert.fail(`${where}: KaTeX lỗi "${(error as Error).message}" trong: ${tex.slice(0, 200)}`);
  }
}

// -----------------------------------------------------------------------------
// Đối chiếu chéo dữ kiện bằng matrix.ts
// -----------------------------------------------------------------------------

const sortedKey = (values: readonly Rational[]) =>
  [...values]
    .sort((a, b) => a.compare(b))
    .map(String)
    .join(",");

function verifyFact(f: Fact, where: string): void {
  switch (f.kind) {
    case "inverse":
      assert.ok(M.isIdentity(M.multiply(f.A, f.inverse)), `${where}: A·A⁻¹ ≠ I`);
      assert.ok(M.isIdentity(M.multiply(f.inverse, f.A)), `${where}: A⁻¹·A ≠ I`);
      assert.ok(M.equals(M.inverse(f.A), f.inverse), `${where}: nghịch đảo khác matrix.inverse`);
      return;
    case "product":
      assert.ok(M.equals(M.multiply(f.left, f.right), f.result), `${where}: tích ma trận sai`);
      return;
    case "unique-solution": {
      assert.ok(M.vectorEquals(M.multiplyVector(f.A, f.x), f.b), `${where}: A·x ≠ b`);
      const sol = M.solveLinearSystem(f.A, f.b);
      assert.equal(sol.kind, "unique", `${where}: hệ không có nghiệm duy nhất`);
      if (sol.kind === "unique") assert.ok(M.vectorEquals(sol.solution, f.x), `${where}: nghiệm khác solveLinearSystem`);
      return;
    }
    case "affine": {
      const n = f.A[0].length;
      assert.ok(M.vectorEquals(M.multiplyVector(f.A, f.point), f.b), `${where}: A·X₀ ≠ b`);
      for (const v of f.directions) assert.ok(M.isZeroVector(M.multiplyVector(f.A, v)), `${where}: A·Vᵢ ≠ 0`);
      assert.equal(M.rank(f.directions), f.directions.length, `${where}: các Vᵢ phụ thuộc tuyến tính`);
      assert.equal(M.rank(f.A) + f.directions.length, n, `${where}: số Vᵢ ≠ n − r(A)`);
      const sol = M.solveLinearSystem(f.A, f.b);
      assert.equal(sol.kind, "infinite", `${where}: hệ không vô số nghiệm`);
      return;
    }
    case "similar":
      assert.ok(!M.det(f.P).isZero(), `${where}: P suy biến`);
      assert.ok(M.equals(M.multiply(f.A, f.P), M.multiply(f.P, f.D)), `${where}: AP ≠ PD`);
      return;
    case "det":
      assert.ok(M.det(f.A).equals(f.value), `${where}: det = ${M.det(f.A)} ≠ ${f.value}`);
      return;
    case "rank":
      assert.equal(M.rank(f.A), f.value, `${where}: hạng sai`);
      return;
    case "eigenvalues": {
      const roots = rationalRoots(M.characteristicPolynomial(f.A));
      assert.equal(sortedKey(roots), sortedKey(f.values), `${where}: giá trị riêng sai`);
      for (const v of f.values) assert.ok(M.det(M.affine(f.A, 1, v.neg())).isZero(), `${where}: det(A − λI) ≠ 0`);
      return;
    }
    case "charpoly": {
      const monic = M.characteristicPolynomial(f.A);
      assert.equal(monic.map(String).join(","), f.monic.map(String).join(","), `${where}: đa thức đặc trưng sai`);
      return;
    }
  }
}

// -----------------------------------------------------------------------------
// Đáp án short-answer khớp dữ kiện
// -----------------------------------------------------------------------------

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
const sameNumbers = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x, i) => close(x, b[i]));
const sameMatrix = (A: Matrix, B: readonly (readonly number[])[]) =>
  A.length === B.length && A.every((r, i) => sameNumbers(M.vectorToNumbers(r), B[i]));

function verifyKeyAgainstFacts(q: ShortAnswerQuestion, variant: string, facts: Fact[], where: string): void {
  const key = q.answerKey;
  const of = <K extends Fact["kind"]>(kind: K) => facts.filter((f): f is Extract<Fact, { kind: K }> => f.kind === kind);
  switch (key.subtype) {
    case "scalar": {
      const v = key.value;
      if (variant.endsWith("detScalar")) assert.ok(of("det").some((f) => close(f.value.toNumber(), v)), `${where}: det ≠ đáp án`);
      else if (variant.endsWith("rankCount")) assert.equal(of("rank").filter((f) => f.value === 2).length, v, `${where}: số giá trị x sai`);
      else if (variant.endsWith("consistencyLambda")) {
        // Ma trận bổ sung tại λ = đáp án có hạng 2 (hệ có nghiệm), tại λ + 1 có hạng 3.
        const aug = of("rank").find((f) => f.A[0].length === 5 && f.value === 2);
        assert.ok(aug && close(aug.A[2][4].toNumber(), v), `${where}: λ không làm hệ có nghiệm`);
      } else assert.ok(of("rank").some((f) => f.value === v), `${where}: hạng ≠ đáp án`);
      return;
    }
    case "matrix":
      if (key.unorderedDiagonal) {
        const sim = of("similar");
        assert.ok(sim.length > 0 && M.isDiagonal(sim[0].D), `${where}: thiếu dữ kiện đồng dạng`);
        assert.ok(sameMatrix(sim[0].D, key.value), `${where}: D khác đáp án`);
      } else {
        assert.ok(
          of("product").some((f) => sameMatrix(f.right, key.value) || sameMatrix(f.left, key.value)),
          `${where}: đáp án ma trận không khớp dữ kiện tích`,
        );
      }
      return;
    case "vector":
      assert.ok(
        of("unique-solution").some((f) => sameNumbers(M.vectorToNumbers(f.x), key.value)) ||
          of("product").some((f) => f.result[0].length === 1 && sameNumbers(f.result.map((r) => r[0].toNumber()), key.value)),
        `${where}: đáp án vectơ không khớp dữ kiện`,
      );
      return;
    case "condition": {
      const values = key.clauses.map((c) => c.value);
      if (variant.endsWith("eigenvalueSet")) {
        const distinct = [...new Set(of("eigenvalues")[0].values.map((x) => x.toNumber()))].sort((a, b) => a - b);
        assert.ok(sameNumbers([...values].sort((a, b) => a - b), distinct), `${where}: tập giá trị riêng sai`);
        assert.equal(key.combinator, "or");
      } else {
        const zeros = of("det").filter((f) => f.value.isZero());
        assert.equal(zeros.length, values.length, `${where}: số nghiệm của det khác số mệnh đề`);
      }
      const op = key.clauses[0].op;
      assert.ok(key.clauses.every((c) => c.op === op), `${where}: trộn toán tử`);
      assert.equal(key.combinator, op === "=" ? "or" : "and", `${where}: sai phép nối`);
      return;
    }
    case "parametric": {
      const aff = of("affine");
      assert.ok(
        aff.some(
          (f) =>
            sameNumbers(M.vectorToNumbers(f.point), key.point) &&
            f.directions.length === key.directions.length &&
            f.directions.every((d, i) => sameNumbers(M.vectorToNumbers(d), key.directions[i])),
        ),
        `${where}: đáp án tham số không khớp dữ kiện affine`,
      );
      return;
    }
  }
}

function verifySpec(q: ShortAnswerQuestion, where: string): void {
  const { spec, answerKey: key } = q;
  assert.equal(spec.subtype, key.subtype, where);
  if (spec.hint) assert.ok(!/[\\$]/.test(spec.hint), `${where}: hint chứa LaTeX (hiển thị dạng văn bản thuần)`);
  if (spec.subtype === "matrix" && key.subtype === "matrix") {
    assert.equal(key.value.length, spec.rows, where);
    assert.ok(key.value.every((r) => r.length === spec.cols), where);
    assert.equal(Boolean(spec.diagonal), Boolean(key.unorderedDiagonal), `${where}: spec.diagonal ≠ unorderedDiagonal`);
  }
  if (spec.subtype === "vector" && key.subtype === "vector") {
    assert.equal(key.value.length, spec.dimension, where);
    if (spec.labels) assert.equal(spec.labels.length, spec.dimension, where);
  }
  if (spec.subtype === "condition" && key.subtype === "condition") {
    assert.ok(key.clauses.length >= 1 && key.clauses.length <= spec.maxClauses, `${where}: số mệnh đề vượt maxClauses`);
  }
  if (spec.subtype === "parametric" && key.subtype === "parametric") {
    assert.equal(key.point.length, spec.variables.length, where);
    assert.equal(key.directions.length, spec.parameters.length, where);
    assert.ok(key.directions.every((d) => d.length === spec.variables.length), where);
    assert.equal(key.mode ?? "affine", "affine", `${where}: PARAMETRIC phải chấm theo tập nghiệm`);
  }
}

// -----------------------------------------------------------------------------
// Bộ chấm: bài làm lý tưởng / tương đương / sai
// -----------------------------------------------------------------------------

/** Số thực (từ Rational) → chuỗi phân số "p/q" như sinh viên nhập. */
function fracString(x: number): string {
  for (let den = 1; den <= 1000; den++) {
    const num = Math.round(x * den);
    if (Math.abs(x - num / den) <= 1e-9 * Math.max(1, Math.abs(x))) return den === 1 ? String(num) : `${num}/${den}`;
  }
  throw new Error(`Không viết được ${x} dạng phân số`);
}

const sa = <T extends ShortAnswerResponse["subtype"]>(
  subtype: T,
  rest: Omit<Extract<ShortAnswerResponse, { subtype: T }>, "type" | "subtype">,
) => ({ type: "short_answer", subtype, ...rest }) as Extract<ShortAnswerResponse, { subtype: T }>;

function expectGrade(key: ShortAnswerKey, response: ShortAnswerResponse, verdict: "correct" | "incorrect", where: string) {
  assert.equal(gradeShortAnswer(key, response), verdict, `${where}: ${JSON.stringify(response)}`);
}

function checkGrader(q: ShortAnswerQuestion, rng: Rng, where: string): void {
  const key = q.answerKey;
  switch (key.subtype) {
    case "scalar": {
      expectGrade(key, sa("scalar", { value: fracString(key.value) }), "correct", where);
      if (Number.isInteger(key.value * 1000)) {
        expectGrade(key, sa("scalar", { value: String(key.value).replace(".", ",") }), "correct", where);
      }
      expectGrade(key, sa("scalar", { value: fracString(key.value + 1) }), "incorrect", where);
      return;
    }
    case "matrix": {
      const cells = key.value.map((r) => r.map(fracString));
      expectGrade(key, sa("matrix", { cells }), "correct", where);
      if (key.unorderedDiagonal) {
        const diag = rng.shuffle(key.value.map((r, i) => r[i]));
        const permuted = diag.map((d, i) => diag.map((_, j) => (i === j ? fracString(d) : "0")));
        expectGrade(key, sa("matrix", { cells: permuted }), "correct", `${where} (hoán vị đường chéo)`);
        const blanks = permuted.map((r, i) => r.map((c, j) => (i === j ? c : "")));
        expectGrade(key, sa("matrix", { cells: blanks }), "correct", `${where} (ô ngoài đường chéo bỏ trống)`);
        const offDiag = permuted.map((r) => r.slice());
        offDiag[0][1] = "1";
        expectGrade(key, sa("matrix", { cells: offDiag }), "incorrect", `${where} (ngoài đường chéo khác 0)`);
        const wrongDiag = permuted.map((r) => r.slice());
        wrongDiag[0][0] = fracString(diag[0] + 1);
        expectGrade(key, sa("matrix", { cells: wrongDiag }), "incorrect", `${where} (sai giá trị riêng)`);
      } else {
        const wrong = cells.map((r) => r.slice());
        wrong[1][0] = fracString(key.value[1][0] + 1);
        expectGrade(key, sa("matrix", { cells: wrong }), "incorrect", where);
      }
      return;
    }
    case "vector": {
      const components = key.value.map(fracString);
      expectGrade(key, sa("vector", { components }), "correct", where);
      const wrong = components.slice();
      wrong[0] = fracString(key.value[0] - 1);
      expectGrade(key, sa("vector", { components: wrong }), "incorrect", where);
      return;
    }
    case "condition": {
      const clauses = key.clauses.map((c) => ({ op: c.op, value: fracString(c.value) }));
      expectGrade(key, sa("condition", { clauses, combinator: key.combinator }), "correct", where);
      expectGrade(key, sa("condition", { clauses: [...clauses].reverse(), combinator: key.combinator }), "correct", where);
      if (clauses.length > 1) {
        expectGrade(key, sa("condition", { clauses: clauses.slice(1), combinator: key.combinator }), "incorrect", where);
      }
      const shifted = clauses.map((c, i) => (i === 0 ? { ...c, value: fracString(key.clauses[0].value + 1) } : c));
      expectGrade(key, sa("condition", { clauses: shifted, combinator: key.combinator }), "incorrect", where);
      return;
    }
    case "parametric": {
      const rows = (point: number[], dirs: number[][]) =>
        point.map((p, i) => [fracString(p), ...dirs.map((d) => fracString(d[i]))]);
      const { point, directions } = key;
      const add = (u: number[], v: number[], k = 1) => u.map((x, i) => x + k * v[i]);
      expectGrade(key, sa("parametric", { rows: rows(point, directions) }), "correct", where);
      // Nghiệm riêng khác: X₀ + V₁.
      expectGrade(key, sa("parametric", { rows: rows(add(point, directions[0]), directions) }), "correct", `${where} (X₀ + V₁)`);
      // Vectơ chỉ phương nhân hệ số khác 0.
      const scaled = directions.map((d, i) => (i === 0 ? d.map((x) => -2 * x) : d));
      expectGrade(key, sa("parametric", { rows: rows(point, scaled) }), "correct", `${where} (−2·V₁)`);
      if (directions.length > 1) {
        const mixed = [add(directions[0], directions[1]), add(directions[0], directions[1], -1), ...directions.slice(2)];
        expectGrade(key, sa("parametric", { rows: rows(point, mixed) }), "correct", `${where} (V₁ ± V₂)`);
        expectGrade(key, sa("parametric", { rows: rows(point, directions.slice(1)) }), "incorrect", `${where} (thiếu tham số)`);
      }
      // Điểm không thuộc tập nghiệm: X₀ + eₖ với eₖ ∉ span(Vᵢ).
      const n = point.length;
      const dirMatrix = M.matrix(directions);
      const k = Array.from({ length: n }, (_, i) => i).find((i) => {
        const e = Array.from({ length: n }, (_, j) => (j === i ? 1 : 0));
        return M.rank(M.matrix([...directions, e])) > M.rank(dirMatrix);
      })!;
      const off = point.map((x, i) => (i === k ? x + 1 : x));
      expectGrade(key, sa("parametric", { rows: rows(off, directions) }), "incorrect", `${where} (X₀ sai)`);
      return;
    }
  }
}

// -----------------------------------------------------------------------------
// Kiểm thử
// -----------------------------------------------------------------------------

describe("Đại số tuyến tính — 17 dạng × 100 vòng", () => {
  it("có đúng 17 dạng, mã dạng và loại câu theo đặc tả", () => {
    assert.equal(DSTT_GENERATORS.length, 17);
    const codes = DSTT_GENERATORS.map((g) => g.code);
    assert.deepEqual(codes, ["I.1", "I.2", "I.3", "I.4", "I.5", "I.6", "I.7", "I.8", "II.1", "II.2", "II.3", "II.4", "III.1", "III.2", "III.3", "III.4", "III.5"]);
    for (const g of DSTT_GENERATORS) {
      const expected = g.code.startsWith("III.") ? "short_answer" : g.code.startsWith("II.") ? "true_false" : "mcq";
      assert.equal(g.type, expected, g.id);
      assert.equal(g.id, `dstt-${g.code}`);
      assert.ok(g.variants.length >= 1, g.id);
    }
  });

  for (const g of DSTT_GENERATORS) {
    describe(`${g.id} — ${g.title}`, () => {
      it("100 câu hợp lệ, KaTeX render được, có lời giải chi tiết", () => {
        const seenVariants = new Set<string>();
        rounds(g).forEach((built, r) => {
          const q: UnifiedQuestion = built.question;
          const where = `${g.id}:${built.variant} #${r}`;
          seenVariants.add(built.variant);
          assert.equal(q.type, g.type, where);
          assert.equal(q.subjectSlug, SUBJECT_SLUG);
          assertValidQuestion(q);
          assert.ok(q.tags?.includes(g.id) && q.tags.includes(`${g.id}:${built.variant}`), `${where}: thiếu tag`);
          for (const text of questionTexts(q)) renderAll(text, where);
          assert.ok((q.solution ?? "").length > 60 && q.solution!.includes("$"), `${where}: lời giải quá ngắn / không có công thức`);
          if (q.type === "short_answer") {
            renderTex(texForKey(q.spec, q.answerKey), `${where} (đáp án ở trang Xem lại)`);
          }
        });
        assert.deepEqual([...seenVariants].sort(), [...g.variants].sort(), `${g.id}: chưa phủ hết biến thể`);
      });

      it("dữ kiện kiểm chứng đúng theo matrix.ts (A·A⁻¹ = I, A·X₀ = b, A·Vᵢ = 0, AP = PD, ...)", () => {
        let checked = 0;
        rounds(g).forEach((built, r) => {
          assert.ok(built.facts.length > 0, `${g.id}:${built.variant} #${r}: không có dữ kiện kiểm chứng`);
          for (const f of built.facts) {
            verifyFact(f, `${g.id}:${built.variant} #${r} [${f.kind}]`);
            checked++;
          }
        });
        assert.ok(checked >= ROUNDS);
      });

      if (g.type === "mcq") {
        it("đáp án là một trong 4 phương án, vị trí đáp án được xáo", () => {
          const positions = new Set<string>();
          for (const { question: q } of rounds(g)) {
            if (q.type !== "mcq") continue;
            assert.ok(q.options[q.answerKey.correct].trim().length > 0);
            positions.add(q.answerKey.correct);
          }
          assert.equal(positions.size, 4, `${g.id}: đáp án không phân bố đủ A–D`);
        });
      }

      if (g.type === "true_false") {
        it("mỗi câu có cả ý Đúng lẫn ý Sai; mỗi ý a–d đều xuất hiện cả hai phiên bản", () => {
          const seen = Object.fromEntries(STATEMENT_KEYS.map((k) => [k, new Set<boolean>()]));
          rounds(g).forEach(({ question: q, variant }, r) => {
            if (q.type !== "true_false") return;
            const values = STATEMENT_KEYS.map((k) => q.answerKey.correct[k]);
            assert.ok(values.includes(true) && values.includes(false), `${g.id}:${variant} #${r}: không trộn Đúng/Sai`);
            STATEMENT_KEYS.forEach((k) => seen[k].add(q.answerKey.correct[k]));
            // Lời giải giải thích từng ý theo đúng đáp án.
            for (const k of STATEMENT_KEYS) {
              assert.ok(q.solution!.includes(`**${k}) ${q.answerKey.correct[k] ? "Đúng" : "Sai"}.**`), `${g.id} #${r}: lời giải ý ${k}`);
            }
          });
          for (const k of STATEMENT_KEYS) assert.equal(seen[k].size, 2, `${g.id}: ý ${k} chỉ có một phiên bản`);
        });
      }

      if (g.type === "short_answer") {
        it("đặc tả ô nhập khớp đáp án, đáp án khớp dữ kiện kiểm chứng", () => {
          rounds(g).forEach(({ question: q, variant, facts }, r) => {
            if (q.type !== "short_answer") return;
            const where = `${g.id}:${variant} #${r}`;
            verifySpec(q, where);
            verifyKeyAgainstFacts(q, variant, facts, where);
          });
        });

        it("bộ chấm nhận bài làm đúng/tương đương (phân số a/b, hoán vị đường chéo, tham số hóa khác) và từ chối bài sai", () => {
          const rng = createRng(20261213);
          rounds(g).forEach(({ question: q, variant }, r) => {
            if (q.type !== "short_answer") return;
            const where = `${g.id}:${variant} #${r}`;
            checkGrader(q, rng, where);
            // Bài làm lý tưởng cũng hiển thị được ở trang Xem lại.
            const key = q.answerKey;
            const ideal: ShortAnswerResponse =
              key.subtype === "scalar"
                ? sa("scalar", { value: fracString(key.value) })
                : key.subtype === "matrix"
                  ? sa("matrix", { cells: key.value.map((row) => row.map(fracString)) })
                  : key.subtype === "vector"
                    ? sa("vector", { components: key.value.map(fracString) })
                    : key.subtype === "condition"
                      ? sa("condition", { clauses: key.clauses.map((c) => ({ op: c.op, value: fracString(c.value) })), combinator: key.combinator })
                      : sa("parametric", { rows: key.point.map((p, i) => [fracString(p), ...key.directions.map((d) => fracString(d[i]))]) });
            renderTex(texForResponse(q.spec, ideal), `${where} (bài làm ở trang Xem lại)`);
          });
        });
      }
    });
  }
});

describe("Đại số tuyến tính — ma trận đề 16 câu", () => {
  const exam = (seed: number) => {
    const idRng = createRng(seed ^ 0x2545f491);
    return assembleExam({
      subjectSlug: SUBJECT_SLUG,
      blueprint: DAI_SO_TUYEN_TINH_BLUEPRINT,
      engine: "generator",
      suite: DSTT_SUITE,
      bankPool: [],
      rng: createRng(seed),
      newId: () => uuidFromRng(idRng),
      bankRandom: null,
    });
  };

  it("mỗi đề đúng cấu trúc 8 – 4 – 4 theo thứ tự dạng; Phần III phủ đủ 5 kiểu ô nhập qua các đề", () => {
    const subtypes = new Set<string>();
    const slotVariants = new Map<string, Set<string>>();
    const expectedIds = [
      ...["I.1", "I.2", "I.3", "I.4", "I.5", "I.6", "I.7", "I.8", "II.1", "II.2", "II.3", "II.4"].map((c) => `dstt-${c}`),
      "dstt-c13",
      "dstt-c14",
      "dstt-c15",
      "dstt-c16",
    ];
    for (let seed = 1; seed <= 120; seed++) {
      const { sections, generated } = exam(seed);
      assert.deepEqual(
        sections.map((s) => [s.key, s.type, s.questionIds.length]),
        [
          ["I", "mcq", 8],
          ["II", "true_false", 4],
          ["III", "short_answer", 4],
        ],
      );
      // Mỗi Phần đủ đúng các dạng của ma trận (thứ tự trong Phần: Dễ → Khó, trộn dạng).
      const ids = generated.map((g) => g.generatorId);
      for (const [from, to] of [[0, 8], [8, 12], [12, 16]]) {
        assert.deepEqual(ids.slice(from, to).sort(), expectedIds.slice(from, to).sort(), `seed ${seed}`);
        const levels = generated.slice(from, to).map((g) => g.question.difficulty ?? 2);
        assert.deepEqual(levels, [...levels].sort((a, b) => a - b), `seed ${seed}: độ khó giảm trong Phần`);
      }
      assert.deepEqual(
        sections.flatMap((s) => s.questionIds),
        generated.map((g) => g.question.id),
      );
      assert.equal(new Set(generated.map((g) => g.question.id)).size, 16);
      for (const { generatorId, question } of generated.slice(12)) {
        assert.equal(question.type, "short_answer");
        if (question.type !== "short_answer") continue;
        subtypes.add(question.spec.subtype);
        const tag = question.tags?.find((t) => /^dstt-III\.\d:/.test(t));
        assert.ok(tag, `seed ${seed}: câu ${generatorId} thiếu tag dạng`);
        if (!slotVariants.has(generatorId)) slotVariants.set(generatorId, new Set());
        slotVariants.get(generatorId)!.add(tag!.replace(/^dstt-/, ""));
      }
    }
    assert.deepEqual([...subtypes].sort(), ["condition", "matrix", "parametric", "scalar", "vector"]);
    // Mỗi câu Phần III bốc được mọi (dạng, biến thể) được phép.
    for (const slot of [dsttC13, dsttC14, dsttC15, dsttC16]) {
      assert.deepEqual([...(slotVariants.get(slot.id) ?? [])].sort(), [...slot.variants].sort(), slot.id);
    }
  });

  it("các câu Phần III đúng loại ô nhập theo từng vị trí", () => {
    const allowed: Record<string, string[]> = {
      "dstt-c13": ["scalar"],
      "dstt-c14": ["parametric", "condition"],
      "dstt-c15": ["matrix", "vector"],
      "dstt-c16": ["matrix", "scalar"],
    };
    for (const item of DSTT_PLAN_SHORT_ANSWER) {
      const slot = item.generator as DsttGenerator;
      slot.variants.forEach((variant, r) => {
        const { question } = build(slot, r, variant);
        assert.equal(question.type, "short_answer");
        if (question.type !== "short_answer") return;
        assert.ok(allowed[slot.id].includes(question.spec.subtype), `${slot.id} ${variant}: ${question.spec.subtype}`);
        assert.ok(question.tags?.includes(slot.id), `${slot.id}: thiếu tag vị trí`);
        if (slot.id === "dstt-c16" && question.spec.subtype === "matrix") {
          assert.equal(question.answerKey.subtype === "matrix" && question.answerKey.unorderedDiagonal, true);
        }
      });
    }
  });

  it("cùng seed cho cùng đề (tất định)", () => {
    const a = exam(42).generated.map((g) => g.question);
    const b = exam(42).generated.map((g) => g.question);
    assert.deepEqual(a, b);
  });
});
