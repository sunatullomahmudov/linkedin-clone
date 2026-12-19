"use client";
import { useI18n, LanguageSwitcher } from "@/lib/i18n";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/lib/dev3-api";
import type { Preferences } from "@/lib/preferences";
import Shell, { Icon, input, panel } from "./dev3/Shell";

const notifications = [
  { key: "jobNotifications", title: "Searching for a job", detail: "Application activity and status updates.", icon: "work" },
  { key: "networkNotifications", title: "Connecting with others", detail: "Connection requests, followers, and endorsements.", icon: "group" },
  { key: "postNotifications", title: "Posting and commenting", detail: "Reactions, comments, and reposts.", icon: "chat_bubble" },
] as const;

function PreferencesPanel({ userId, showNotifications }: { userId: string; showNotifications: boolean }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const key = ["preferences", userId];
  const preferences = useQuery({ queryKey: key, queryFn: () => request<Preferences>("/preferences") });
  const save = useMutation({
    mutationFn: (changes: Partial<Preferences>) => request<Preferences>("/preferences", "PATCH", changes),
    onSuccess: (data) => client.setQueryData(key, data),
  });

  return <div className="grid items-start gap-6 lg:grid-cols-12">
    <aside className={panel + " lg:col-span-3"}>
      <h1 className="text-2xl font-semibold">{t("Settings")}</h1>
      <nav aria-label={t("Settings sections")} className="mt-4 space-y-1">
        <Link href="/settings" aria-current={!showNotifications ? "page" : undefined} className="block rounded-lg p-2 hover:bg-[#F8FAFC] aria-[current=page]:bg-[#EBF3FC]">{t("Account preferences")}</Link>
        <Link href="/settings?tab=notifications" aria-current={showNotifications ? "page" : undefined} className="block rounded-lg p-2 hover:bg-[#F8FAFC] aria-[current=page]:bg-[#EBF3FC]">{t("Notifications")}</Link>
      </nav>
    </aside>
    <div className="min-w-0 space-y-4 lg:col-span-9">
      {preferences.isLoading && <p role="status">{t("Loading preferences…")}</p>}
      {(preferences.error || save.error) && <p role="alert" className="text-red-700">{t((save.error ?? preferences.error)?.message)}</p>}
      {save.isSuccess && <p role="status" className="sr-only">{t("Preferences saved.")}</p>}
      {showNotifications ? <section className={panel}>
        <h2 className="text-xl font-semibold">{t("Notification preferences")}</h2>
        {preferences.data && <ul className="mt-4 divide-y divide-[#E2E6EC]">
          {notifications.map(({ key: field, title, detail, icon }) => <li key={field}>
            <label className="flex items-center gap-3 py-4">
              <Icon name={icon} size={22} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{t(title)}</span>
                <span className="block text-sm text-[#525866]">{t(detail)}</span>
              </span>
              <input type="checkbox" role="switch" aria-label={t(title)} checked={preferences.data[field]} disabled={save.isPending}
                onChange={(event) => save.mutate({ [field]: event.target.checked })}
                className="peer sr-only" />
              <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-slate-400 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white peer-checked:bg-[#0A66C2] peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0A66C2]" />
            </label>
          </li>)}
        </ul>}
      </section> : <>
        <section className={panel}>
          <h2 className="text-xl font-semibold">{t("Profile information")}</h2>
          <Link href={`/profile/${encodeURIComponent(userId)}`} className="mt-3 block rounded-lg py-2 font-medium text-[#0A66C2] hover:underline">{t("Name, location, and headline")}</Link>
        </section>
        <section className={panel}>
          <h2 className="text-xl font-semibold">{t("General preferences")}</h2>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="font-medium">{t("Interface language")}</span><LanguageSwitcher /></div>
          {preferences.data && <label className="mt-4 flex flex-wrap items-center justify-between gap-3 font-medium">{t("Feed preferences")}<select value={preferences.data.feed} disabled={save.isPending} className={input + " sm:max-w-64"}
              onChange={(event) => save.mutate({ feed: event.target.value === "network" ? "network" : "all" })}>
              <option value="all">{t("All posts")}</option><option value="network">{t("Connections and follows")}</option>
            </select>
          </label>}
        </section>
      </>}
    </div>
  </div>;
}

export default function Settings({ showNotifications }: { showNotifications: boolean }) {
  return <Shell>{(user) => <PreferencesPanel userId={user.id} showNotifications={showNotifications} />}</Shell>;
}
