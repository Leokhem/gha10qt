"use client";

import { useEffect, useId, useRef, useState } from "react";

type MermaidApi = (typeof import("mermaid"))["default"];

let mermaidPromise: Promise<MermaidApi> | null = null;
/** Mermaid chỉ chạy trên trình duyệt: nạp động lần đầu cần, cấu hình một lần. */
function loadMermaid(): Promise<MermaidApi> {
  mermaidPromise ??= import("mermaid").then(({ default: mermaid }) => {
    const fontFamily = getComputedStyle(document.body).fontFamily;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      fontFamily,
      themeVariables: {
        fontFamily,
        fontSize: "14px",
        background: "#ffffff",
        primaryColor: "#ece6f8",
        primaryTextColor: "#1d1b26",
        primaryBorderColor: "#4b2a91",
        lineColor: "#8b84a3",
        secondaryColor: "#f6f4ee",
        tertiaryColor: "#ffffff",
      },
      flowchart: { useMaxWidth: false, padding: 12, nodeSpacing: 28, rankSpacing: 48 },
    });
    return mermaid;
  });
  return mermaidPromise;
}

let renderCount = 0;

/** mermaid.render dùng chung trạng thái toàn cục: chạy lần lượt từng sơ đồ. */
let renderQueue: Promise<unknown> = Promise.resolve();
function renderSerially(id: string, code: string): Promise<string> {
  const job = renderQueue.then(async () => {
    const mermaid = await loadMermaid();
    const { svg } = await mermaid.render(id, code);
    return svg;
  });
  renderQueue = job.catch(() => undefined);
  return job;
}

export interface DiagramSize {
  width: number;
  height: number;
}

/**
 * Vẽ mã Mermaid thành SVG ở client (không chạy khi SSR nên không lệch hydrate).
 * `zoom` đổi kích thước SVG thật (không dùng transform) để khung cuộn
 * `overflow-auto` bao bên ngoài cuộn đúng.
 */
export function MermaidDiagram({
  code,
  label,
  zoom,
  onRendered,
  onError,
}: {
  code: string;
  label: string;
  zoom: number;
  onRendered?: (size: DiagramSize) => void;
  onError?: (error: Error) => void;
}) {
  const reactId = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<DiagramSize | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Giữ callback mới nhất mà không vẽ lại sơ đồ khi component cha re-render.
  const callbacks = useRef({ onRendered, onError });
  useEffect(() => {
    callbacks.current = { onRendered, onError };
  });

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;
    setSize(null);
    setError(null);
    host.replaceChildren();

    const id = `mmd-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}-${++renderCount}`;
    renderSerially(id, code).then(
      (svgMarkup) => {
        if (cancelled) return;
        host.innerHTML = svgMarkup;
        const svg = host.querySelector("svg");
        if (!svg) return;
        const box = svg.viewBox.baseVal;
        const natural = {
          width: box?.width || svg.getBoundingClientRect().width,
          height: box?.height || svg.getBoundingClientRect().height,
        };
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", label);
        svg.style.maxWidth = "none";
        svg.style.display = "block";
        setSize(natural);
        callbacks.current.onRendered?.(natural);
      },
      (err: unknown) => {
        if (cancelled) return;
        // mermaid có thể để lại phần tử tạm khi lỗi.
        document.getElementById(id)?.remove();
        document.getElementById(`d${id}`)?.remove();
        const e = err instanceof Error ? err : new Error(String(err));
        setError(e.message);
        callbacks.current.onError?.(e);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [code, label, reactId]);

  // Áp mức phóng lên SVG mỗi khi zoom hoặc sơ đồ đổi.
  useEffect(() => {
    const svg = hostRef.current?.querySelector("svg");
    if (!svg || !size) return;
    svg.style.width = `${Math.round(size.width * zoom)}px`;
    svg.style.height = `${Math.round(size.height * zoom)}px`;
  }, [zoom, size]);

  return (
    <>
      {!size && !error && (
        <div className="flex h-64 w-full animate-pulse items-center justify-center rounded-xl bg-paper-deep/60 text-sm text-ink-soft">
          Đang vẽ sơ đồ…
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          Không vẽ được sơ đồ. Hãy chuyển sang <span className="font-semibold">Dạng chữ</span> để xem nội dung.
        </div>
      )}
      <div ref={hostRef} className={size ? "mx-auto w-max" : "hidden"} />
    </>
  );
}
