"use client";
import { useI18n, LanguageSwitcher } from "@/lib/i18n";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest, tokenKey, type Session } from "@/lib/api";

const inputClass = "min-h-11 w-full rounded-lg border border-[#E2E6EC] bg-white px-3.5 py-2.5 placeholder:text-[#525866] outline-none focus:border-[#0A66C2] focus:ring-2 focus:ring-[#0A66C2]/20";
const alternateClass = "inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E2E6EC] bg-white px-4 py-2.5 text-sm font-semibold";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useI18n();
  const router = useRouter();
  const isRegister = mode === "register";
  const title = isRegister ? "Make the most of your professional life" : "Sign in";
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setIsPending(true);

    try {
      const session = await apiRequest<Session>(`/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      localStorage.setItem(tokenKey, session.token);
      router.replace(isRegister ? "/onboarding" : "/feed");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Try again.");
      setIsPending(false);
    }
  }

  return (
    <div className="auth-page flex min-h-dvh flex-col bg-[#F4F6F8] text-[#191C21]">
      <header className="mx-auto w-full max-w-[1200px] flex flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link href="/" aria-label={t("LinkedIn Clone home")} className="inline-flex items-center gap-1 text-xl font-bold tracking-tight text-[#0A66C2]">
          Linked<span className="grid size-7 place-items-center rounded-sm bg-[#0A66C2] text-lg text-white">in</span>
        </Link>
        <LanguageSwitcher />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-5">
        {isRegister && <h1 className="mb-5 text-center text-2xl leading-8 font-semibold text-balance">{t(title)}</h1>}
        <section className="w-full max-w-md rounded-[20px] border border-[#E2E6EC] bg-white p-6 shadow-md">
          {!isRegister && <>
            <h1 className="text-2xl font-semibold">{t(title)}</h1>
            <p className="mt-1 text-sm text-[#525866]">{t("Stay updated on your professional world")}</p>
          </>}
          <form onSubmit={handleSubmit} aria-busy={isPending} className={`space-y-4 text-sm ${isRegister ? "" : "mt-5"}`}>
        {isRegister && (
          <div className="grid gap-2 min-[360px]:grid-cols-2">
            <label className="block space-y-1">
              <span>{t("First name")}</span>
              <input className={inputClass} name="firstName" autoComplete="given-name" placeholder="Elena" required />
            </label>
            <label className="block space-y-1">
              <span>{t("Last name")}</span>
              <input className={inputClass} name="lastName" autoComplete="family-name" placeholder="Rostova" required />
            </label>
          </div>
        )}

        <label className="block space-y-1">
          <span>{t("Email")}</span>
          <input className={inputClass} type="email" name="email" placeholder="name@company.com" autoComplete="username" required />
        </label>

        <div className="space-y-1">
          <label htmlFor="auth-password">{t("Password")}{isRegister && t(" " + "(8+ characters)")}</label>
          <div className="relative">
            <input
              id="auth-password"
              className={inputClass + " pr-12"}
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder={isRegister ? t("Create a strong password") : undefined}
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={isRegister ? 8 : undefined}
              required
            />
            <button
              type="button"
              aria-label={showPassword ? t("Hide password") : t("Show password")}
              aria-controls="auth-password"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-[#525866] hover:text-[#0A66C2] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0A66C2]"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                {showPassword ? (
                  <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.3a11 11 0 0 1 2.1-.2c5.4 0 9 4.4 10 6.9a15 15 0 0 1-3.1 3.9M6.2 6.8A15.8 15.8 0 0 0 2 12c1 2.5 4.6 6.9 10 6.9 1.5 0 2.8-.3 4-.9" />
                ) : (
                  <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>
                )}
              </svg>
            </button>
          </div>
        </div>

        {isRegister && (
          <label className="block space-y-1">
            <span>{t("Account type")}</span>
            <select className={inputClass} name="role" defaultValue="user">
              <option value="user">{t("Looking for work")}</option>
              <option value="recruiter">{t("Recruiter")}</option>
            </select>
          </label>
        )}

        {error && <p role="alert" className="text-sm text-red-700">{t(error)}</p>}

        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 w-full rounded-full bg-[#0A66C2] px-4 py-3 font-semibold text-white hover:bg-[#004182] disabled:opacity-60"
        >
          {isPending ? t("Please wait…") : isRegister ? t("Join now") : t("Sign in")}
        </button>
      </form>

          <div className="my-4 flex items-center gap-3 text-xs text-[#525866] before:h-px before:flex-1 before:bg-[#E2E6EC] after:h-px after:flex-1 after:bg-[#E2E6EC]">{t("or")}</div>
          <div className="space-y-2">
            {!isRegister && <button type="button" disabled title={t("Passkey sign-in is unavailable")} className={alternateClass}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" className="text-[#0A66C2]"><circle cx="8" cy="9" r="4" /><path d="m11 12 8 8m-4-4 2-2m1 5 2-2" /></svg>{" " + t("Sign in with a passkey")}</button>}
            <button type="button" disabled title={t("Google sign-in is unavailable")} className={alternateClass}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 0 1 6.2 13.05 7.95 7.95 0 0 0-12.4 0A8 8 0 0 1 12 4Zm0 2.5a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z" /></svg>{" " + t("Continue with Google")}</button>
          </div>

          {isRegister && <p className="mt-5 text-center text-sm">{t("Already on LinkedIn?") + " "}<Link href="/login" className="font-semibold text-[#0A66C2] hover:underline">{t("Sign in")}</Link>
          </p>}
        </section>
        {!isRegister && <p className="mt-5 text-center text-sm">{t("New to LinkedIn?") + " "}<Link href="/register" className="font-semibold text-[#0A66C2] hover:underline">{t("Join now")}</Link>
        </p>}
      </main>
    </div>
  );
}

