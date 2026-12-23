import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkClozeAnswers, isClozeAnswerCorrect, normalizeClozeAnswer, sampleItems, splitCloze } from "./triet-cloze";
import { TRIET_CLOZE_BANK } from "./triet-data";

describe("triet-cloze: tách câu", () => {
  it("tách chữ và chỗ trống, index từ 0", () => {
    assert.deepEqual(splitCloze("[___1___] là [___2___]."), [
      { kind: "blank", index: 0 },
      { kind: "text", text: " là " },
      { kind: "blank", index: 1 },
      { kind: "text", text: "." },
    ]);
  });

  it("mọi câu trong ngân hàng có số chỗ trống = số đáp án", () => {
    for (const q of TRIET_CLOZE_BANK) {
      const blanks = splitCloze(q.prompt).filter((s) => s.kind === "blank");
      assert.equal(blanks.length, q.answers.length, q.id);
    }
  });
});

describe("triet-cloze: chuẩn hóa & so khớp", () => {
  it("chữ thường, trim, gộp khoảng trắng, NFC", () => {
    assert.equal(normalizeClozeAnswer("  Lý   Luận \t"), "lý luận");
    // "ý" dạng tổ hợp (y + dấu sắc) = "ý" dựng sẵn
    assert.equal(normalizeClozeAnswer("lý luận"), "lý luận");
  });

  it("bỏ qua khác biệt về gạch nối", () => {
    for (const v of ["kinh tế-vật chất", "kinh tế – vật chất", "kinh tế — vật chất", "kinh tế vật chất"]) {
      assert.ok(isClozeAnswerCorrect(v, "kinh tế - vật chất"), v);
    }
  });

  it("bỏ dấu câu ở hai đầu, chuẩn dấu phẩy", () => {
    assert.ok(isClozeAnswerCorrect("“quy luật”.", "quy luật"));
    assert.ok(isClozeAnswerCorrect("mối liên hệ ,quan hệ", "mối liên hệ, quan hệ"));
  });

  it("chấp nhận acceptable_variants, ô trống luôn sai", () => {
    assert.ok(isClozeAnswerCorrect("lí luận", "lý luận", ["lí luận"]));
    assert.equal(isClozeAnswerCorrect("lí luận", "lý luận"), false);
    assert.equal(isClozeAnswerCorrect("   ", "lý luận"), false);
    assert.equal(isClozeAnswerCorrect("lý", "lý luận"), false);
  });

  it("checkClozeAnswers theo từng ô", () => {
    const q = TRIET_CLOZE_BANK.find((c) => c.id === "clz-01")!;
    assert.deepEqual(checkClozeAnswers(q, ["Lí luận", "sai"]), [true, false]);
    assert.deepEqual(checkClozeAnswers(q, ["lý luận", "Tự nhiên, xã hội, con người"]), [true, true]);
    assert.deepEqual(checkClozeAnswers(q, []), [false, false]);
  });

  it("đáp án gốc của cả ngân hàng đều tự khớp", () => {
    for (const q of TRIET_CLOZE_BANK) {
      assert.ok(checkClozeAnswers(q, q.answers).every(Boolean), q.id);
      q.acceptable_variants.forEach((vs, i) => {
        for (const v of vs) assert.ok(isClozeAnswerCorrect(v, q.answers[i], vs), `${q.id}: ${v}`);
      });
    }
  });
});

describe("triet-cloze: lấy ngẫu nhiên", () => {
  it("không trùng, không vượt số lượng, không đổi mảng gốc", () => {
    const items = Array.from({ length: 45 }, (_, i) => i);
    const picked = sampleItems(items, 10);
    assert.equal(picked.length, 10);
    assert.equal(new Set(picked).size, 10);
    assert.deepEqual(items, Array.from({ length: 45 }, (_, i) => i));
    assert.equal(sampleItems([1, 2, 3], 10).length, 3);
  });
});
