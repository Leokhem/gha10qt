import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Badge, Card, Icon, Skeleton, buttonClass } from "@/components/ui";
import { canUseEuclid } from "@/lib/data/auth";
import { listMyAttempts } from "@/lib/data/exams";
import { getPracticeCatalog } from "@/lib/data/practice";
import { getSubjectBySlug } from "@/lib/data/subjects";
import { getTheory } from "@/lib/data/theory";
import { blueprintMaxScore } from "@/lib/exam/blueprint";
import { examChaptersOf } from "@/lib/exam/chapters";
import { formatDateTime, formatDuration, formatScore, scoringLabel } from "@/lib/exam/format";
import { LINALG_SLUG } from "@/lib/exam/linalg-options";
import { chapterExamSummaries, supportsChapterExam } from "@/lib/generators/chapter-exam";
import { publicChapters } from "@/lib/practice/practice";
import { DEDICATED_SUBJECT_HREFS } from "@/lib/subject-routes";
import type { BlueprintPart, EngineType, Subject } from "@/lib/types/exam";
import { LinalgExamForm } from "./linalg-exam-form";
import { PracticePanel } from "./practice-panel";
import { StartExamForm } from "./start-exam-form";
import { SubjectTabs } from "./subject-tabs";

export const metadata: Metadata = { title: "Môn học" };

const TYPE_LABEL: Record<BlueprintPart["type"], string> = {
  mcq: "4 lựa chọn A, B, C, D",
  true_false: "4 mệnh đề a, b, c, d — chọn Đúng/Sai",
  short_answer: "Điền số, ma trận, vectơ, điều kiện, tham số",
};

const ENGINE_LABEL: Record<EngineType, string> = {
  bank: "đề được bốc ngẫu nhiên từ ngân hàng câu hỏi",
  generator: "mỗi lượt là một đề mới hoàn toàn do máy tự sinh, kèm lời giải từng bước",
  hybrid: "đề sinh tự động theo ma trận, bổ sung từ ngân hàng câu hỏi",
};

export default function SubjectPage({ params, searchParams }: PageProps<"/subjects/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-20">
      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-12 w-96" />
            <Skeleton className="h-72" />
          </div>
        }
      >
        <SubjectDetail params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SubjectDetail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { slug } = await params;
  const { chuong } = await searchParams;
  // Môn có trang ôn tập riêng (vd. Triết) không dùng luồng đề trắc nghiệm.
  const dedicatedHref = DEDICATED_SUBJECT_HREFS[slug];
  if (dedicatedHref) redirect(dedicatedHref);
  const subject = await getSubjectBySlug(slug);
  if (!subject) notFound();

  const blueprint = subject.examConfig;
  const active = subject.status === "active" && blueprint !== null;
  const practice = active ? await getPracticeCatalog(slug) : null;
  // ?chuong=… (từ nút "Luyện đề chương này ngay" của trang lý thuyết): chọn sẵn chương ở phần luyện tập.
  const practiceChapter = practice?.chapters.find((c) => c.key === chuong)?.key;
  const theory = active ? await getTheory(slug) : null;
  const attempts = active ? await listMyAttempts({ subjectSlug: slug }) : [];
  const ongoing = attempts.find((a) => a.isLive);
  const isLinalg = slug === LINALG_SLUG;
  const euclidAllowed = active && isLinalg && (await canUseEuclid());
  // Đại số tuyến tính có form tạo đề riêng (LinalgExamForm) nên không dùng ô chọn chương.
  const examChapters = active && !isLinalg && supportsChapterExam(slug) ? examChaptersOf(slug) : null;
  const summaries =
    active && examChapters ? chapterExamSummaries(slug, blueprint, examChapters.map((c) => c.key)) : {};

  return (
    <>
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-soft">
        <Link href="/dashboard" className="hover:text-ink">
          Dashboard
        </Link>
        <Icon name="chevronRight" className="size-3.5" />
        <span>Học kỳ {subject.semester}</span>
        <Icon name="chevronRight" className="size-3.5" />
        <span className="font-semibold text-ink">{subject.name}</span>
      </nav>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            {active ? <Badge tone="success">Đang mở</Badge> : <Badge tone="warning">Sắp mở</Badge>}
            <SubjectBadges subject={subject} />
          </div>
          <h1 className="mt-3 font-serif text-4xl font-semibold text-ink">{subject.name}</h1>
          {subject.nameEn && <p className="mt-1 text-lg text-ink-soft">{subject.nameEn}</p>}
          {subject.description && <p className="mt-3 text-lg text-ink-soft">{subject.description}</p>}
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
            {subject.code && <span className="font-mono font-semibold text-ink">{subject.code}</span>}
            {subject.code && <span aria-hidden>·</span>}
            <span>Học kỳ {subject.semester}</span>
            {subject.credits !== null && (
              <>
                <span aria-hidden>·</span>
                <span>{subject.credits} tín chỉ</span>
              </>
            )}
            {subject.prerequisiteCode && (
              <>
                <span aria-hidden>·</span>
                <span>
                  Học trước: <span className="font-mono">{subject.prerequisiteCode}</span>
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      {theory && <SubjectTabs slug={slug} current="practice" />}

      {!active ? (
        <Card className="mt-10 flex flex-col items-center px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <Icon name="lock" className="size-7" />
          </span>
          <h2 className="mt-5 text-xl font-bold">Môn học sắp mở</h2>
          <p className="mt-2 max-w-md text-ink-soft">
            Đề ôn cho môn này đang được chuẩn bị. Quay lại sau nhé!
          </p>
          <Link href="/dashboard" className={buttonClass("secondary", "md", "mt-6")}>
            Về Dashboard
          </Link>
        </Card>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card className="overflow-hidden">
            <div className="border-b border-line px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold">Cấu trúc đề</h2>
                {blueprint.scoringNote && <Badge tone="neutral">{blueprint.scoringNote}</Badge>}
              </div>
              <p className="text-sm text-ink-soft">
                {blueprint.durationMinutes} phút · tối đa {formatScore(blueprintMaxScore(blueprint))} điểm ·{" "}
                {ENGINE_LABEL[subject.engineType]}
              </p>
            </div>
            <ol className="divide-y divide-line">
              {blueprint.parts.map((part) => (
                <li key={part.key} className="flex items-start gap-4 px-6 py-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft font-serif font-semibold text-brand">
                    {part.key}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      Phần {part.key}. {part.title}
                    </p>
                    <p className="text-sm text-ink-soft">{TYPE_LABEL[part.type]}</p>
                    <p className="mt-1 text-xs text-ink-soft">{scoringLabel(part.scoring)}</p>
                  </div>
                  <span className="shrink-0 text-right text-sm">
                    <span className="block font-serif text-2xl leading-none font-semibold">{part.count}</span>
                    <span className="text-xs text-ink-soft">
                      câu · {formatScore(part.count * (part.scoring.kind === "per_question" ? part.scoring.points : part.scoring.scale[4]))} đ
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>

          <div className="space-y-6">
            <Card className="p-6">
              <h2 className="font-bold">{ongoing ? "Bạn có bài đang làm dở" : "Sẵn sàng làm bài?"}</h2>
              <ul className="mt-3 space-y-2 text-sm text-ink-soft">
                <li className="flex gap-2">
                  <Icon name="clock" className="mt-0.5 size-4 shrink-0 text-brand" />
                  Đồng hồ chạy liên tục kể cả khi bạn đóng tab; hết giờ bài tự nộp.
                </li>
                <li className="flex gap-2">
                  <Icon name="check" className="mt-0.5 size-4 shrink-0 text-brand" />
                  Bài làm được tự động lưu sau mỗi thay đổi.
                </li>
                <li className="flex gap-2">
                  <Icon name="flag" className="mt-0.5 size-4 shrink-0 text-brand" />
                  Thấy đề sai? Bấm “Báo lỗi câu hỏi” ngay trong phòng thi.
                </li>
              </ul>
              <div className="mt-6">
                {ongoing ? (
                  <>
                    {ongoing.examLabel && (
                      <p className="mb-3 rounded-xl bg-brand-soft/60 px-3.5 py-2 text-sm font-medium text-brand">
                        {ongoing.examLabel}
                      </p>
                    )}
                    <Link href={`/exam/${ongoing.id}`} className={buttonClass("primary", "lg", "w-full")}>
                      Tiếp tục làm bài
                      <span className="font-normal text-white/75">
                        · còn {formatDuration(ongoing.remainingMs)}
                      </span>
                    </Link>
                  </>
                ) : isLinalg ? (
                  <LinalgExamForm slug={subject.slug} euclidAllowed={euclidAllowed} />
                ) : (
                  <StartExamForm
                    slug={subject.slug}
                    standardSummary={`Đề chuẩn: ${blueprint.parts.reduce((n, p) => n + p.count, 0)} câu · ${blueprint.durationMinutes} phút · tối đa ${formatScore(blueprintMaxScore(blueprint))} điểm.`}
                    chapters={examChapters}
                    summaries={summaries}
                  />
                )}
              </div>
              {practice && (
                <a
                  href="#luyen-tap"
                  className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-brand/30 px-3.5 py-2.5 text-sm text-ink-soft transition-colors hover:border-brand/50 hover:bg-brand-soft/40 hover:text-ink"
                >
                  <Icon name="spark" className="size-4 shrink-0 text-brand" />
                  <span>
                    Muốn luyện riêng từng dạng bài, không bấm giờ?{" "}
                    <span className="font-semibold text-brand">Luyện tập theo dạng ↓</span>
                  </span>
                </a>
              )}
            </Card>

            <Card className="overflow-hidden">
              <h2 className="border-b border-line px-6 py-4 font-bold">Lịch sử làm bài</h2>
              {attempts.length === 0 ? (
                <p className="px-6 py-6 text-sm text-ink-soft">Chưa có lượt làm bài nào.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {attempts.map((a) => {
                    const live = a.isLive;
                    return (
                      <li key={a.id}>
                        <Link
                          href={live ? `/exam/${a.id}` : `/exam/${a.id}/review`}
                          className="flex items-center justify-between gap-3 px-6 py-3 text-sm hover:bg-paper"
                        >
                          <span className="min-w-0">
                            <span className="block text-ink-soft">{formatDateTime(a.startedAt)}</span>
                            <span className="block truncate text-xs font-medium text-ink">
                              {a.examLabel ?? "Đề thi thử chuẩn"}
                            </span>
                          </span>
                          {live ? (
                            <Badge tone="warning">Đang làm</Badge>
                          ) : (
                            <span className="shrink-0 font-semibold">
                              {a.score !== null ? formatScore(a.score) : "—"}
                              <span className="font-normal text-ink-soft">/{formatScore(a.maxScore ?? 0)}</span>
                              <span className="ml-3 text-brand">Xem lời giải →</span>
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {practice && (
        <PracticePanel
          key={practiceChapter}
          slug={subject.slug}
          chapters={publicChapters(practice)}
          hasDifficulty={practice.hasDifficulty}
          initialChapter={practiceChapter}
        />
      )}
    </>
  );
}

function SubjectBadges({ subject }: { subject: Subject }) {
  return (
    <>
      <Badge tone={subject.language === "en" ? "info" : "neutral"} className="font-mono tracking-wide">
        {subject.language.toUpperCase()}
      </Badge>
      {subject.isElective && (
        <Badge tone="brand" title={subject.electiveGroup ? `Nhóm tự chọn ${subject.electiveGroup}` : undefined}>
          Tự chọn
        </Badge>
      )}
    </>
  );
}
