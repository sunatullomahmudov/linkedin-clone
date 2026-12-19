"use client";
import { useI18n } from "@/lib/i18n";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiError, apiRequest, tokenKey } from "@/lib/api";
import type { Profile } from "./ProfilePage";

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal";

type Props = {
  mode: "intro" | "about";
  profile: Profile;
  onClose: () => void;
  onSave: (profile: Profile) => void;
};

export default function ProfileEditor({ mode, profile, onClose, onSave }: Props) {
  const { t } = useI18n();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = localStorage.getItem(tokenKey);
    if (!token) {
      router.replace("/login");
      return;
    }

    const data = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setIsSaving(true);

    try {
      const updatedProfile = await apiRequest<Profile>("/users/me", {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      onSave(updatedProfile);
      dialog.current?.close();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        localStorage.removeItem(tokenKey);
        router.replace("/login");
        return;
      }
      setError(error instanceof Error ? error.message : "Could not save this profile.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="profile-editor-title"
      onClose={onClose}
      onCancel={(event) => { if (isSaving) event.preventDefault(); }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[672px] overflow-auto rounded-2xl bg-white text-[#191C21] backdrop:bg-slate-900/55"
    >
      <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 id="profile-editor-title" className="text-[17px] font-semibold">{mode === "intro" ? t("Edit intro") : t("Edit about section")}</h2>
        <button type="button" aria-label={t("Close")} disabled={isSaving} onClick={() => dialog.current?.close()} className="size-9 rounded-full text-xl text-[#525866] hover:bg-slate-100">×</button>
      </header>

      <form onSubmit={handleSubmit} aria-busy={isSaving}>
        <fieldset disabled={isSaving} className="space-y-4 px-5 py-4 text-sm font-medium">
          {mode === "intro" ? (
            <>
              <p className="font-normal text-[#525866]">{t("* Indicates required")}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label>{t("First name *")}<input name="firstName" defaultValue={profile.firstName} required className={inputClass} /></label>
                <label>{t("Last name *")}<input name="lastName" defaultValue={profile.lastName} required className={inputClass} /></label>
              </div>
              <label className="block">{t("Headline")}<input name="headline" defaultValue={profile.headline} className={inputClass} /></label>
              <label className="block">{t("Location")}<input name="location" defaultValue={profile.location} className={inputClass} /></label>
            </>
          ) : (
            <label className="block">{t("About")}<textarea name="about" rows={5} defaultValue={profile.about} className={inputClass} /></label>
          )}
          {error && <p role="alert" className="text-red-700">{t(error)}</p>}
        </fieldset>

        <footer className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4 text-sm font-semibold">
          <button type="button" onClick={() => dialog.current?.close()} disabled={isSaving} className="rounded-full border border-slate-300 px-4 py-2">{t("Cancel")}</button>
          <button type="submit" disabled={isSaving} className="rounded-full bg-[#0a66c2] px-4 py-2 text-white disabled:opacity-60">
            {isSaving ? t("Saving…") : t("Save changes")}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
