/**
 * Render văn bản có LaTeX bằng KaTeX. Dùng được ở cả Server lẫn Client Component.
 *
 * Cú pháp: `$...$` inline, `$$...$$` display, `\$` là ký tự $ thường,
 * `**đậm**`, dòng trống tách đoạn (khi `block`), xuống dòng đơn → <br>.
 *
 * An toàn: phần chữ thường được React escape; phần công thức đi qua KaTeX với
 * `trust: false` (mặc định) nên không chèn được HTML/URL tùy ý.
 */
import katex from "katex";
import { Fragment, type ReactNode } from "react";
import { splitMath } from "@/lib/math/segments";

export { splitMath };

const cache = new Map<string, string>();

function renderTex(tex: string, displayMode: boolean): string {
  const key = `${displayMode ? "D" : "I"}${tex}`;
  let html = cache.get(key);
  if (html === undefined) {
    html = katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      output: "htmlAndMathml",
    });
    if (cache.size > 2000) cache.clear();
    cache.set(key, html);
  }
  return html;
}

function renderText(value: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  value.split(/(\*\*[^*]+\*\*)/g).forEach((chunk, i) => {
    if (!chunk) return;
    const bold = chunk.startsWith("**") && chunk.endsWith("**") && chunk.length > 4;
    const content = bold ? chunk.slice(2, -2) : chunk;
    const lines = content.split("\n");
    const node = lines.map((line, j) => (
      <Fragment key={j}>
        {j > 0 && <br />}
        {line}
      </Fragment>
    ));
    out.push(
      bold ? (
        <strong key={`${keyPrefix}-${i}`} className="font-semibold">
          {node}
        </strong>
      ) : (
        <Fragment key={`${keyPrefix}-${i}`}>{node}</Fragment>
      ),
    );
  });
  return out;
}

function Inline({ source }: { source: string }) {
  return (
    <>
      {splitMath(source).map((seg, i) =>
        seg.kind === "text" ? (
          <Fragment key={i}>{renderText(seg.value, String(i))}</Fragment>
        ) : (
          <span
            key={i}
            className={seg.display ? "block" : undefined}
            dangerouslySetInnerHTML={{ __html: renderTex(seg.value, seg.display) }}
          />
        ),
      )}
    </>
  );
}

interface MathTextProps {
  text: string;
  /** Tách đoạn theo dòng trống và bọc bằng <p>. */
  block?: boolean;
  className?: string;
  as?: "span" | "div";
}

export function MathText({ text, block = false, className = "", as }: MathTextProps) {
  if (block) {
    const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim() !== "");
    return (
      <div className={`math-text space-y-2 ${className}`}>
        {paragraphs.map((p, i) => (
          <p key={i}>
            <Inline source={p.trim()} />
          </p>
        ))}
      </div>
    );
  }
  const Tag = as ?? "span";
  return (
    <Tag className={`math-text ${className}`}>
      <Inline source={text} />
    </Tag>
  );
}

/** Render một biểu thức LaTeX thuần (không có dấu $). */
export function Tex({ tex, display = false, className = "" }: { tex: string; display?: boolean; className?: string }) {
  return (
    <span
      className={`math-text ${display ? "block" : ""} ${className}`}
      dangerouslySetInnerHTML={{ __html: renderTex(tex, display) }}
    />
  );
}
