import Link from "next/link";
import { Icon, type IconName } from "@/components/ui";

type Tab = "practice" | "theory";

const TABS: { id: Tab; label: string; icon: IconName; path: string }[] = [
  { id: "practice", label: "Luyện đề", icon: "spark", path: "" },
  { id: "theory", label: "Lý thuyết", icon: "book", path: "/theory" },
];

/** Hai trang của một môn: đề thi / luyện tập và lý thuyết. */
export function SubjectTabs({ slug, current }: { slug: string; current: Tab }) {
  return (
    <nav aria-label="Nội dung môn học" className="mt-6 flex gap-1 border-b border-line">
      {TABS.map((tab) => (
        <Link
          key={tab.id}
          href={`/subjects/${slug}${tab.path}`}
          aria-current={tab.id === current ? "page" : undefined}
          className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
            tab.id === current ? "border-brand text-brand" : "border-transparent text-ink-soft hover:border-line hover:text-ink"
          }`}
        >
          <Icon name={tab.icon} />
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
