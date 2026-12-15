"use client";

import { useRef, useState } from "react";
import { Badge, Icon, buttonClass } from "@/components/ui";
import { MASTERY_LIST, setTrietProgressMember } from "@/lib/triet-progress";
import type { TrietChapter } from "@/types/triet";
import { CHAPTER_LABEL, Segmented } from "./controls";
import { MermaidDiagram, type DiagramSize } from "./mermaid-diagram";
import { useTrietProgressState } from "./use-triet-progress";

export interface DiagramItem {
  id: string;
  order: number;
  chapter: TrietChapter;
  title: string;
  /** Dạng chữ phân nhánh (cây ASCII). */
  back: string;
  mermaid_code: string;
  exam_tip: string;
}

type View = "diagram" | "text";

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 1.25;
/**
 * Mở sơ đồ ở mức vừa khung; nếu vừa khung nhỏ hơn `READABLE_ZOOM` (màn hẹp) thì
 * mở ở `MOBILE_ZOOM` cho chữ còn đọc được và cuộn ngang.
 */
const READABLE_ZOOM = 0.45;
const MOBILE_ZOOM = 0.6;

const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

export function DiagramsTab({ diagrams, note }: { diagrams: readonly DiagramItem[]; note: string | null }) {
  const [selectedId, setSelectedId] = useState(diagrams[0]?.id ?? "");
  const [view, setView] = useState<View>("diagram");
  /** `null` = chưa vẽ xong, chưa biết mức vừa khung. */
  const [zoom, setZoom] = useState<number | null>(null);
  const [fitZoom, setFitZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);

  const progress = useTrietProgressState();
  const mastered = new Set(progress?.diagrams_mastered ?? []);

  const index = Math.max(
    0,
    diagrams.findIndex((d) => d.id === selectedId),
  );
  const current = diagrams[index];
  if (!current) return null;
  const isMastered = mastered.has(current.id);

  const select = (id: string) => {
    if (id === selectedId) return;
    setSelectedId(id);
    setZoom(null);
    setFailed(false);
  };

  const onRendered = ({ width }: DiagramSize) => {
    // Bề rộng khung trừ padding (2 × 16px); khung đang ẩn (xem dạng chữ) → coi như vừa.
    const frameWidth = frameRef.current?.clientWidth ?? 0;
    const available = frameWidth > 0 ? frameWidth - 32 : width;
    const fit = clampZoom(Math.min(1, available / width));
    setFitZoom(fit);
    setZoom(fit < READABLE_ZOOM ? MOBILE_ZOOM : fit);
    // Cây LR: nút gốc nằm giữa theo chiều dọc → cuộn khung tới đó sau khi áp zoom.
    requestAnimationFrame(() => {
      const frame = frameRef.current;
      if (!frame) return;
      frame.scrollTo({ left: 0, top: (frame.scrollHeight - frame.clientHeight) / 2 });
    });
  };

  const effectiveZoom = zoom ?? 1;

  return (
    <div className="space-y-5">
      {note && (
        <div className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <Icon name="alert" className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <p>
            <span className="font-bold">Nhắc khi làm bài: </span>
            {note}
          </p>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label="Danh sách sơ đồ" className="min-w-0">
          <ol className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {diagrams.map((d) => {
              const active = d.id === current.id;
              const done = mastered.has(d.id);
              return (
                <li key={d.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    onClick={() => select(d.id)}
                    aria-current={active ? "true" : undefined}
                    className={`flex w-56 items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors lg:w-full ${
                      active
                        ? "border-brand bg-brand-soft/70"
                        : "border-line bg-white hover:border-brand/40 hover:bg-brand-soft/30"
                    }`}
                  >
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                        done ? "bg-emerald-100 text-emerald-700" : active ? "bg-brand text-white" : "bg-paper-deep text-ink-soft"
                      }`}
                    >
                      {done ? <Icon name="check" className="size-3.5" /> : d.order}
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm leading-snug font-semibold text-ink">{d.title}</span>
                      <span className="mt-0.5 block text-xs text-ink-soft">{CHAPTER_LABEL[d.chapter]}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <section aria-labelledby="diagram-title" className="min-w-0 rounded-2xl border border-line bg-white">
          <header className="flex flex-col gap-3 border-b border-line px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="brand">Sơ đồ {current.order}</Badge>
                  <Badge tone="neutral">{CHAPTER_LABEL[current.chapter]}</Badge>
                  {isMastered && (
                    <Badge tone="success">
                      <Icon name="check" className="size-3" /> Đã nắm
                    </Badge>
                  )}
                </div>
                <h3 id="diagram-title" className="mt-2 font-serif text-lg leading-snug font-semibold text-ink sm:text-xl">
                  {current.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrietProgressMember(MASTERY_LIST.part1_diagram, current.id, !isMastered)}
                aria-pressed={isMastered}
                className={
                  isMastered
                    ? buttonClass("secondary", "sm", "border-emerald-600/40! bg-emerald-50! text-emerald-800! hover:bg-emerald-100!")
                    : buttonClass("primary", "sm")
                }
              >
                <Icon name="check" className="size-3.5" />
                {isMastered ? "Đã nắm sơ đồ" : "Đánh dấu đã nắm sơ đồ"}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Segmented<View>
                label="Cách xem"
                size="sm"
                value={view}
                onChange={setView}
                options={[
                  { value: "diagram", label: <><Icon name="diagram" className="size-3.5" /> Sơ đồ</> },
                  { value: "text", label: <><Icon name="list" className="size-3.5" /> Dạng chữ</> },
                ]}
              />
              {view === "diagram" && !failed && (
                <div role="group" aria-label="Phóng to, thu nhỏ" className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setZoom(clampZoom(effectiveZoom / ZOOM_STEP))}
                    disabled={zoom === null || effectiveZoom <= MIN_ZOOM}
                    className={buttonClass("secondary", "sm", "w-8 px-0!")}
                    aria-label="Thu nhỏ"
                    title="Thu nhỏ"
                  >
                    <Icon name="zoomOut" className="size-4 shrink-0" />
                  </button>
                  <span className="w-12 text-center text-xs font-semibold text-ink-soft tabular-nums" aria-live="polite">
                    {zoom === null ? "…" : `${Math.round(effectiveZoom * 100)}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom(clampZoom(effectiveZoom * ZOOM_STEP))}
                    disabled={zoom === null || effectiveZoom >= MAX_ZOOM}
                    className={buttonClass("secondary", "sm", "w-8 px-0!")}
                    aria-label="Phóng to"
                    title="Phóng to"
                  >
                    <Icon name="zoomIn" className="size-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(fitZoom)}
                    disabled={zoom === null}
                    className={buttonClass("ghost", "sm", "px-2!")}
                    title="Vừa khung"
                  >
                    <Icon name="fit" className="size-4" />
                    <span className="hidden sm:inline">Vừa khung</span>
                  </button>
                </div>
              )}
            </div>
          </header>

          <div className="p-3 sm:p-4">
            {/* Giữ sơ đồ đã vẽ khi xem dạng chữ để chuyển lại không phải vẽ lại. */}
            <div
              ref={frameRef}
              hidden={view !== "diagram"}
              className="max-h-[70vh] overflow-auto overscroll-contain rounded-xl border border-line bg-paper/40 p-4"
            >
              <MermaidDiagram
                code={current.mermaid_code}
                label={`Sơ đồ: ${current.title}`}
                zoom={effectiveZoom}
                onRendered={onRendered}
                onError={() => setFailed(true)}
              />
            </div>
            {view === "text" && (
              <pre className="max-h-[70vh] overflow-auto rounded-xl border border-line bg-paper/40 p-4 font-mono text-[12.5px] leading-6 whitespace-pre text-ink sm:text-[13px]">
                {current.back}
              </pre>
            )}

            <aside className="mt-4 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-950">
              <Icon name="bulb" className="mt-0.5 size-4 shrink-0 text-amber-700" />
              <p>
                <span className="font-semibold">Mẹo làm bài: </span>
                {current.exam_tip}
              </p>
            </aside>

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => select(diagrams[(index - 1 + diagrams.length) % diagrams.length].id)}
                className={buttonClass("secondary", "sm")}
              >
                <Icon name="chevronLeft" className="size-3.5" /> Sơ đồ trước
              </button>
              <span className="text-xs text-ink-soft tabular-nums">
                {index + 1} / {diagrams.length}
              </span>
              <button
                type="button"
                onClick={() => select(diagrams[(index + 1) % diagrams.length].id)}
                className={buttonClass("secondary", "sm")}
              >
                Sơ đồ sau <Icon name="chevronRight" className="size-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
