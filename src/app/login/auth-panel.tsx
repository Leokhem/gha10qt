"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useId, useState, type FormEvent, type ReactNode } from "react";
import { Icon, buttonClass } from "@/components/ui";
import { signInAction, type SignInState } from "./actions";

type Tab = "login" | "activate";

const inputClass =
  "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-ink-soft/60 transition-colors focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none aria-invalid:border-rose-500";

function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

function PasswordInput({ id, name, autoComplete, minLength }: { id: string; name: string; autoComplete: string; minLength?: number }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        minLength={minLength}
        maxLength={72}
        required
        className={`${inputClass} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-soft hover:text-ink"
        aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      >
        <Icon name={visible ? "eyeOff" : "eye"} className="size-[18px]" />
      </button>
    </div>
  );
}

function Alert({ tone, children }: { tone: "error" | "info" | "success"; children: ReactNode }) {
  const styles = {
    error: "border-rose-200 bg-rose-50 text-rose-800",
    info: "border-amber-200 bg-amber-50 text-amber-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border px-3.5 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}

function LoginForm({ next, defaultEmail, disabled }: { next: string; defaultEmail: string; disabled: boolean }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state?.error && <Alert tone="error">{state.error}</Alert>}
      <Field label="Email">
        {(id) => (
          <input
            id={id}
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state?.email ?? defaultEmail}
            placeholder="ten.sinhvien@truong.edu.vn"
            className={inputClass}
          />
        )}
      </Field>
      <Field label="Mật khẩu">{(id) => <PasswordInput id={id} name="password" autoComplete="current-password" />}</Field>
      <button type="submit" disabled={pending || disabled} className={buttonClass("primary", "lg", "w-full")}>
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}

function ActivateForm({ disabled, onActivated }: { disabled: boolean; onActivated: (email: string) => void }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ message: string; alreadyActive?: boolean; email?: string } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (password !== form.get("confirm")) {
      setError({ message: "Mật khẩu nhập lại không khớp." });
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, studentId: form.get("studentId"), password }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; redirectTo?: string };
      if (!res.ok || !body.ok) {
        setError({ message: body.error ?? "Kích hoạt thất bại.", alreadyActive: res.status === 409, email });
        return;
      }
      if (body.redirectTo === "/login") {
        onActivated(email);
        return;
      }
      router.replace(body.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError({ message: "Mất kết nối. Vui lòng thử lại." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="rounded-xl bg-brand-soft/70 px-3.5 py-3 text-sm text-brand-strong">
        Dùng đúng <strong>email</strong> và <strong>MSSV</strong> đã đăng ký với lớp. Mỗi sinh viên chỉ kích hoạt
        một lần, không cần mở email xác nhận.
      </p>
      {error && (
        <Alert tone="error">
          {error.message}
          {error.alreadyActive && error.email && (
            <button
              type="button"
              onClick={() => onActivated(error.email!)}
              className="mt-2 block font-semibold underline underline-offset-2"
            >
              Chuyển sang Đăng nhập →
            </button>
          )}
        </Alert>
      )}
      <Field label="Email">
        {(id) => (
          <input id={id} name="email" type="email" autoComplete="email" required placeholder="ten.sinhvien@truong.edu.vn" className={inputClass} />
        )}
      </Field>
      <Field label="Mã số sinh viên (MSSV)">
        {(id) => (
          <input
            id={id}
            name="studentId"
            required
            autoComplete="off"
            pattern="[A-Za-z0-9]{4,20}"
            title="Chỉ gồm chữ và số, 4–20 ký tự"
            placeholder="VD: 20230001"
            className={`${inputClass} uppercase placeholder:normal-case`}
          />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Đặt mật khẩu" hint="Tối thiểu 8 ký tự">
          {(id) => <PasswordInput id={id} name="password" autoComplete="new-password" minLength={8} />}
        </Field>
        <Field label="Nhập lại mật khẩu">
          {(id) => <PasswordInput id={id} name="confirm" autoComplete="new-password" minLength={8} />}
        </Field>
      </div>
      <button type="submit" disabled={pending || disabled} className={buttonClass("primary", "lg", "w-full")}>
        {pending ? "Đang kích hoạt…" : "Kích hoạt tài khoản"}
      </button>
    </form>
  );
}

export function AuthPanel({ previewMode }: { previewMode: boolean }) {
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>("login");
  const [notice, setNotice] = useState<string | null>(null);
  const [prefillEmail, setPrefillEmail] = useState("");
  const next = params.get("next") ?? "/dashboard";
  const notMember = params.get("error") === "not_member";

  const tabs: { id: Tab; label: string }[] = [
    { id: "login", label: "Đăng nhập" },
    { id: "activate", label: "Kích hoạt lần đầu" },
  ];

  return (
    <div className="rounded-3xl border border-line bg-white p-6 shadow-[0_20px_60px_-30px_rgb(55_29_111/0.35)] sm:p-8">
      <div role="tablist" aria-label="Chọn cách vào hệ thống" className="mb-6 grid grid-cols-2 rounded-xl bg-paper p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => {
              setTab(t.id);
              setNotice(null);
            }}
            className={`h-10 rounded-lg text-sm font-semibold transition-all ${
              tab === t.id ? "bg-white text-brand shadow-sm" : "text-ink-soft hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {previewMode && (
          <Alert tone="info">
            <strong className="block">Chế độ xem trước</strong>
            Chưa cấu hình Supabase nên chưa đăng nhập được. Bạn vẫn có thể xem giao diện với dữ liệu mẫu.
            <Link href="/dashboard" className={buttonClass("secondary", "sm", "mt-3 w-full")}>
              Vào Dashboard xem trước →
            </Link>
          </Alert>
        )}
        {notMember && (
          <Alert tone="error">Tài khoản của bạn không còn trong danh sách lớp. Liên hệ lớp trưởng để được hỗ trợ.</Alert>
        )}
        {notice && <Alert tone="success">{notice}</Alert>}

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "login" ? (
            <LoginForm key={prefillEmail} next={next} defaultEmail={prefillEmail} disabled={previewMode} />
          ) : (
            <ActivateForm
              disabled={previewMode}
              onActivated={(email) => {
                setPrefillEmail(email);
                setNotice("Tài khoản đã được kích hoạt. Đăng nhập bằng email và mật khẩu vừa đặt.");
                setTab("login");
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
