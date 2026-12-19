"use client";
import { useI18n, LanguageSwitcher } from "@/lib/i18n";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/session";
import { request } from "@/lib/dev3-api";
import { button, input, secondary } from "@/components/dev3/Shell";

export default function Page() {
  const { t } = useI18n();
  const router = useRouter();
  const { session, error } = useSession();
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    const company = String(form.get("company") ?? "").trim();
    const location = String(form.get("location") ?? "").trim();
    if (!title || !company || !location) {
      setFailure("Enter your job title, company, and location.");
      return;
    }
    setSaving(true);
    setFailure("");
    try {
      await request("/users/me", "PUT", { headline: `${title} at ${company}`, location });
      router.replace("/feed");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Could not save your profile.");
      setSaving(false);
    }
  }

  return <main className="auth-page grid min-h-dvh place-items-center bg-[#F4F6F8] p-4">
    <section className="w-full max-w-lg rounded-[20px] border border-[#E2E6EC] bg-white p-6 shadow-md">
      <div className="mb-4 flex justify-end"><LanguageSwitcher /></div>
      <h1 className="text-2xl font-semibold text-balance">{t("Your profile helps you discover new people and opportunities")}</h1>
      {(error || failure) && <p role="alert" className="mt-3 text-sm text-red-700">{t(error || failure)}</p>}
      {session && <form onSubmit={submit} className="mt-5 space-y-4 text-sm">
        <label className="block space-y-1">{t("Most recent job title *")}<input name="title" className={input} maxLength={90} required /></label>
        <label className="block space-y-1">{t("Most recent company *")}<input name="company" className={input} maxLength={90} required /></label>
        <label className="block space-y-1">{t("Location *")}<input name="location" className={input} maxLength={100} required /></label>
        <div className="flex flex-wrap justify-between gap-2 pt-2">
          <Link href="/feed" className={secondary}>{t("Skip")}</Link>
          <button type="submit" disabled={saving} className={button}>{saving ? t("Saving…") : t("Continue")}</button>
        </div>
      </form>}
    </section>
  </main>;
}
