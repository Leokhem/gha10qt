import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Badge, Card, Icon, Skeleton } from "@/components/ui";
import { PROGRAM } from "@/data/subjects";
import { getCurrentStudent } from "@/lib/data/auth";
import { listMyAttempts } from "@/lib/data/exams";
import { getSubjects } from "@/lib/data/subjects";
import { formatDateTime, formatScore } from "@/lib/exam/format";
import { TRIET_HREF, TRIET_SLUG, type DedicatedSubjectRoute } from "@/lib/subject-routes";
import { TRIET_META, TRIET_TOTALS } from "@/lib/triet-data";
import { SubjectBrowser } from "./subject-browser";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-10 pb-20">
      <Suspense fallback={<Skeleton className="h-16 w-80" />}>
        <Greeting />
      </Suspense>
      <Suspense fallback={null}>
        <RecentAttempts />
      </Suspense>
      <Suspense
        fallback={
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-44" />
            ))}
          </div>
        }
      >
        <Subjects />
      </Suspense>
    </main>
  );
}

async function Greeting() {
  await connection();
  const student = await getCurrentStudent();
  const givenName = student.fullName.trim().split(/\s+/).at(-1);
  return (
    <div>
      <p className="text-sm font-semibold text-ink-soft">Chào {givenName},</p>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-ink sm:text-4xl">Hôm nay ôn môn gì?</h1>
    </div>
  );
}

async function RecentAttempts() {
  await connection();
  const attempts = await listMyAttempts({ limit: 4 });
  if (attempts.length === 0) return null;
  return (
    <section className="mt-8" aria-labelledby="recent-heading">
      <h2 id="recent-heading" className="mb-3 text-sm font-bold tracking-wide text-ink-soft uppercase">
        Bài làm gần đây
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {attempts.map((a) => {
          const live = a.isLive;
          const href = live ? `/exam/${a.id}` : `/exam/${a.id}/review`;
          return (
            <Link key={a.id} href={href} className="group">
              <Card className="h-full p-4 transition-colors group-hover:border-brand/40">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold">{a.subjectName}</p>
                  {live ? <Badge tone="warning">Đang làm</Badge> : <Badge tone="brand">Đã nộp</Badge>}
                </div>
                <p className="mt-3 font-serif text-2xl font-semibold text-brand-strong">
                  {live ? (
                    <span className="inline-flex items-center gap-1.5 text-base text-amber-700">
                      <Icon name="clock" /> Tiếp tục làm bài
                    </span>
                  ) : a.score !== null && a.maxScore ? (
                    <>
                      {formatScore(a.score)}
                      <span className="text-base text-ink-soft">/{formatScore(a.maxScore)}</span>
                    </>
                  ) : (
                    "—"
                  )}
                </p>
                {a.examLabel && <p className="mt-1 truncate text-xs font-medium text-brand">{a.examLabel}</p>}
                <p className="mt-1 text-xs text-ink-soft">{formatDateTime(a.startedAt)}</p>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

async function Subjects() {
  await connection();
  const subjects = await getSubjects();
  const dedicatedRoutes: Record<string, DedicatedSubjectRoute> = {
    [TRIET_SLUG]: {
      href: TRIET_HREF,
      summary: `${TRIET_META.examFormat.duration_minutes} phút · Tự luận`,
      description: `Thẻ khái niệm, điền từ, ${TRIET_TOTALS.diagrams} sơ đồ tổng quan và luyện viết ${TRIET_TOTALS.essays} vấn đề tự luận.`,
    },
  };
  return (
    <SubjectBrowser
      subjects={subjects}
      program={{ name: PROGRAM.name, code: PROGRAM.code }}
      dedicatedRoutes={dedicatedRoutes}
    />
  );
}
