"use client";
import { useI18n } from "@/lib/i18n";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { request } from "@/lib/dev3-api";
import type { PersonSummary } from "@/components/network/Person";
import Shell, { Avatar, panel } from "@/components/dev3/Shell";

type Notice = {
  id: string;
  type: string;
  read: boolean;
  actor: PersonSummary | null;
  fromUserId: string;
  entityId: string;
  createdAt: string;
};

export type NotificationList = { items: Notice[]; unread: number };

const filters = {
  All: [],
  Unread: [],
  "My posts": ["reaction", "comment", "repost"],
  Mentions: ["mention"],
  Jobs: ["application", "application_status"],
};
type Filter = keyof typeof filters;

const labels: Record<string, string> = {
  reaction: "reacted to your post.",
  comment: "commented on a post.",
  repost: "reposted your post.",
  connection_request: "sent you an invitation.",
  connection_accepted: "accepted your invitation.",
  follow: "started following you.",
  company_follow: "followed your company.",
  endorsement: "endorsed your skill.",
  application: "applied for your job.",
  application_status: "updated your application.",
  mention: "mentioned you in a comment.",
};

function noticePath(item: Notice) {
  const id = encodeURIComponent(item.entityId);
  if (["reaction", "comment", "repost", "mention"].includes(item.type)) return `/posts/${id}`;
  if (item.type === "connection_request") return "/network#invitations";
  if (item.type === "connection_accepted") return "/network#connections";
  if (item.type === "company_follow") return `/companies/${id}`;
  if (item.type === "application") return `/jobs/${id}/applications`;
  if (item.type === "application_status") return "/jobs/applications";
  return `/profile/${id}`;
}

function Notices({ userId }: { userId: string }) {
  const { t, locale } = useI18n();
  const client = useQueryClient();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("All");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const key = ["notifications", userId];
  const { data, isLoading, error } = useQuery({ queryKey: key, queryFn: () => request<NotificationList>("/notifications") });
  const items = data?.items.filter((item) => {
    if (filter === "All") return true;
    if (filter === "Unread") return !item.read;
    return filters[filter].includes(item.type);
  }) ?? [];

  async function mark(id?: string) {
    setBusy(true);
    setFailure("");
    try {
      await request<void>(id ? `/notifications/${id}/read` : "/notifications/read-all", "PATCH");
      await client.invalidateQueries({ queryKey: key });
      return true;
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Could not update notifications.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <aside className={panel + " hidden lg:sticky lg:top-20 lg:col-span-3 lg:block"}>
        <h2 className="font-semibold">{t("Manage your notifications")}</h2>
        {data && <p className="mt-2 text-[13px] leading-[18px] text-[#525866]">{t("You have") + " "}{data.unread}{" " + t("unread") + " "}{data.unread === 1 ? t("alert") : t("alerts")}{" " + t("across posts, jobs, and network activity.")}</p>}
        <Link href="/settings?tab=notifications" className="mt-2 inline-block font-semibold text-[#0A66C2] hover:underline">{t("View settings")}</Link>
      </aside>
      <section className="min-w-0 space-y-4 lg:col-span-6">
        <h1 className="text-2xl font-semibold lg:sr-only">{t("Notifications")}</h1>
        <Link href="/settings?tab=notifications" className="inline-block font-semibold text-[#0A66C2] hover:underline lg:hidden">{t("View settings")}</Link>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2E6EC] bg-white p-4 shadow-sm">
          <div aria-label={t("Notification filters")} role="group" className="flex flex-wrap gap-1">
            {(Object.keys(filters) as Filter[]).map((name) => (
              <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}
                className="rounded-full border border-[#E2E6EC] px-3.5 py-1.5 text-[13px] font-semibold hover:bg-[#F8FAFC] aria-pressed:border-[#0A66C2] aria-pressed:bg-[#0A66C2] aria-pressed:text-white">
                {t(name)}{name === "Unread" && ` (${data?.unread ?? 0})`}
              </button>
            ))}
          </div>
          <button type="button" className="shrink-0 text-xs font-semibold text-[#0A66C2] hover:underline disabled:opacity-50" disabled={busy || !data?.unread} onClick={() => void mark()}>{t("Mark all read")}</button>
        </div>
        {isLoading && <p role="status">{t("Loading notifications…")}</p>}
        {(error || failure) && <p role="alert" className="text-red-700">{t(failure || error?.message)}</p>}
        {data && !items.length && <p className={panel + " text-[#525866]"}>{filter === "All" ? t("No notifications yet.") : t("No notifications match this filter.")}</p>}
        {items.length > 0 && <ul className="divide-y divide-[#E2E6EC] overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-sm">
          {items.map((item) => (
            <li key={item.id} className={item.read ? "hover:bg-[#F8FAFC]" : "bg-[#EBF3FC]"}>
              <Link href={noticePath(item)} className="flex items-start gap-3 px-3 py-4 sm:gap-4 sm:px-5" onClick={(event) => {
                if (item.read || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                if (!busy) void mark(item.id).then((updated) => { if (updated) router.push(noticePath(item)); });
              }}>
                <span className={`mt-4 size-2.5 shrink-0 rounded-full ${item.read ? "" : "bg-[#0A66C2]"}`} aria-label={item.read ? undefined : t("Unread")} />
                {item.actor && <Avatar person={item.actor} size={48} />}
                <span className="min-w-0 flex-1 break-words text-pretty">
                  <strong className="font-semibold">{item.actor ? `${item.actor.firstName} ${item.actor.lastName}` : t("Someone")}</strong>{" "}
                  {t(labels[item.type] ?? "sent an update.")}
                  <time className="mt-1 block text-[13px] text-[#525866] tabular-nums" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString(locale)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>}
      </section>
      {data && <aside className={panel + " hidden lg:sticky lg:top-20 lg:col-span-3 lg:block"}>
        <h2 className="font-semibold">{t("Notifications by category")}</h2>
        <dl className="mt-2 space-y-2 text-sm text-[#525866]">
          {(["My posts", "Mentions", "Jobs"] as const).map((name) => (
            <div key={name} className="flex justify-between gap-2 border-b border-[#E2E6EC] py-1.5 last:border-0">
              <dt>{t(name)}</dt><dd>{data.items.filter((item) => filters[name].includes(item.type)).length}</dd>
            </div>
          ))}
        </dl>
      </aside>}
    </div>
  );
}

export default function NotificationsPage() {
  return <Shell>{(user) => <Notices userId={user.id} />}</Shell>;
}
