import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Icon, Skeleton } from "@/components/ui";
import { getPracticeCatalog } from "@/lib/data/practice";
import { getSubjectBySlug } from "@/lib/data/subjects";
import { getTheory } from "@/lib/data/theory";
import { SubjectTabs } from "../subject-tabs";
import { TheoryReader } from "./theory-reader";

export const metadata: Metadata = { title: "Lý thuyết" };

export default function TheoryPage({ params }: PageProps<"/subjects/[slug]/theory">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-28 lg:pb-20">
      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-12 w-full max-w-96" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Theory params={params} />
      </Suspense>
    </main>
  );
}

async function Theory({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const subject = await getSubjectBySlug(slug);
  if (!subject || subject.status !== "active") notFound();
  const chapters = await getTheory(slug);
  if (!chapters) notFound();

  // Chọn sẵn đúng chương ở phần luyện tập; chương không có dạng bài tương ứng thì chỉ dẫn tới phần đó.
  const practiceKeys = new Set((await getPracticeCatalog(slug))?.chapters.map((c) => c.key));
  const practiceLinks = Object.fromEntries(
    chapters.map((c) => {
      const key = c.isEuclid ? "E" : c.key;
      return [c.key, `/subjects/${slug}${practiceKeys.has(key) ? `?chuong=${key}` : ""}#luyen-tap`];
    }),
  );

  return (
    <>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-ink-soft">
        <Link href="/dashboard" className="hover:text-ink">
          Dashboard
        </Link>
        <Icon name="chevronRight" className="size-3.5" />
        <Link href={`/subjects/${slug}`} className="hover:text-ink">
          {subject.name}
        </Link>
        <Icon name="chevronRight" className="size-3.5" />
        <span className="font-semibold text-ink">Lý thuyết</span>
      </nav>
      <h1 className="mt-5 font-serif text-3xl font-semibold text-ink sm:text-4xl">Lý thuyết dễ hiểu</h1>
      <p className="mt-2 text-ink-soft">
        {subject.name} · {chapters.length} chương · {chapters.reduce((n, c) => n + c.topics.length, 0)} bài
      </p>
      <SubjectTabs slug={slug} current="theory" />
      <TheoryReader slug={slug} chapters={chapters} practiceLinks={practiceLinks} />
    </>
  );
}
