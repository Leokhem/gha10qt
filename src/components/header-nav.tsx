"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TRIET_HREF } from "@/lib/subject-routes";

const LINKS = [
  { href: "/dashboard", label: "Môn học", match: (p: string) => p === "/dashboard" || p.startsWith("/subjects/") },
  { href: TRIET_HREF, label: "Triết học", match: (p: string) => p === TRIET_HREF || p.startsWith(`${TRIET_HREF}/`) },
] as const;

/** Điều hướng chính trên header. Bọc trong Suspense: usePathname có thể treo ở route động. */
export function HeaderNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="flex items-center gap-1">
      {LINKS.map((link) => {
        const active = link.match(pathname);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
              active ? "bg-brand-soft text-brand" : "text-ink-soft hover:bg-paper-deep hover:text-ink"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Khung giữ chỗ cùng kích thước khi pathname chưa sẵn sàng. */
export function HeaderNavFallback() {
  return (
    <nav aria-label="Điều hướng chính" className="flex items-center gap-1">
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} className="rounded-full px-3 py-1.5 text-sm font-semibold text-ink-soft">
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
