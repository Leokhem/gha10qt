"use client";
/**
 * Chat nội bộ lớp — nút nổi + ngăn kéo (drawer) bên phải.
 *
 *  - Không mở kết nối nào cho tới khi người dùng mở chat. Khi mở: tải 40 tin mới
 *    nhất của phòng (Server Action) rồi subscribe Supabase Realtime CHỈ cho phòng
 *    đang xem; đổi phòng / đóng drawer / unmount → `removeChannel` ngay.
 *  - Không render trong Phòng thi (/exam/...) — chỉ gắn ở layout Dashboard / môn học.
 *  - Nội dung tin render bằng MathText (KaTeX `trust: false`, chữ thường do React
 *    escape) → không chèn được HTML / script.
 *  - Chế độ xem trước (chưa có Supabase): tin lưu tạm trong localStorage của trình duyệt.
 */
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { loadChatMessagesAction, sendChatMessageAction } from "@/app/(app)/chat-actions";
import { MathText } from "@/components/math-text";
import { Icon } from "@/components/ui";
import {
  CHAT_COOLDOWN_MS,
  CHAT_MAX_LENGTH,
  CHAT_PAGE_SIZE,
  CHAT_ROOMS,
  toChatMessage,
  type ChatMessage,
  type ChatRoomId,
} from "@/lib/chat/rooms";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

interface ChatWidgetProps {
  isPreview: boolean;
  currentUserId: string;
  currentName: string;
}

// ---------------------------------------------------------------------------
// Chế độ xem trước: lưu tạm localStorage
// ---------------------------------------------------------------------------

const PREVIEW_KEY = (room: ChatRoomId) => `gha10qt:chat-preview:${room}`;
const PREVIEW_KEEP = 200;

function readPreview(room: ChatRoomId): ChatMessage[] {
  try {
    const raw = JSON.parse(localStorage.getItem(PREVIEW_KEY(room)) ?? "null");
    if (Array.isArray(raw)) {
      return raw.flatMap((m) =>
        m && typeof m === "object"
          ? (toChatMessage({
              id: m.id,
              room: m.room,
              user_id: m.userId,
              sender_name: m.senderName,
              content: m.content,
              created_at: m.createdAt,
            }) ?? [])
          : [],
      );
    }
  } catch {
    // localStorage hỏng / bị chặn: coi như trống
  }
  const seeded: ChatMessage[] = [
    {
      id: `preview-welcome-${room}`,
      room,
      userId: "preview-bot",
      senderName: "Trợ lý lớp",
      content:
        room === "general"
          ? "Chào cả lớp! Đây là chat thử ở chế độ xem trước — tin chỉ lưu trên trình duyệt này."
          : "Gõ công thức trong cặp dấu đô-la, ví dụ $\\int_0^1 x^2\\,dx = \\frac{1}{3}$.",
      createdAt: new Date(Date.now() - 60_000).toISOString(),
    },
  ];
  writePreview(room, seeded);
  return seeded;
}

function writePreview(room: ChatRoomId, messages: ChatMessage[]) {
  try {
    localStorage.setItem(PREVIEW_KEY(room), JSON.stringify(messages.slice(-PREVIEW_KEEP)));
  } catch {
    // hết dung lượng / bị chặn: bỏ qua
  }
}

function previewPage(room: ChatRoomId, before: string | null): { messages: ChatMessage[]; hasMore: boolean } {
  const all = readPreview(room).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const older = before ? all.filter((m) => m.createdAt < before) : all;
  return { messages: older.slice(-CHAT_PAGE_SIZE), hasMore: older.length > CHAT_PAGE_SIZE };
}

// ---------------------------------------------------------------------------

function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

const timeFormat = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" });

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay ? timeFormat.format(d) : `${dayFormat.format(d)} ${timeFormat.format(d)}`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  const last = parts.at(-1) ?? "";
  const first = parts.length > 1 ? parts[0] : "";
  return (first.charAt(0) + last.charAt(0)).toUpperCase() || "?";
}

const AVATAR_TONES = [
  "bg-violet-100 text-violet-800",
  "bg-emerald-100 text-emerald-800",
  "bg-sky-100 text-sky-800",
  "bg-amber-100 text-amber-800",
  "bg-rose-100 text-rose-800",
  "bg-teal-100 text-teal-800",
];

function toneOf(userId: string) {
  let h = 0;
  for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

// ---------------------------------------------------------------------------

export function ChatWidget(props: ChatWidgetProps) {
  const pathname = usePathname();
  // Phòng thi: không hiển thị, không kết nối (tránh phân tâm, tiết kiệm kết nối Realtime).
  if (pathname.startsWith("/exam")) return null;
  return <ChatWidgetInner {...props} />;
}

function ChatWidgetInner({ isPreview, currentUserId, currentName }: ChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [room, setRoom] = useState<ChatRoomId>("general");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastSentAt = useRef(0);
  /** Lượt tải mới nhất — bỏ qua kết quả trễ của phòng cũ khi đổi phòng nhanh. */
  const loadToken = useRef(0);
  /** Giữ vị trí cuộn khi chèn tin cũ lên đầu danh sách. */
  const keepScroll = useRef<number | null>(null);
  const stickToBottom = useRef(true);
  /** Phòng đang xem (đọc trong callback bất đồng bộ). */
  const roomRef = useRef<ChatRoomId>("general");

  const loadLatest = useCallback(
    async (target: ChatRoomId) => {
      const token = ++loadToken.current;
      setLoading(true);
      setError(null);
      setMessages([]);
      setHasMore(false);
      stickToBottom.current = true;
      if (isPreview) {
        const page = previewPage(target, null);
        setMessages(page.messages);
        setHasMore(page.hasMore);
        setLoading(false);
        return;
      }
      const res = await loadChatMessagesAction(target, null);
      if (token !== loadToken.current) return;
      setLoading(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setMessages((cur) => mergeMessages(cur, res.data.messages));
      setHasMore(res.data.hasMore);
    },
    [isPreview],
  );

  const openDrawer = () => {
    setOpen(true);
    void loadLatest(room);
  };

  const closeDrawer = useCallback(() => {
    loadToken.current++;
    setOpen(false);
    setLive(false);
  }, []);

  const selectRoom = (next: ChatRoomId) => {
    if (next === room) return;
    roomRef.current = next;
    setRoom(next);
    void loadLatest(next);
  };

  const loadOlder = async () => {
    const oldest = messages[0];
    if (!oldest || loadingOlder) return;
    setLoadingOlder(true);
    keepScroll.current = listRef.current ? listRef.current.scrollHeight - listRef.current.scrollTop : null;
    stickToBottom.current = false;
    const token = loadToken.current;
    const res = isPreview
      ? { ok: true as const, data: previewPage(room, oldest.createdAt) }
      : await loadChatMessagesAction(room, oldest.createdAt);
    setLoadingOlder(false);
    if (token !== loadToken.current) return;
    if (!res.ok) {
      setError(res.error);
      keepScroll.current = null;
      return;
    }
    setMessages((cur) => mergeMessages(cur, res.data.messages));
    setHasMore(res.data.hasMore);
  };

  // Realtime: chỉ khi drawer đang mở, chỉ phòng đang xem; dọn kênh ngay khi đóng / đổi phòng.
  useEffect(() => {
    if (!open || isPreview) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const channel = supabase
      // Topic riêng cho mỗi lần subscribe: realtime-js trả lại kênh cũ nếu trùng topic
      // (kênh cũ có thể chưa kịp gỡ khi đóng / mở lại nhanh).
      .channel(`chat:${room}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages", filter: `room=eq.${room}` },
        (payload) => {
          const message = toChatMessage(payload.new as Parameters<typeof toChatMessage>[0]);
          if (message && message.room === room) setMessages((cur) => mergeMessages(cur, [message]));
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      setLive(false);
      void supabase.removeChannel(channel);
    };
  }, [open, room, isPreview]);

  // Esc để đóng; focus ô nhập khi mở.
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeDrawer]);

  // Cuộn: giữ vị trí khi chèn tin cũ, bám đáy khi có tin mới (nếu đang ở gần đáy).
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (keepScroll.current !== null) {
      el.scrollTop = el.scrollHeight - keepScroll.current;
      keepScroll.current = null;
    } else if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const onScroll = () => {
    const el = listRef.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    if (content.length > CHAT_MAX_LENGTH) {
      setError(`Tối đa ${CHAT_MAX_LENGTH} ký tự.`);
      return;
    }
    const wait = lastSentAt.current + CHAT_COOLDOWN_MS - Date.now();
    if (wait > 0) {
      setError("Bạn gửi hơi nhanh, đợi một chút nhé.");
      return;
    }
    lastSentAt.current = Date.now();
    setError(null);
    stickToBottom.current = true;

    if (isPreview) {
      const message: ChatMessage = {
        id: `preview-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        room,
        userId: currentUserId,
        senderName: currentName,
        content,
        createdAt: new Date().toISOString(),
      };
      writePreview(room, mergeMessages(readPreview(room), [message]));
      setMessages((cur) => mergeMessages(cur, [message]));
      setDraft("");
      return;
    }

    setSending(true);
    const sentRoom = room;
    const res = await sendChatMessageAction(sentRoom, content);
    setSending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDraft("");
    // Realtime cũng sẽ đẩy tin này về — mergeMessages khử trùng theo id.
    if (roomRef.current === sentRoom) setMessages((cur) => mergeMessages(cur, [res.data]));
    inputRef.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  };

  const activeRoom = CHAT_ROOMS.find((r) => r.id === room) ?? CHAT_ROOMS[0];

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={openDrawer}
          className="fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition-transform hover:-translate-y-0.5 hover:bg-brand-strong focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:outline-none"
          aria-haspopup="dialog"
          aria-label="Mở chat lớp"
        >
          <ChatIcon className="size-5" />
          <span className="hidden sm:inline">Chat lớp</span>
        </button>
      )}

      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-ink/20 sm:hidden" onClick={closeDrawer} aria-hidden="true" />
          <section
            role="dialog"
            aria-modal="false"
            aria-label="Chat lớp"
            className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col rounded-t-2xl border border-line bg-white shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:h-[min(640px,calc(100dvh-6rem))] sm:w-[380px] sm:rounded-2xl"
          >
            <header className="flex items-center gap-2 border-b border-line px-4 py-3">
              <ChatIcon className="size-5 text-brand" />
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold">Chat lớp · {activeRoom.label}</h2>
                <p className="flex items-center gap-1.5 text-xs text-ink-soft">
                  {isPreview ? (
                    <>
                      <span className="size-1.5 rounded-full bg-amber-500" /> Xem trước — lưu trên trình duyệt này
                    </>
                  ) : live ? (
                    <>
                      <span className="size-1.5 rounded-full bg-emerald-500" /> Đang kết nối trực tiếp
                    </>
                  ) : (
                    <>
                      <span className="size-1.5 rounded-full bg-ink-soft/40" /> Đang kết nối…
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="flex size-8 items-center justify-center rounded-full text-ink-soft hover:bg-paper-deep hover:text-ink"
                aria-label="Đóng chat"
              >
                <Icon name="x" className="size-4" />
              </button>
            </header>

            <div role="tablist" aria-label="Phòng chat" className="flex gap-1 border-b border-line px-3 py-2">
              {CHAT_ROOMS.map((r) => {
                const active = r.id === room;
                return (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectRoom(r.id)}
                    className={`flex-1 truncate rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                      active ? "bg-brand-soft text-brand" : "text-ink-soft hover:bg-paper hover:text-ink"
                    }`}
                    title={r.label}
                  >
                    {r.short}
                  </button>
                );
              })}
            </div>

            <div ref={listRef} onScroll={onScroll} className="flex-1 space-y-3 overflow-y-auto px-4 py-3" aria-live="polite">
              {hasMore && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => void loadOlder()}
                    disabled={loadingOlder}
                    className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink-soft hover:border-brand/40 hover:text-brand disabled:opacity-60"
                  >
                    {loadingOlder ? "Đang tải…" : "Tải thêm tin cũ"}
                  </button>
                </div>
              )}
              {loading && messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-soft">Đang tải tin nhắn…</p>
              ) : messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-soft">Chưa có tin nào. Hãy mở lời trước nhé!</p>
              ) : (
                messages.map((m, i) => {
                  const mine = m.userId === currentUserId;
                  const grouped = i > 0 && messages[i - 1].userId === m.userId;
                  return (
                    <div key={m.id} className={`flex gap-2 ${mine ? "flex-row-reverse" : ""} ${grouped ? "-mt-2" : ""}`}>
                      {!mine && (
                        <span
                          className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                            grouped ? "invisible" : toneOf(m.userId)
                          }`}
                          aria-hidden="true"
                        >
                          {initials(m.senderName)}
                        </span>
                      )}
                      <div className={`max-w-[80%] ${mine ? "items-end text-right" : ""} flex flex-col`}>
                        {!grouped && (
                          <p className="mb-0.5 text-[11px] text-ink-soft">
                            {!mine && <span className="font-semibold text-ink">{m.senderName} · </span>}
                            {formatTime(m.createdAt)}
                          </p>
                        )}
                        <div
                          className={`rounded-2xl px-3 py-2 text-left text-sm break-words whitespace-pre-wrap ${
                            mine ? "rounded-tr-md bg-brand text-white" : "rounded-tl-md bg-paper"
                          }`}
                        >
                          <MathText text={m.content} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={(e) => void send(e)} className="border-t border-line p-3">
              {error && (
                <p role="alert" className="mb-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-800">
                  {error}
                </p>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value.slice(0, CHAT_MAX_LENGTH))}
                  onKeyDown={onKeyDown}
                  rows={1}
                  maxLength={CHAT_MAX_LENGTH}
                  placeholder={`Nhắn vào phòng ${activeRoom.label}… ($x^2$ để gõ công thức)`}
                  aria-label="Nội dung tin nhắn"
                  className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-line bg-white px-3 py-2 text-sm field-sizing-content focus:border-brand focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || draft.trim() === ""}
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition-colors hover:bg-brand-strong disabled:opacity-50"
                  aria-label="Gửi tin nhắn"
                >
                  <SendIcon className="size-4" />
                </button>
              </div>
              <p className="mt-1 text-right text-[11px] text-ink-soft">
                Enter để gửi · Shift + Enter xuống dòng · {draft.length}/{CHAT_MAX_LENGTH}
              </p>
            </form>
          </section>
        </>
      )}
    </>
  );
}

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
      <path d="M8.5 11h.01M12 11h.01M15.5 11h.01" />
    </svg>
  );
}

function SendIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
