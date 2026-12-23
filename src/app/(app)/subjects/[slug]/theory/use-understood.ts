"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const storageKey = (slug: string) => `theory-understood:${slug}`;

/** Dùng khi trình duyệt chặn localStorage: tiến độ chỉ giữ tới khi đóng tab. */
const memory = new Map<string, string>();
const listeners = new Set<() => void>();

function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? "";
  } catch {
    return memory.get(key) ?? "";
  }
}

function write(key: string, value: string) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Đã có bản trong `memory`.
  }
  for (const notify of listeners) notify();
}

function parse(raw: string): ReadonlySet<string> {
  try {
    const ids: unknown = JSON.parse(raw || "[]");
    return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

/** Nghe cả sự kiện `storage` để các tab đang mở cùng cập nhật. */
function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

/** Các bài đã bấm "Đã hiểu" của một môn, lưu trên máy này. */
export function useUnderstood(slug: string) {
  const key = storageKey(slug);
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "",
  );
  const understood = useMemo(() => parse(raw), [raw]);
  const toggle = useCallback(
    (id: string) => {
      const next = new Set(parse(read(key)));
      if (!next.delete(id)) next.add(id);
      write(key, JSON.stringify([...next]));
    },
    [key],
  );
  return { understood, toggle };
}
