"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { Badge, Icon, buttonClass } from "@/components/ui";
import { MASTERY_LIST, setTrietProgressMember } from "@/lib/triet-progress";
import type { TrietChapter } from "@/types/triet";
import { CHAPTER_LABEL, FilterChip, FilterRow } from "./controls";
import { useTrietProgressState } from "./use-triet-progress";

export interface DeckCard {
  id: string;
  category: "part1_concept" | "part2_key_term";
  chapter: TrietChapter;
  front: string;
  back: string;
  key_terms: string[];
  exam_tip?: string;
}

type GroupFilter = "all" | DeckCard["category"];
type ChapterFilter = "all" | TrietChapter;

const GROUPS: readonly { value: GroupFilter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "part1_concept", label: "Khái niệm Phần 1" },
  { value: "part2_key_term", label: "Thuật ngữ Phần 2" },
];

const CATEGORY_LABEL: Record<DeckCard["category"], string> = {
  part1_concept: "Khái niệm · Phần 1",
  part2_key_term: "Thuật ngữ · Phần 2",
};

const CHAPTERS: readonly TrietChapter[] = [1, 2, 3, 4];

export function FlashcardDeck({ cards }: { cards: readonly DeckCard[] }) {
  const [group, setGroup] = useState<GroupFilter>("all");
  const [chapter, setChapter] = useState<ChapterFilter>("all");
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const progress = useTrietProgressState();
  const mastered = useMemo(
    () => new Set([...(progress?.concepts_mastered ?? []), ...(progress?.key_terms_mastered ?? [])]),
    [progress],
  );

  const inGroup = (c: DeckCard, g: GroupFilter) => g === "all" || c.category === g;
  const inChapter = (c: DeckCard, ch: ChapterFilter) => ch === "all" || c.chapter === ch;
  const visible = (c: DeckCard) => !unmasteredOnly || !mastered.has(c.id);

  const filtered = cards.filter((c) => inGroup(c, group) && inChapter(c, chapter) && visible(c));
  const current = filtered.length ? filtered[Math.min(index, filtered.length - 1)] : null;
  const position = current ? filtered.indexOf(current) : -1;
  const masteredInFilter = cards.filter((c) => inGroup(c, group) && inChapter(c, chapter) && mastered.has(c.id)).length;
  const totalInFilter = cards.filter((c) => inGroup(c, group) && inChapter(c, chapter)).length;

  const resetPosition = () => {
    setIndex(0);
    setFlipped(false);
  };

  const go = (delta: number) => {
    if (!filtered.length) return;
    setIndex((position + delta + filtered.length) % filtered.length);
    setFlipped(false);
  };

  const toggleMastered = () => {
    if (!current) return;
    const nowMastered = !mastered.has(current.id);
    setTrietProgressMember(MASTERY_LIST[current.category], current.id, nowMastered);
    // Đang lọc "chưa thuộc": thẻ vừa thuộc rời danh sách, thẻ kế tiếp trượt vào vị trí này.
    if (unmasteredOnly && nowMastered) setFlipped(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLButtonElement && (e.key === " " || e.key === "Enter")) return;
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === " " || e.key === "Enter") setFlipped((f) => !f);
    else return;
    e.preventDefault();
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <FilterRow label="Nhóm">
          {GROUPS.map((g) => (
            <FilterChip
              key={g.value}
              selected={group === g.value}
              count={cards.filter((c) => inGroup(c, g.value) && inChapter(c, chapter)).length}
              onClick={() => {
                setGroup(g.value);
                resetPosition();
              }}
            >
              {g.label}
            </FilterChip>
          ))}
        </FilterRow>
        <FilterRow label="Chương">
          <FilterChip
            selected={chapter === "all"}
            count={cards.filter((c) => inGroup(c, group)).length}
            onClick={() => {
              setChapter("all");
              resetPosition();
            }}
          >
            Tất cả
          </FilterChip>
          {CHAPTERS.map((ch) => {
            const count = cards.filter((c) => inGroup(c, group) && c.chapter === ch).length;
            return (
              <FilterChip
                key={ch}
                selected={chapter === ch}
                count={count}
                disabled={count === 0 && chapter !== ch}
                onClick={() => {
                  setChapter(ch);
                  resetPosition();
                }}
              >
                {CHAPTER_LABEL[ch]}
              </FilterChip>
            );
          })}
        </FilterRow>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={unmasteredOnly}
              onChange={(e) => {
                setUnmasteredOnly(e.target.checked);
                resetPosition();
              }}
              className="size-4 accent-brand"
            />
            Chỉ thẻ chưa thuộc
          </label>
          <p className="text-sm text-ink-soft" aria-live="polite">
            Đã thuộc <span className="font-semibold text-ink tabular-nums">{masteredInFilter}</span>/
            <span className="tabular-nums">{totalInFilter}</span> thẻ trong bộ lọc
          </p>
        </div>
      </div>

      {current ? (
        // Vùng thẻ nhận phím ← → (chuyển thẻ) và Space / Enter (lật thẻ).
        <div
          role="group"
          aria-roledescription="thẻ ôn tập"
          aria-label={`Thẻ ${position + 1} / ${filtered.length}`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          className="rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <CardFace
            key={`${current.id}:${flipped ? "back" : "front"}`}
            card={current}
            flipped={flipped}
            mastered={mastered.has(current.id)}
            onFlip={() => setFlipped((f) => !f)}
          />

          <div className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:flex sm:justify-between">
            <button type="button" onClick={() => go(-1)} className={buttonClass("secondary", "md", "px-3!")} aria-label="Thẻ trước">
              <Icon name="chevronLeft" />
              <span className="hidden sm:inline">Trước</span>
            </button>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-center">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className={buttonClass("secondary", "md", "px-2.5! whitespace-nowrap sm:px-4!")}
              >
                <Icon name="rotate" />
                {flipped ? "Mặt trước" : "Lật thẻ"}
              </button>
              <button
                type="button"
                onClick={toggleMastered}
                aria-pressed={mastered.has(current.id)}
                className={
                  mastered.has(current.id)
                    ? buttonClass(
                        "secondary",
                        "md",
                        "border-emerald-600/40! bg-emerald-50! px-2.5! whitespace-nowrap text-emerald-800! hover:bg-emerald-100! sm:px-4!",
                      )
                    : buttonClass("primary", "md", "px-2.5! whitespace-nowrap sm:px-4!")
                }
              >
                <Icon name="check" />
                <span className="hidden sm:inline">{mastered.has(current.id) ? "Đã thuộc" : "Đánh dấu đã thuộc"}</span>
                <span className="sm:hidden">Đã thuộc</span>
              </button>
            </div>
            <button type="button" onClick={() => go(1)} className={buttonClass("secondary", "md", "px-3!")} aria-label="Thẻ sau">
              <span className="hidden sm:inline">Sau</span>
              <Icon name="chevronRight" />
            </button>
          </div>

          <ol className="mt-5 flex flex-wrap gap-1.5" aria-label="Chọn thẻ">
            {filtered.map((c, i) => {
              const isCurrent = i === position;
              const isMastered = mastered.has(c.id);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setIndex(i);
                      setFlipped(false);
                    }}
                    aria-current={isCurrent ? "true" : undefined}
                    aria-label={`Thẻ ${i + 1}${isMastered ? " (đã thuộc)" : ""}: ${c.front}`}
                    title={c.front}
                    className={`flex size-8 items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                      isCurrent
                        ? "bg-brand text-white"
                        : isMastered
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/25 ring-inset hover:bg-emerald-100"
                          : "bg-paper text-ink-soft ring-1 ring-line ring-inset hover:text-ink"
                    }`}
                  >
                    {i + 1}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-line px-6 py-12 text-center text-ink-soft">
          <p>{unmasteredOnly ? "Bạn đã thuộc hết thẻ trong bộ lọc này." : "Không có thẻ nào khớp bộ lọc."}</p>
          {unmasteredOnly && (
            <button
              type="button"
              onClick={() => {
                setUnmasteredOnly(false);
                resetPosition();
              }}
              className="mt-3 text-sm font-semibold text-brand underline-offset-2 hover:underline"
            >
              Xem lại tất cả thẻ
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function CardFace({
  card,
  flipped,
  mastered,
  onFlip,
}: {
  card: DeckCard;
  flipped: boolean;
  mastered: boolean;
  onFlip: () => void;
}) {
  return (
    <article
      onClick={(e) => {
        // Cho phép bôi đen chữ ở mặt sau mà không lật thẻ.
        if (window.getSelection()?.toString()) return;
        if ((e.target as HTMLElement).closest("button, a")) return;
        onFlip();
      }}
      className={`paper-margin animate-flip-in relative flex min-h-72 cursor-pointer flex-col rounded-2xl border bg-white py-5 pr-5 pl-12 shadow-[0_12px_30px_-22px_rgb(55_29_111/0.5)] sm:py-6 sm:pr-7 sm:pl-14 ${
        flipped ? "border-brand/35" : "border-line"
      }`}
    >
      <header className="flex flex-wrap items-center gap-1.5">
        <Badge tone="neutral">{CHAPTER_LABEL[card.chapter]}</Badge>
        <Badge tone={card.category === "part1_concept" ? "brand" : "info"}>{CATEGORY_LABEL[card.category]}</Badge>
        {mastered && (
          <Badge tone="success">
            <Icon name="check" className="size-3" /> Đã thuộc
          </Badge>
        )}
        <span className="ml-auto text-xs font-semibold tracking-wide text-ink-soft uppercase">
          {flipped ? "Mặt sau" : "Mặt trước"}
        </span>
      </header>

      {!flipped ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <h3 className="max-w-2xl font-serif text-xl leading-snug font-semibold text-ink sm:text-2xl">{card.front}</h3>
          <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-ink-soft">
            <Icon name="rotate" className="size-3.5" />
            Chạm vào thẻ để lật<span className="hidden sm:inline"> · phím Space, ← →</span>
          </p>
        </div>
      ) : (
        <div className="mt-4 flex-1">
          <p className="text-sm font-semibold text-brand">{card.front}</p>
          <div className="mt-3 font-serif text-[15px] leading-relaxed whitespace-pre-wrap text-ink sm:text-base">
            {card.back}
          </div>

          {card.key_terms.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-bold tracking-wide text-ink-soft uppercase">Từ khóa</p>
              <ul className="flex flex-wrap gap-1.5">
                {card.key_terms.map((t) => (
                  <li key={t} className="rounded-md bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {card.exam_tip && (
            <aside className="mt-5 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-950">
              <Icon name="bulb" className="mt-0.5 size-4 shrink-0 text-amber-700" />
              <p>
                <span className="font-semibold">Mẹo làm bài: </span>
                {card.exam_tip}
              </p>
            </aside>
          )}
        </div>
      )}
    </article>
  );
}
