"use client";

import Link from "next/link";
import { Suspense, useId, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { EyeIcon, EyeOffIcon, LockIcon } from "@/components/admin/icons";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const passwordId = useId();

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Masuk gagal. Coba lagi.");
      setLoading(false);
      setShake((value) => value + 1);
      return;
    }

    const rawNext = searchParams.get("next") ?? "/admin";
    const next =
      rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/admin";
    router.push(next);
    router.refresh();
  }

  return (
    <div className="admin-scale relative flex min-h-[100dvh] flex-col bg-[var(--color-a-canvas)] text-[var(--color-a-text)]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(38rem 22rem at 50% -12%, color-mix(in srgb, var(--color-a-accent) 12%, transparent), transparent 72%)",
        }}
      />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <Link href="/" className="a-brand">
          AU<span className="text-[var(--color-a-accent)]">ROSE</span>
        </Link>
        <span className="a-key">Panel admin</span>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 pb-20 pt-4">
        <section
          key={shake}
          className={`w-full max-w-[21rem] ${error ? "admin-shake" : "admin-fade-up"}`}
        >
          <div className="a-panel p-6">
            <span className="mb-5 flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-a-line)] bg-[var(--color-a-surface-2)] text-[var(--color-a-accent)]">
              <LockIcon className="h-4 w-4" />
            </span>

            <h1 className="a-title text-xl">Masuk</h1>
            <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-[var(--color-a-dim)]">
              Kata sandi admin diperlukan untuk membuka panel.
            </p>

            <form onSubmit={handleSubmit} className="mt-6">
              <label
                htmlFor={passwordId}
                className="mb-1.5 block text-xs font-medium text-[var(--color-a-dim)]"
              >
                Kata sandi
              </label>

              <div className="relative">
                <input
                  id={passwordId}
                  type={showPassword ? "text" : "password"}
                  required
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  aria-describedby={error ? `${passwordId}-error` : undefined}
                  aria-invalid={error ? true : undefined}
                  className="h-10 w-full rounded-lg border border-[var(--color-a-line-2)] bg-[var(--color-a-surface)] px-3 pr-10 text-sm text-[var(--color-a-text)] outline-none transition-colors placeholder:text-[var(--color-a-faint)] hover:border-[var(--color-a-accent)]/50 focus:border-[var(--color-a-accent)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  title={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[var(--color-a-faint)] transition-colors hover:text-[var(--color-a-text)]"
                >
                  {showPassword ? (
                    <EyeOffIcon className="h-4 w-4" />
                  ) : (
                    <EyeIcon className="h-4 w-4" />
                  )}
                </button>
              </div>

              {error && (
                <p
                  id={`${passwordId}-error`}
                  role="alert"
                  className="mt-3 rounded-lg border px-3 py-2 text-[0.8125rem] leading-relaxed"
                  style={{
                    borderColor:
                      "color-mix(in srgb, var(--color-a-danger) 38%, transparent)",
                    backgroundColor:
                      "color-mix(in srgb, var(--color-a-danger) 8%, transparent)",
                    color: "var(--color-a-danger)",
                  }}
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="a-btn a-btn-primary mt-4 h-10 w-full"
              >
                {loading ? "Memeriksa…" : "Masuk"}
              </button>
            </form>
          </div>

          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 text-xs text-[var(--color-a-faint)] transition-colors hover:text-[var(--color-a-text)]"
          >
            ← Kembali ke situs
          </Link>
        </section>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
