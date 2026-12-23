import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { MathText } from "@/components/math-text";
import { Badge, Card, Skeleton } from "@/components/ui";
import { APP_NAME } from "@/lib/config";
import { listQuestionReports, previewReports, requireAdmin, type AdminReport, type ReportFilter } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/exam/format";
import type { ReportSnapshot } from "@/lib/questions/report-snapshot";
import { REPORT_REASON_LABEL, type ReportReason, type ReportStatus } from "@/lib/schemas";
import { isPreviewMode } from "@/lib/supabase/env";
import { StatusButton } from "./status-button";

export const metadata: Metadata = { title: "Báo lỗi câu hỏi · Quản trị" };

const FILTERS: { key: ReportFilter; label: string }[] = [
  { key: "pending", label: "Chưa xử lý" },
  { key: "resolved", label: "Đã xử lý" },
  { key: "all", label: "Tất cả" },
];

const STATUS_BADGE: Record<ReportStatus, { tone: "warning" | "info" | "success" | "neutral"; label: string }> = {
  pending: { tone: "warning", label: "pending" },
  reviewing: { tone: "info", label: "reviewing" },
  resolved: { tone: "success", label: "resolved" },
  rejected: { tone: "neutral", label: "rejected" },
};

const TYPE_LABEL: Record<string, string> = {
  mcq: "Trắc nghiệm",
  true_false: "Đúng / Sai",
  short_answer: "Trả lời ngắn",
};

const DIFFICULTY_LABEL: Record<number, string> = { 1: "Dễ", 2: "Trung bình", 3: "Khó" };

export default function AdminReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-8 pb-20">
      <p className="text-sm font-semibold text-ink-soft">
        <Link href="/dashboard" className="hover:text-ink">
          {APP_NAME}
        </Link>{" "}
        · Quản trị
      </p>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">Báo lỗi câu hỏi</h1>
      <Suspense
        fallback={
          <div className="mt-8 space-y-4">
            <Skeleton className="h-9 w-72" />
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
        }
      >
        <ReportsLoader searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ReportsLoader({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  if (isPreviewMode()) {
    return (
      <>
        <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Chế độ xem trước (chưa cấu hình Supabase): dưới đây là báo lỗi MẪU để xem giao diện, nút đổi trạng thái bị khóa.
        </p>
        <ol className="mt-6 space-y-5">
          {previewReports().map((r) => (
            <li key={r.id}>
              <ReportCard report={r} readOnly />
            </li>
          ))}
        </ol>
      </>
    );
  }
  const email = await requireAdmin();
  const raw = (await searchParams).status;
  const filter: ReportFilter = FILTERS.some((f) => f.key === raw) ? (raw as ReportFilter) : "pending";
  const { reports, counts } = await listQuestionReports(filter);

  return (
    <>
      <p className="mt-1 text-sm text-ink-soft">Đăng nhập với quyền quản trị: {email}</p>
      <nav aria-label="Lọc theo trạng thái" className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Link
              key={f.key}
              href={f.key === "pending" ? "/admin/reports" : `/admin/reports?status=${f.key}`}
              aria-current={active ? "page" : undefined}
              className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                active ? "border-brand bg-brand text-white" : "border-line bg-white text-ink-soft hover:text-ink"
              }`}
            >
              {f.label}
              <span className={`tabular-nums ${active ? "text-white/80" : "text-ink-soft"}`}>{counts[f.key]}</span>
            </Link>
          );
        })}
      </nav>

      {reports.length === 0 ? (
        <p className="mt-10 text-center text-ink-soft">Không có báo lỗi nào.</p>
      ) : (
        <ol className="mt-6 space-y-5">
          {reports.map((r) => (
            <li key={r.id}>
              <ReportCard report={r} />
            </li>
          ))}
        </ol>
      )}
      {reports.length >= 100 && (
        <p className="mt-6 text-center text-sm text-ink-soft">Đang hiện 100 báo lỗi mới nhất.</p>
      )}
    </>
  );
}

function ReportCard({ report: r, readOnly = false }: { report: AdminReport; readOnly?: boolean }) {
  const s = r.snapshot;
  const status = STATUS_BADGE[r.status] ?? STATUS_BADGE.pending;
  const reasonLabel = REPORT_REASON_LABEL[r.reason as ReportReason] ?? r.reason;

  return (
    <Card className="overflow-hidden">
      <header className="flex flex-wrap items-start gap-3 border-b border-line bg-paper-deep/40 px-5 py-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={status.tone}>{status.label}</Badge>
            <Badge tone="danger" title={r.reason}>
              {reasonLabel} <span className="font-mono font-normal opacity-70">({r.reason})</span>
            </Badge>
          </div>
          <p className="mt-2 text-sm text-ink">
            <span className="font-semibold">{s?.subject.name ?? "Môn: không rõ"}</span>
            {s?.chapter && <span className="text-ink-soft"> · {s.chapter.label}</span>}
          </p>
          <p className="mt-0.5 text-xs text-ink-soft">
            {formatDateTime(r.createdAt)}
            {r.resolvedAt && <> · xử lý {formatDateTime(r.resolvedAt)}</>}
          </p>
        </div>
        {!readOnly && <StatusButton reportId={r.id} status={r.status} />}
      </header>

      <div className="space-y-5 px-5 py-5">
        {s ? <SnapshotView snapshot={s} /> : <LegacyNotice report={r} />}

        <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-[1fr_auto]">
          <div>
            <p className="text-xs font-bold tracking-wide text-ink-soft uppercase">Ghi chú của sinh viên</p>
            {r.message ? (
              <blockquote className="mt-1 border-l-2 border-brand/40 pl-3 text-sm whitespace-pre-wrap text-ink">
                {r.message}
              </blockquote>
            ) : (
              <p className="mt-1 text-sm text-ink-soft italic">(không ghi chú)</p>
            )}
          </div>
          <div className="text-sm sm:text-right">
            <p className="text-xs font-bold tracking-wide text-ink-soft uppercase">Người báo</p>
            <p className="mt-1 font-semibold text-ink">{r.reporter.name}</p>
            {r.reporter.studentId && <p className="font-mono text-xs text-ink-soft">{r.reporter.studentId}</p>}
            {r.reporter.email && <p className="text-xs text-ink-soft">{r.reporter.email}</p>}
          </div>
        </div>
      </div>
    </Card>
  );
}

function SnapshotView({ snapshot: s }: { snapshot: ReportSnapshot }) {
  const meta = [
    s.position && `Phần ${s.position.sectionKey} · Câu ${s.position.number}`,
    TYPE_LABEL[s.type] ?? s.type,
    s.subtype,
    s.difficulty ? DIFFICULTY_LABEL[s.difficulty] : null,
  ].filter(Boolean);
  const correctKey = s.type === "mcq" ? s.correctAnswer.text : null;
  const chosenKey = s.type === "mcq" ? (s.studentAnswer?.text ?? null) : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
        {s.generatorId ? (
          <Badge tone="brand" title={s.generatorTitle ?? undefined}>
            <span className="font-mono">{s.generatorId}</span>
            {s.generatorTitle && <span className="font-normal">· {s.generatorTitle}</span>}
          </Badge>
        ) : (
          <Badge>Ngân hàng câu hỏi</Badge>
        )}
        <span>{meta.join(" · ")}</span>
        {s.topic && <span>· {s.topic}</span>}
        <span className="font-mono opacity-70">· {s.questionId}</span>
      </div>

      <MathText block text={s.stem} className="font-serif text-[17px] leading-relaxed text-ink" />

      {s.options.length > 0 && (
        <ul className="space-y-2">
          {s.options.map((o) => {
            const isCorrect = o.key === correctKey;
            const isChosen = o.key === chosenKey;
            return (
              <li
                key={o.key}
                className={`flex gap-3 rounded-xl border px-3 py-2 text-sm ${
                  isCorrect ? "border-emerald-500 bg-emerald-50" : isChosen ? "border-rose-400 bg-rose-50" : "border-line"
                }`}
              >
                <span className="w-5 shrink-0 font-bold">{s.type === "mcq" ? `${o.key}.` : `${o.key})`}</span>
                <MathText text={o.text} className="flex-1" />
                {isCorrect && <span className="shrink-0 text-xs font-semibold text-emerald-700">Đáp án hệ thống</span>}
                {isChosen && !isCorrect && <span className="shrink-0 text-xs font-semibold text-rose-700">SV chọn</span>}
              </li>
            );
          })}
        </ul>
      )}

      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-emerald-50 px-4 py-3">
          <dt className="text-xs font-bold tracking-wide text-emerald-800 uppercase">Đáp án đúng (hệ thống)</dt>
          <dd className="mt-1 text-sm text-ink">
            <MathText text={s.correctAnswer.text || "—"} />
          </dd>
        </div>
        <div className="rounded-xl bg-paper-deep px-4 py-3">
          <dt className="text-xs font-bold tracking-wide text-ink-soft uppercase">
            Đáp án sinh viên chọn
            {s.studentAnswer?.from === "client" && <span className="font-normal normal-case"> (lúc đang làm bài)</span>}
          </dt>
          <dd className="mt-1 text-sm text-ink">
            {s.studentAnswer ? <MathText text={s.studentAnswer.text} /> : <span className="italic text-ink-soft">Chưa trả lời</span>}
          </dd>
        </div>
      </dl>
    </>
  );
}

function LegacyNotice({ report: r }: { report: AdminReport }) {
  return (
    <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-semibold">Báo lỗi cũ — không có ảnh chụp câu hỏi.</p>
      <p className="mt-1 font-mono text-xs break-all">
        question: {r.questionUuid ?? "—"} · generator: {r.generatorId ?? "—"} · attempt: {r.attemptId ?? "—"}
      </p>
    </div>
  );
}
