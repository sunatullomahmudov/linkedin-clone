"use client";
import { useI18n } from "@/lib/i18n";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText } from "@/lib/session";
import type { PersonSummary } from "@/components/network/Person";

export type Skill = { name: string; endorsedBy: string[]; endorsers?: PersonSummary[] };

export default function ProfileSkills({ token, profileId, viewerId, skills, connected, onChange }: {
  token: string;
  profileId: string;
  viewerId: string;
  skills: Skill[];
  connected: boolean;
  onChange: (skills: Skill[]) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const own = profileId === viewerId;

  async function save(path: string, method: string, body?: string) {
    setBusy(true);
    setError("");
    try {
      onChange(await apiRequest<Skill[]>(path, { method, body, headers: { ...authHeaders(token), "Content-Type": "application/json" } }));
      if (body) setName("");
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save("/users/me/skills", "POST", JSON.stringify({ name }));
  }

  if (!own && !skills.length) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <h2 className="text-[17px] font-semibold">{t("Top Skills")}</h2>
      {own && <form onSubmit={add} className="mt-3 flex flex-wrap items-end gap-2 text-sm">
        <label>{t("Skill name")}<input value={name} onChange={(event) => setName(event.target.value)} required className="mt-1 block rounded-lg border border-slate-300 px-3 py-2" /></label>
        <button disabled={busy} className="rounded-full border border-[#0a66c2] px-4 py-2 font-semibold text-[#0a66c2]">{t("Add skill")}</button>
      </form>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{t(error)}</p>}
      <ul className="divide-y divide-slate-100">
        {skills.map((skill) => (
          <li key={skill.name} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{skill.name}</span>
              {own && <button disabled={busy} onClick={() => void save(`/users/me/skills/${encodeURIComponent(skill.name)}`, "DELETE")} className="text-sm text-[#525866]">{t("Remove skill")}</button>}
              {!own && connected && <button disabled={busy} onClick={() => void save(`/users/${encodeURIComponent(profileId)}/skills/${encodeURIComponent(skill.name)}/endorse`, "POST")} className="rounded-full border border-[#0a66c2] px-3 py-1 text-sm font-medium text-[#0a66c2]">
                {skill.endorsedBy.includes(viewerId) ? t("Remove endorsement") : t("Endorse")}
              </button>}
            </div>
            {skill.endorsedBy.length > 0 && <details className="mt-1 text-sm text-[#525866]">
              <summary className="cursor-pointer">{skill.endorsedBy.length} {skill.endorsedBy.length === 1 ? t("endorsement") : t("endorsements")}</summary>
              <ul className="mt-1 space-y-1">{skill.endorsers?.map((person) => <li key={person.id}><Link href={`/profile/${person.id}`} className="hover:underline">{person.firstName} {person.lastName}</Link></li>)}</ul>
            </details>}
          </li>
        ))}
      </ul>
    </section>
  );
}
