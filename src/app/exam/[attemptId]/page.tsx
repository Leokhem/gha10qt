import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ExamRoom } from "@/components/exam/exam-room";
import { Skeleton } from "@/components/ui";
import { getExamSession } from "@/lib/data/exams";

export const metadata: Metadata = { title: "Phòng thi" };

export default function ExamPage({ params }: PageProps<"/exam/[attemptId]">) {
  return (
    <Suspense fallback={<ExamSkeleton />}>
      <ExamLoader params={params} />
    </Suspense>
  );
}

async function ExamLoader({ params }: { params: Promise<{ attemptId: string }> }) {
  await connection();
  const { attemptId } = await params;
  const session = await getExamSession(attemptId);
  const initialRemainingMs = Math.max(
    0,
    new Date(session.expiresAt).getTime() - new Date(session.serverNow).getTime(),
  );
  return <ExamRoom session={session} initialRemainingMs={initialRemainingMs} />;
}

function ExamSkeleton() {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="h-16 border-b border-line bg-white" />
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_300px]">
        <Skeleton className="h-[420px]" />
        <Skeleton className="hidden h-[360px] lg:block" />
      </div>
    </div>
  );
}
