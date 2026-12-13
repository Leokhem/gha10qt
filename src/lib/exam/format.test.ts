import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { texForKey, texForResponse, texNumber } from "./format";

describe("texNumber", () => {
  it("số nguyên và thập phân gọn dùng dấu phẩy", () => {
    assert.equal(texNumber(3), "3");
    assert.equal(texNumber(-0), "0");
    assert.equal(texNumber(0.5), "0{,}5");
    assert.equal(texNumber(-1.25), "-1{,}25");
    assert.equal(texNumber(0.125), "0{,}125");
  });
  it("phân số không viết gọn được dạng thập phân hiển thị bằng \\frac", () => {
    assert.equal(texNumber(1 / 3), "\\frac{1}{3}");
    assert.equal(texNumber(-2 / 3), "-\\frac{2}{3}");
    assert.equal(texNumber(40 / 3), "\\frac{40}{3}");
    assert.equal(texNumber(1 / 16), "\\frac{1}{16}");
    assert.equal(texNumber(-11 / 10), "-1{,}1");
  });
  it("bài làm ma trận đường chéo: ô ngoài đường chéo bỏ trống hiển thị 0", () => {
    const cells = [
      ["3", ""],
      ["", "1/2"],
    ];
    const response = { type: "short_answer", subtype: "matrix", cells } as const;
    assert.equal(
      texForResponse({ subtype: "matrix", rows: 2, cols: 2, diagonal: true }, response),
      "\\begin{pmatrix} 3 & 0 \\\\ 0 & 0{,}5 \\end{pmatrix}",
    );
    // Ma trận thường: ô trống vẫn là ô trống.
    assert.equal(
      texForResponse({ subtype: "matrix", rows: 2, cols: 2 }, response),
      "\\begin{pmatrix} 3 & \\square \\\\ \\square & 0{,}5 \\end{pmatrix}",
    );
  });
  it("đáp án ma trận có phân số", () => {
    const tex = texForKey({ subtype: "matrix", rows: 1, cols: 2 }, { subtype: "matrix", value: [[2 / 3, -0.5]] });
    assert.equal(tex, "\\begin{pmatrix} \\frac{2}{3} & -0{,}5 \\end{pmatrix}");
  });
});
