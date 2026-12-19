"use client";
import { useI18n } from "@/lib/i18n";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText } from "@/lib/session";

export type HistoryEntry = {
  id: string;
  title?: string;
  company?: string;
  school?: string;
  degree?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
};

type Section = "experience" | "education";
const card = "rounded-2xl border border-slate-200 bg-white p-4 sm:p-6";
const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2";

export default function ProfileHistory({ token, section, items, isOwner, onChange }: {
  token: string;
  section: Section;
  items: HistoryEntry[];
  isOwner: boolean;
  onChange: (items: HistoryEntry[]) => void;
}) {
  const { t } = useI18n();
  const isExperience = section === "experience";
  const title = isExperience ? "Experience" : "Education";
  const dialog = useRef<HTMLDialogElement>(null);
  const [edit, setEdit] = useState<HistoryEntry | "new" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const entry = edit && edit !== "new" ? edit : undefined;
  const path = `/users/me/${section}`;

  useEffect(() => {
    if (edit) dialog.current?.showModal();
  }, [edit]);

  async function change(path: string, method: string, body?: string) {
    setBusy(true);
    setError("");
    try {
      onChange(await apiRequest<HistoryEntry[]>(path, {
        method, body, headers: { ...authHeaders(token), "Content-Type": "application/json" },
      }));
      dialog.current?.close();
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    void change(entry ? `${path}/${entry.id}` : path, entry ? "PUT" : "POST", JSON.stringify(data));
  }

  if (!isOwner && !items.length) return null;

  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold">{t(title)}</h2>
        {isOwner && <button type="button" onClick={() => { setError(""); setEdit("new"); }} className="text-sm font-semibold text-[#0a66c2]">{t("Add") + " "}{t(section)}
        </button>}
      </div>
      {!items.length && <p className="mt-2 text-sm text-[#525866]">{t("No") + " "}{t(section)}{" " + t("added.")}</p>}
      {error && !edit && <p role="alert" className="mt-2 text-sm text-red-700">{t(error)}</p>}
      <ul className="divide-y divide-slate-100">
        {items.map((item) => <li key={item.id} className="py-3">
          <p className="break-words font-semibold">{isExperience ? item.title : item.school}</p>
          <p className="break-words text-sm">{isExperience ? item.company : item.degree}</p>
          {(item.startDate || item.endDate) && <p className="text-sm text-[#525866]">{[item.startDate, item.endDate].filter(Boolean).join(" – ")}</p>}
          {item.description && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{item.description}</p>}
          {isOwner && <div className="mt-2 flex gap-4 text-sm">
            {isExperience && <button type="button" disabled={busy} onClick={() => { setError(""); setEdit(item); }} className="font-semibold text-[#0a66c2]">{t("Edit experience")}</button>}
            <button type="button" disabled={busy} onClick={() => void change(`${path}/${item.id}`, "DELETE")} className="text-[#525866]">{t("Remove") + " "}{t(section)}</button>
          </div>}
        </li>)}
      </ul>
      {edit && <dialog ref={dialog} onClose={() => setEdit(null)} onCancel={(event) => { if (busy) event.preventDefault(); }} aria-labelledby={`${section}-dialog`}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[672px] overflow-auto rounded-2xl bg-white p-5 backdrop:bg-slate-900/55">
        <h2 id={`${section}-dialog`} className="text-[17px] font-semibold">{entry ? t("Edit") : t("Add")} {t(section)}</h2>
        <form onSubmit={submit} className="mt-4 space-y-4 text-sm">
          {isExperience ? <>
            <label className="block">{t("Title")}<input name="title" defaultValue={entry?.title} required className={inputClass} /></label>
            <label className="block">{t("Company")}<input name="company" defaultValue={entry?.company} required className={inputClass} /></label>
            <label className="block">{t("Description")}<textarea name="description" defaultValue={entry?.description} className={inputClass} /></label>
          </> : <>
            <label className="block">{t("School")}<input name="school" required className={inputClass} /></label>
            <label className="block">{t("Degree")}<input name="degree" className={inputClass} /></label>
          </>}
          <div className="grid gap-3 sm:grid-cols-2">
            <label>{t("Start date")}<input type="month" name="startDate" defaultValue={entry?.startDate} className={inputClass} /></label>
            <label>{t("End date")}<input type="month" name="endDate" defaultValue={entry?.endDate} className={inputClass} /></label>
          </div>
          {error && <p role="alert" className="text-red-700">{t(error)}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" disabled={busy} onClick={() => dialog.current?.close()} className="rounded-full border border-slate-300 px-4 py-2">{t("Cancel")}</button>
            <button type="submit" disabled={busy} className="rounded-full bg-[#0a66c2] px-4 py-2 font-semibold text-white disabled:opacity-50">{t("Save changes")}</button>
          </div>
        </form>
      </dialog>}
    </section>
  );
}
