import assert from "node:assert/strict";
import { describe, it } from "node:test";
import katex from "katex";
import {
  expBody,
  expOf,
  formatTerm,
  formatTerms,
  linearFactor,
  monomial,
  normalizeSigns,
  parenIfNeeded,
  poly,
  powerOf,
  texNum,
} from "./latexFormat";
import { gcd, lcm, rat, Rational } from "./rational";
import { splitMath } from "./segments";

describe("Rational", () => {
  it("luôn rút gọn bằng gcd và đưa dấu lên tử", () => {
    const r = rat(6, -8);
    assert.equal(r.num, -3);
    assert.equal(r.den, 4);
    assert.equal(rat(0, -5).den, 1);
    assert.equal(rat(4, 2).toLatex(), "2");
  });

  it("cộng, trừ, nhân, chia, lũy thừa chính xác", () => {
    assert.ok(rat(1, 2).add(rat(1, 3)).equals(rat(5, 6)));
    assert.ok(rat(1, 2).sub(1).equals(rat(-1, 2)));
    assert.ok(rat(2, 3).mul(rat(9, 4)).equals(rat(3, 2)));
    assert.ok(rat(2, 3).div(rat(4, 9)).equals(rat(3, 2)));
    assert.ok(rat(-2, 3).pow(-2).equals(rat(9, 4)));
    assert.ok(rat(-2, 3).pow(0).equals(1));
    assert.ok(rat(-7, 5).abs().equals(rat(7, 5)));
    assert.ok(rat(-7, 5).inv().equals(rat(-5, 7)));
    assert.equal(rat(1, 3).compare(rat(1, 2)), -1);
    assert.equal(rat(-3, 4).toString(), "-3/4");
    assert.equal(rat(-3, 4).toNumber(), -0.75);
  });

  it("xuất LaTeX \\frac / \\dfrac", () => {
    assert.equal(rat(-3, 4).toLatex(), "-\\frac{3}{4}");
    assert.equal(rat(-3, 4).toLatex({ dfrac: true }), "-\\dfrac{3}{4}");
    assert.equal(Rational.ZERO.toLatex(), "0");
  });

  it("từ chối mẫu 0, chia cho 0 và số không nguyên", () => {
    assert.throws(() => rat(1, 0));
    assert.throws(() => rat(0).inv());
    assert.throws(() => rat(1).div(0));
    assert.throws(() => rat(1.5));
  });

  it("gcd / lcm", () => {
    assert.equal(gcd(12, -18), 6);
    assert.equal(gcd(0, 5), 5);
    assert.equal(lcm(4, 6), 12);
  });
});

describe("latexFormat", () => {
  it("bỏ hệ số 1, ẩn số hạng 0, chuẩn hóa dấu", () => {
    assert.equal(
      formatTerms([
        { coef: 1, body: "x^2" },
        { coef: -1, body: "x" },
        { coef: 0, body: "y" },
        { coef: rat(-1, 2) },
        { coef: 3, body: "z" },
      ]),
      "x^2 - x - \\frac{1}{2} + 3z",
    );
    assert.equal(formatTerms([{ coef: -1, body: "x" }, { coef: 1 }]), "-x + 1");
    assert.equal(formatTerms([{ coef: 0, body: "x" }]), "0");
    assert.equal(formatTerm(1), "1");
    assert.equal(formatTerm(-1), "-1");
  });

  it("hai cách viết hệ số phân số", () => {
    assert.equal(formatTerm(rat(-3, 2), "x"), "-\\frac{3}{2}x");
    assert.equal(formatTerm(rat(-3, 2), "x", { fraction: "merge" }), "-\\frac{3x}{2}");
  });

  it("đa thức, nhân tử tuyến tính, đơn thức", () => {
    assert.equal(poly([1, 0, -3, 2]), "x^3 - 3x + 2");
    assert.equal(linearFactor(3), "x - 3");
    assert.equal(linearFactor(-2), "x + 2");
    assert.equal(linearFactor(0), "x");
    assert.deepEqual(
      [monomial("x", 0), monomial("x", 1), monomial("x", 3), monomial("x", 12)],
      ["", "x", "x^3", "x^{12}"],
    );
  });

  it('normalizeSigns gộp "+ -", "- -", "+ +"', () => {
    assert.equal(normalizeSigns("x + -3"), "x - 3");
    assert.equal(normalizeSigns("x - -3"), "x + 3");
    assert.equal(normalizeSigns("x + +2"), "x + 2");
  });

  it("lũy thừa, mũ e, ngoặc", () => {
    assert.equal(powerOf(1), "");
    assert.equal(powerOf(-3), "(-3)^n");
    assert.equal(powerOf(2, "n+1"), "2^{n+1}");
    assert.equal(expBody(0), "");
    assert.equal(expBody(-2), "e^{-2x}");
    assert.deepEqual([expOf(0), expOf(1), expOf(-1)], ["1", "e", "e^{-1}"]);
    assert.equal(parenIfNeeded("x + 1"), "\\left(x + 1\\right)");
    assert.equal(parenIfNeeded("x^2"), "x^2");
    assert.equal(texNum(rat(-1, 3), { dfrac: true }), "-\\dfrac{1}{3}");
  });

  it("mọi chuỗi xuất ra đều là LaTeX hợp lệ với KaTeX", () => {
    const samples = [
      formatTerms([{ coef: rat(7, 3), body: "x^2" }, { coef: rat(-5, 6), body: "xy" }, { coef: -4 }]),
      poly([rat(1, 2), -1, 0, rat(-9, 4)], "t", { dfrac: true }),
      powerOf(rat(-2, 5), "n-1"),
      expBody(rat(-3, 7), "t"),
    ];
    for (const tex of samples) {
      assert.doesNotThrow(() => katex.renderToString(tex, { throwOnError: true }), tex);
    }
  });
});

describe("splitMath", () => {
  it("tách đoạn chữ và đoạn công thức", () => {
    assert.deepEqual(splitMath("Tính $x^2$ và $$y$$."), [
      { kind: "text", value: "Tính " },
      { kind: "math", value: "x^2", display: false },
      { kind: "text", value: " và " },
      { kind: "math", value: "y", display: true },
      { kind: "text", value: "." },
    ]);
  });
});
