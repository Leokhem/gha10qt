import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Icon } from "@/components/ui";
import { ProgressOverview } from "@/components/triet/progress-overview";
import { TrietTabs } from "@/components/triet/triet-tabs";
import { TRIET_COURSE_NAME, TRIET_META, TRIET_TOTALS } from "@/lib/triet-data";

export const metadata: Metadata = { title: TRIET_COURSE_NAME };

/** "Triết học Mác - Lênin (3 tín chỉ)" → "3 tín chỉ". */
const credits = /\(([^)]+)\)\s*$/.exec(TRIET_META.course)?.[1] ?? null;

function Fact({ icon, children }: { icon?: "clock" | "lock" | "book"; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-sm text-ink">
      {icon && <Icon name={icon} className="size-4 text-brand" />}
      {children}
    </li>
  );
}

export default function TrietLayout({ children }: LayoutProps<"/triet">) {
  const { examFormat, lecturer, excludedProblems } = TRIET_META;
  const totalProblems = TRIET_TOTALS.essays + excludedProblems.length;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-20">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-soft">
        <Link href="/dashboard" className="hover:text-ink">
          Dashboard
        </Link>
        <Icon name="chevronRight" className="size-3.5" />
        <span className="font-semibold text-ink">{TRIET_COURSE_NAME}</span>
      </nav>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
        <header>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">
              <span className="size-1.5 rounded-full bg-emerald-500" /> Đang mở
            </Badge>
            <Badge tone="brand">Tự luận</Badge>
          </div>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">{TRIET_COURSE_NAME}</h1>
          <p className="mt-2 text-ink-soft">
            {credits && <span className="font-semibold text-ink">{credits}</span>}
            {credits && <span aria-hidden> · </span>}
            Giảng viên {lecturer}
          </p>

          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Thông tin bài thi">
            <Fact icon="clock">
              <span className="font-semibold">{examFormat.duration_minutes} phút</span>
            </Fact>
            <Fact icon="lock">{examFormat.mode}</Fact>
            <Fact icon="book">
              Phần 1: <span className="font-semibold">{examFormat.part1_points}đ</span>
              <span aria-hidden className="text-ink-soft">·</span>
              Phần 2: <span className="font-semibold">{examFormat.part2_points}đ</span>
            </Fact>
          </ul>

          <p className="mt-4 text-sm text-ink-soft">
            Phần 2 ôn {TRIET_TOTALS.essays}/{totalProblems} vấn đề — không thi vấn đề{" "}
            {excludedProblems.join(", ")}.
          </p>
        </header>

        <ProgressOverview totals={TRIET_TOTALS} />
      </div>

      <div className="mt-8">
        <TrietTabs totals={TRIET_TOTALS} />
      </div>

      <div className="mt-6">{children}</div>
    </main>
  );
}
