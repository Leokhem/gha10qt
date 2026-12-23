"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { MathText } from "@/components/math-text";
import { Badge, Card, Icon, buttonClass } from "@/components/ui";
import { buildTheoryIndex, searchTheory } from "@/lib/theory/search";
import type { TheoryChapter } from "@/lib/theory/types";
import { Lesson } from "./lesson";
import { ProgressBar, TableOfContents } from "./table-of-contents";
import { useUnderstood } from "./use-understood";

export function TheoryReader({
  slug,
  chapters,
  practiceLinks,
}: {
  slug: string;
  chapters: TheoryChapter[];
  /** key chương → địa chỉ phần luyện tập của chương đó. */
  practiceLinks: Record<string, string>;
}) {
  const requested = useSearchParams().get("bai");
  const [query, setQuery] = useState("");
  const { understood, toggle } = useUnderstood(slug);
  const articleRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDialogElement>(null);

  const lessons = useMemo(
    () => chapters.flatMap((chapter) => chapter.topics.map((topic, i) => ({ chapter, topic, position: i + 1 }))),
    [chapters],
  );
  const index = useMemo(() => buildTheoryIndex(chapters), [chapters]);
  const matches = useMemo(() => searchTheory(index, query), [index, query]);

  // Địa chỉ lạ (bài đã xóa, bài không có quyền xem) → bài đầu tiên.
  const at = Math.max(
    0,
    lessons.findIndex((l) => l.topic.id === requested),
  );
  const { chapter, topic, position } = lessons[at];
  const previous = lessons.at(at - 1);
  const next = lessons.at(at + 1);
  const isRead = understood.has(topic.id);
  const done = lessons.filter((l) => understood.has(l.topic.id)).length;

  const open = (id: string) => {
    drawerRef.current?.close();
    if (id !== topic.id) window.history.pushState(null, "", `?bai=${encodeURIComponent(id)}`);
    const el = articleRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  };

  const contents = (
    <TableOfContents
      chapters={chapters}
      currentId={topic.id}
      understood={understood}
      query={query}
      onQueryChange={setQuery}
      matches={matches}
      onSelect={open}
    />
  );

  return (
    <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="hidden lg:sticky lg:top-24 lg:block">
        <Card className="flex max-h-[calc(100vh-8rem)] flex-col overflow-hidden">
          <div className="border-b border-line px-4 py-3.5">
            <ProgressBar done={done} total={lessons.length} />
          </div>
          {contents}
        </Card>
      </aside>

      <article ref={articleRef} aria-labelledby="lesson-title" className="theory-lesson min-w-0 scroll-mt-24" data-testid="theory-lesson">
        <header className="mb-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-sm font-bold tracking-wide text-margin uppercase">
              {chapter.label} · Bài {position}/{chapter.topics.length}
            </p>
            {chapter.isEuclid && <Badge tone="brand">Không gian Euclid</Badge>}
            {isRead && (
              <Badge tone="success">
                <Icon name="check" className="size-3" /> Đã hiểu
              </Badge>
            )}
          </div>
          <h2 id="lesson-title" className="mt-1.5 font-serif text-2xl leading-snug font-semibold text-ink sm:text-3xl">
            <MathText text={topic.title} />
          </h2>
        </header>

        {/* key: đổi bài thì lời giải ví dụ gập lại */}
        <Lesson key={topic.id} topic={topic} />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            aria-pressed={isRead}
            onClick={() => toggle(topic.id)}
            className={
              isRead
                ? buttonClass("secondary", "lg", "border-emerald-300 bg-emerald-50 text-emerald-800")
                : buttonClass("primary", "lg")
            }
          >
            <Icon name="check" className="size-5" /> Đã hiểu
          </button>
          <div className="hidden gap-2 lg:flex">
            {at > 0 && previous && (
              <button type="button" onClick={() => open(previous.topic.id)} className={buttonClass("ghost", "lg")}>
                <Icon name="chevronLeft" /> Bài trước
              </button>
            )}
            {next && (
              <button type="button" onClick={() => open(next.topic.id)} className={buttonClass("secondary", "lg")}>
                Bài tiếp theo <Icon name="chevronRight" />
              </button>
            )}
          </div>
        </div>

        {position === chapter.topics.length && (
          <div className="mt-8 flex flex-col items-start gap-4 rounded-2xl border border-brand/25 bg-brand-soft/60 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-bold text-brand-strong">Hết {chapter.label}</p>
              <p className="mt-0.5 text-sm text-ink-soft">Làm vài câu ngay lúc còn nhớ để chắc kiến thức.</p>
            </div>
            <Link href={practiceLinks[chapter.key]} className={buttonClass("primary", "lg", "shrink-0")}>
              <Icon name="spark" /> Luyện đề chương này ngay
            </Link>
          </div>
        )}
      </article>

      {/* ---- Thanh dưới + ngăn mục lục (mobile) ---- */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur-md lg:hidden">
        <div className="h-1 bg-paper-deep" aria-hidden>
          <div className="h-full bg-emerald-600 transition-[width]" style={{ width: `${(done / lessons.length) * 100}%` }} />
        </div>
        <div className="mx-auto flex max-w-xl items-center gap-2 px-4 py-3">
          <button
            type="button"
            onClick={() => previous && open(previous.topic.id)}
            disabled={at === 0}
            className={buttonClass("secondary", "md", "px-3")}
            aria-label="Bài trước"
          >
            <Icon name="chevronLeft" />
          </button>
          <button
            type="button"
            onClick={() => drawerRef.current?.showModal()}
            aria-haspopup="dialog"
            className={buttonClass("secondary", "md", "flex-1")}
          >
            <Icon name="list" /> Mục lục
            <span className="font-normal text-ink-soft tabular-nums">
              · đã hiểu {done}/{lessons.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => next && open(next.topic.id)}
            disabled={!next}
            className={buttonClass("secondary", "md", "px-3")}
            aria-label="Bài tiếp theo"
          >
            <Icon name="chevronRight" />
          </button>
        </div>
      </div>

      <dialog
        ref={drawerRef}
        aria-label="Mục lục lý thuyết"
        onClick={(e) => {
          // Bấm ra ngoài ngăn (nền mờ) thì đóng.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-0 h-dvh max-h-none w-[min(22rem,88vw)] border-r border-line bg-white text-ink shadow-2xl"
      >
        <div className="flex h-full flex-col">
          <div className="border-b border-line px-4 py-3">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-bold">Mục lục</p>
              <button
                type="button"
                onClick={() => drawerRef.current?.close()}
                className="flex size-9 items-center justify-center rounded-lg text-ink-soft hover:bg-paper"
                aria-label="Đóng"
              >
                <Icon name="x" />
              </button>
            </div>
            <ProgressBar done={done} total={lessons.length} />
          </div>
          {contents}
        </div>
      </dialog>
    </div>
  );
}
