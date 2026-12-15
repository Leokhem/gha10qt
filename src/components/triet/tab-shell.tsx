import type { ReactNode } from "react";
import { Badge, Card } from "@/components/ui";

export interface TabStat {
  value: number | string;
  label: string;
}

/**
 * Khung chung của nội dung một tab /triet: tiêu đề, mô tả, các con số chính và
 * vùng nội dung.
 */
export function TabShell({
  title,
  description,
  stats,
  wip = false,
  children,
}: {
  title: string;
  description: string;
  stats: TabStat[];
  /** Hiện nhãn "Đang xây dựng". */
  wip?: boolean;
  children?: ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-line px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            {wip && <Badge tone="warning">Đang xây dựng</Badge>}
          </div>
          <p className="mt-1 text-sm text-ink-soft">{description}</p>
        </div>
        <dl className="flex shrink-0 gap-6">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="text-xs font-semibold text-ink-soft">{s.label}</dt>
              <dd className="font-serif text-2xl font-semibold text-brand-strong tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {children && <div className="px-5 py-5 sm:px-6">{children}</div>}
    </Card>
  );
}

/** Tiêu đề nhỏ trong thân tab. */
export function TabSectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 text-xs font-bold tracking-wide text-ink-soft uppercase">{children}</h3>;
}
