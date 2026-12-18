"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { request } from "@/lib/dev3-api";
import type { PersonSummary } from "@/components/network/Person";
import Shell, { Avatar, panel, secondary } from "@/components/dev3/Shell";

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
};

function noticePath(item: Notice) {
  const id = encodeURIComponent(item.entityId);
  if (["reaction", "comment", "repost"].includes(item.type)) return `/posts/${id}`;
  if (item.type === "connection_request") return "/network#invitations";
  if (item.type === "connection_accepted") return "/network#connections";
  if (item.type === "company_follow") return `/companies/${id}`;
  if (item.type === "application") return `/jobs/${id}/applications`;
  if (item.type === "application_status") return "/jobs/applications";
  return `/profile/${id}`;
}

function Notices({ userId }: { userId: string }) {
  const client = useQueryClient();
  const router = useRouter();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const key = ["notifications", userId];
  const { data, isLoading, error } = useQuery({ queryKey: key, queryFn: () => request<NotificationList>("/notifications") });
  const items = data?.items.filter((item) => !onlyUnread || !item.read) ?? [];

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
    <section className={panel + " mx-auto max-w-[760px] space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Notifications</h1>
        <button type="button" className={secondary} disabled={busy || !data?.unread} onClick={() => void mark()}>Mark all as read</button>
      </div>
      <div className="flex gap-2">
        <button type="button" className={secondary} aria-pressed={!onlyUnread} onClick={() => setOnlyUnread(false)}>All</button>
        <button type="button" className={secondary} aria-pressed={onlyUnread} onClick={() => setOnlyUnread(true)}>Unread ({data?.unread ?? 0})</button>
      </div>
      {isLoading && <p role="status">Loading notifications…</p>}
      {(error || failure) && <p role="alert" className="text-red-700">{failure || error?.message}</p>}
      {data && !items.length && <p className="py-4 text-[#525866]">{onlyUnread ? "No unread notifications." : "No notifications yet."}</p>}
      <ul className="divide-y divide-[#E2E6EC]">
        {items.map((item) => (
          <li key={item.id} className={"py-2 " + (item.read ? "" : "bg-[#EBF3FC]")}>
            <Link href={noticePath(item)} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-[#F8FAFC]" onClick={(event) => {
              if (item.read || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              if (!busy) void mark(item.id).then((updated) => { if (updated) router.push(noticePath(item)); });
            }}>
              {item.actor && <Avatar person={item.actor} size={40} />}
              <span className="min-w-0 break-words">
                <strong>{item.actor ? `${item.actor.firstName} ${item.actor.lastName}` : "Someone"}</strong>{" "}
                {labels[item.type] ?? "sent an update."}
                <time className="mt-1 block text-sm text-[#525866]" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString()}</time>
              </span>
              {!item.read && <span className="ml-auto size-2 shrink-0 rounded-full bg-[#0A66C2]" aria-label="Unread" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function NotificationsPage() {
  return <Shell>{(user) => <Notices userId={user.id} />}</Shell>;
}
