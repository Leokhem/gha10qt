/**
 * Tách văn bản thành đoạn chữ và đoạn công thức — dùng chung cho component
 * hiển thị (MathText) và cho bộ kiểm thử render KaTeX.
 *
 * Cú pháp: `$...$` inline, `$$...$$` display, `\$` là ký tự $ thường.
 */
export type Segment = { kind: "text"; value: string } | { kind: "math"; value: string; display: boolean };

export function splitMath(source: string): Segment[] {
  const segments: Segment[] = [];
  let text = "";
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === "\\" && source[i + 1] === "$") {
      text += "$";
      i += 2;
      continue;
    }
    if (ch === "$") {
      const display = source[i + 1] === "$";
      const open = display ? 2 : 1;
      const close = source.indexOf(display ? "$$" : "$", i + open);
      if (close > i + open - 1) {
        if (text) segments.push({ kind: "text", value: text });
        text = "";
        segments.push({ kind: "math", value: source.slice(i + open, close), display });
        i = close + open;
        continue;
      }
    }
    text += ch;
    i++;
  }
  if (text) segments.push({ kind: "text", value: text });
  return segments;
}
