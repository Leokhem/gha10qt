import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { ReviewView } from "@/components/review/review-view";
import { Skeleton } from "@/components/ui";
import { getAttemptReview } from "@/lib/data/exams";

export const metadata: Metadata = { title: "Xem lại lời giải" };

export default function ReviewPage({ params }: PageProps<"/exam/[attemptId]/review">) {
  return (
    <>
      <AppHeader />
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pt-8">
            <Skeleton className="h-5 w-64" />
            <Skeleton className="h-56" />
            <Skeleton className="h-80" />
          </div>
        }
      >
        <ReviewLoader params={params} />
      </Suspense>
    </>
  );
}

async function ReviewLoader({ params }: { params: Promise<{ attemptId: string }> }) {
  await connection();
  const { attemptId } = await params;
  const data = await getAttemptReview(attemptId);
  return <ReviewView data={data} />;
}
