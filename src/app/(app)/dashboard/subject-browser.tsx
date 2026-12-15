"use client";

import Link from "next/link";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { Badge, Icon } from "@/components/ui";
import type { DedicatedSubjectRoute } from "@/lib/subject-routes";
import type { Subject } from "@/lib/types/exam";

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7] as const;
type SemesterFilter = "all" | (typeof SEMESTERS)[number];

export interface ProgramInfo {
  name: string;
  code: string;
}

type DedicatedRoutes = Readonly<Record<string, DedicatedSubjectRoute>>;

/** Môn có trang ôn tập riêng (vd. Triết) — theo slug. */
const NO_ROUTES: DedicatedRoutes = {};
const DedicatedRoutesContext = createContext<DedicatedRoutes>(NO_ROUTES);

/** Môn mở được: có đề trắc nghiệm (`active`) hoặc có trang ôn tập riêng. */
const isOpen = (s: Subject, routes: DedicatedRoutes) => s.status === "active" || s.slug in routes;

function questionCount(subject: Subject) {
  return subject.examConfig?.parts.reduce((n, p) => n + p.count, 0) ?? 0;
}

/** "HK7_OPT3" → "3" (số thứ tự nhóm tự chọn trong học kỳ). */
function electiveNumber(group: string): string | null {
  return /OPT(\d+)$/.exec(group)?.[1] ?? null;
}

function electiveLabel(group: string | null) {
  const n = group ? electiveNumber(group) : null;
  return n ? `Tự chọn ${n}` : "Tự chọn";
}

// ---------------------------------------------------------------------------
// Thẻ môn học
// ---------------------------------------------------------------------------

function SubjectMeta({ subject, groupSize }: { subject: Subject; groupSize: number }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <Badge
        tone={subject.language === "en" ? "info" : "neutral"}
        title={subject.language === "en" ? "Giảng dạy bằng tiếng Anh" : "Giảng dạy bằng tiếng Việt"}
        className="font-mono tracking-wide"
      >
        {subject.language.toUpperCase()}
      </Badge>
      {subject.isElective && (
        <Badge
          tone="brand"
          title={
            subject.electiveGroup
              ? `Nhóm ${subject.electiveGroup}: chọn 1 trong ${groupSize} học phần`
              : "Học phần tự chọn"
          }
        >
          {electiveLabel(subject.electiveGroup)}
        </Badge>
      )}
    </div>
  );
}

function CodeLine({ subject }: { subject: Subject }) {
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
      {subject.code && (
        <span className="font-mono font-semibold tracking-wide text-ink" data-testid="subject-code">
          {subject.code}
        </span>
      )}
      {subject.code && subject.credits !== null && <span aria-hidden>·</span>}
      {subject.credits !== null && <span className="font-semibold">{subject.credits} tín chỉ</span>}
    </p>
  );
}

function SubjectCard({ subject, groupSize }: { subject: Subject; groupSize: number }) {
  const routes = useContext(DedicatedRoutesContext);
  const route = routes[subject.slug];
  if (!isOpen(subject, routes)) {
    return (
      <div
        aria-disabled="true"
        data-testid="subject-card"
        className="flex h-full flex-col rounded-2xl border border-dashed border-line bg-paper/60 p-5 text-ink-soft"
      >
        <div className="flex items-start justify-between gap-2">
          <Badge tone="warning">
            <Icon name="lock" className="size-3" /> Sắp mở
          </Badge>
          <SubjectMeta subject={subject} groupSize={groupSize} />
        </div>
        <CodeLine subject={subject} />
        <h3 className="mt-1.5 font-serif text-lg leading-snug font-semibold text-ink/65">{subject.name}</h3>
        {subject.nameEn && <p className="mt-0.5 text-sm text-ink-soft/80">{subject.nameEn}</p>}
        <p className="mt-auto pt-4 text-xs">Đề ôn đang được chuẩn bị.</p>
      </div>
    );
  }

  return (
    <Link
      href={route?.href ?? `/subjects/${subject.slug}`}
      data-testid="subject-card"
      className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-[0_1px_0_rgb(0_0_0/0.03)] transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_12px_30px_-18px_rgb(55_29_111/0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <div className="flex items-start justify-between gap-2">
        <Badge tone="success">
          <span className="size-1.5 rounded-full bg-emerald-500" /> Đang mở
        </Badge>
        <SubjectMeta subject={subject} groupSize={groupSize} />
      </div>
      <CodeLine subject={subject} />
      <h3 className="mt-1.5 font-serif text-xl leading-snug font-semibold text-ink">{subject.name}</h3>
      {subject.nameEn && <p className="mt-0.5 text-sm text-ink-soft">{subject.nameEn}</p>}
      {(subject.description || route?.description) && (
        <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{subject.description || route?.description}</p>
      )}
      <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-sm">
        <span className="text-ink-soft">
          {route
            ? route.summary
            : subject.examConfig
              ? `${subject.examConfig.durationMinutes} phút · ${questionCount(subject)} câu`
              : ""}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 font-semibold whitespace-nowrap text-brand">
          Vào ôn tập
          <Icon name="chevronRight" className="size-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Nhóm môn tự chọn (chọn 1 trong nhóm)
// ---------------------------------------------------------------------------

function ElectiveGroup({ group, items, groupSize }: { group: string; items: Subject[]; groupSize: number }) {
  const credits = [...new Set(items.map((s) => s.credits).filter((c): c is number => c !== null))];
  return (
    <div
      role="group"
      aria-label={`${electiveLabel(group)}: chọn 1 trong ${groupSize} học phần`}
      data-testid="elective-group"
      className={`rounded-[1.25rem] border border-brand/20 bg-brand-soft/35 p-2.5 ${items.length > 1 ? "sm:col-span-2" : ""}`}
    >
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 pt-1 pb-2.5 text-xs text-ink-soft">
        <span className="font-bold tracking-wide text-brand uppercase">{electiveLabel(group)}</span>
        <span>
          Chọn 1 trong {groupSize} học phần{credits.length === 1 ? ` · ${credits[0]} tín chỉ` : ""}
        </span>
      </p>
      <div className={`relative grid gap-2.5 ${items.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {items.map((s) => (
          <SubjectCard key={s.id} subject={s} groupSize={groupSize} />
        ))}
        {items.length > 1 && (
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 rounded-full border border-brand/20 bg-white px-2 py-0.5 text-[11px] font-semibold text-brand shadow-sm sm:block"
          >
            hoặc
          </span>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Danh sách theo học kỳ + bộ lọc
// ---------------------------------------------------------------------------

type Block = { kind: "single"; subject: Subject } | { kind: "elective"; group: string; items: Subject[] };

/** Gom môn trong một học kỳ: môn bắt buộc trước (môn đang mở lên đầu), sau đó từng nhóm tự chọn. */
function blocksOf(items: Subject[], routes: DedicatedRoutes): Block[] {
  const ordered = items.slice().sort((a, b) => Number(isOpen(b, routes)) - Number(isOpen(a, routes)));
  const singles: Block[] = [];
  const groups = new Map<string, Subject[]>();
  for (const s of ordered) {
    if (s.isElective && s.electiveGroup) {
      const list = groups.get(s.electiveGroup) ?? [];
      list.push(s);
      groups.set(s.electiveGroup, list);
    } else {
      singles.push({ kind: "single", subject: s });
    }
  }
  const electives: Block[] = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
    .map(([group, list]) => ({ kind: "elective", group, items: list }));
  return [...singles, ...electives];
}

function Chip({
  selected,
  disabled,
  onClick,
  children,
  count,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      disabled={disabled}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        selected
          ? "border-brand bg-brand text-white"
          : "border-line bg-white text-ink-soft hover:border-brand/40 hover:text-ink"
      }`}
    >
      {children}
      <span className={`text-xs tabular-nums ${selected ? "text-white/70" : "text-ink-soft/70"}`}>{count}</span>
    </button>
  );
}

export function SubjectBrowser({
  subjects,
  program,
  dedicatedRoutes = NO_ROUTES,
}: {
  subjects: Subject[];
  program?: ProgramInfo;
  /** Môn có trang ôn tập riêng, theo slug (xem `src/lib/subject-routes.ts`). */
  dedicatedRoutes?: DedicatedRoutes;
}) {
  const [semester, setSemester] = useState<SemesterFilter>("all");
  const [openOnly, setOpenOnly] = useState(false);

  const groupSizes = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of subjects) if (s.electiveGroup) map.set(s.electiveGroup, (map.get(s.electiveGroup) ?? 0) + 1);
    return map;
  }, [subjects]);

  const pool = useMemo(
    () => (openOnly ? subjects.filter((s) => isOpen(s, dedicatedRoutes)) : subjects),
    [subjects, openOnly, dedicatedRoutes],
  );
  const activeTotal = useMemo(
    () => subjects.filter((s) => isOpen(s, dedicatedRoutes)).length,
    [subjects, dedicatedRoutes],
  );

  const counts = useMemo(() => {
    const map = new Map<number, number>();
    for (const s of pool) map.set(s.semester, (map.get(s.semester) ?? 0) + 1);
    return map;
  }, [pool]);

  const sections = useMemo(() => {
    const visible = semester === "all" ? pool : pool.filter((s) => s.semester === semester);
    return SEMESTERS.map((hk) => {
      const items = visible.filter((s) => s.semester === hk);
      const blocks = blocksOf(items, dedicatedRoutes);
      // Tín chỉ phải tích lũy: môn bắt buộc + 1 môn của mỗi nhóm tự chọn.
      const credits = blocks.reduce(
        (n, b) => n + (b.kind === "single" ? (b.subject.credits ?? 0) : Math.max(0, ...b.items.map((s) => s.credits ?? 0))),
        0,
      );
      return { hk, items, credits, blocks };
    }).filter((g) => g.items.length > 0);
  }, [pool, semester, dedicatedRoutes]);

  const shown = sections.reduce((n, g) => n + g.items.length, 0);

  return (
    <DedicatedRoutesContext value={dedicatedRoutes}>
      <section className="mt-10" aria-labelledby="subjects-heading">
        <div className="flex flex-col gap-1">
          <h2 id="subjects-heading" className="text-sm font-bold tracking-wide text-ink-soft uppercase">
            Môn học theo học kỳ
          </h2>
          {program && (
            <p className="text-sm text-ink-soft">
              CTĐT {program.name} · mã ngành <span className="font-mono">{program.code}</span>
            </p>
          )}
        </div>

        <div className="-mx-5 mt-4 flex items-center gap-2 overflow-x-auto px-5 pb-2" role="group" aria-label="Lọc môn học">
          <Chip selected={semester === "all"} onClick={() => setSemester("all")} count={pool.length}>
            Tất cả
          </Chip>
          {SEMESTERS.map((hk) => {
            const count = counts.get(hk) ?? 0;
            const selected = semester === hk;
            return (
              <Chip key={hk} selected={selected} disabled={count === 0 && !selected} onClick={() => setSemester(hk)} count={count}>
                HK{hk}
              </Chip>
            );
          })}
          <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-line" />
          <button
            type="button"
            onClick={() => setOpenOnly((v) => !v)}
            aria-pressed={openOnly}
            className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
              openOnly
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-line bg-white text-ink-soft hover:border-emerald-500/50 hover:text-ink"
            }`}
          >
            <span className={`size-2 rounded-full ${openOnly ? "bg-white" : "bg-emerald-500"}`} />
            Môn đang mở
            <span className={`text-xs tabular-nums ${openOnly ? "text-white/75" : "text-ink-soft/70"}`}>{activeTotal}</span>
          </button>
        </div>

        <p className="mt-2 text-xs text-ink-soft" aria-live="polite">
          Hiển thị {shown} học phần{openOnly ? " đang mở" : ""}
          {semester !== "all" ? ` trong HK${semester}` : ""}.
        </p>

        <div className="mt-6 space-y-10">
          {sections.map((g) => (
            <div key={g.hk} data-testid={`semester-${g.hk}`}>
              {semester === "all" && (
                <h3 className="mb-3 flex items-center gap-3 text-sm font-bold text-ink">
                  Học kỳ {g.hk}
                  <span className="font-normal text-ink-soft">
                    {g.items.length} học phần{!openOnly && g.credits > 0 ? ` · ${g.credits} tín chỉ` : ""}
                  </span>
                  <span className="h-px flex-1 bg-line" />
                </h3>
              )}
              <div className="grid grid-flow-row-dense gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {g.blocks.map((b) =>
                  b.kind === "single" ? (
                    <SubjectCard key={b.subject.id} subject={b.subject} groupSize={1} />
                  ) : (
                    <ElectiveGroup key={b.group} group={b.group} items={b.items} groupSize={groupSizes.get(b.group) ?? b.items.length} />
                  ),
                )}
              </div>
            </div>
          ))}
          {sections.length === 0 && (
            <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-ink-soft">
              <p>{openOnly ? "Chưa có môn nào đang mở trong học kỳ này." : "Chưa có môn học nào trong học kỳ này."}</p>
              {openOnly && (
                <button
                  type="button"
                  onClick={() => setOpenOnly(false)}
                  className="mt-3 text-sm font-semibold text-brand underline-offset-2 hover:underline"
                >
                  Xem tất cả môn của học kỳ
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </DedicatedRoutesContext>
  );
}
