"use client";
import { useI18n } from "@/lib/i18n";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@/lib/api";
import { request } from "@/lib/dev3-api";
import Shell, { Icon, button, panel, secondary } from "./dev3/Shell";
import PostCard from "./feed/PostCard";
import PostComposer from "./feed/PostComposer";
import type { Post, PostPage } from "./feed/types";

type Mode = "groups" | "events";
type Entry = {
  id: string;
  title: string;
  description: string;
  joined: boolean;
  memberCount: number;
  location?: string;
  host?: string;
};

function GroupFeed({ group, user }: { group: Entry; user: User }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const [writing, setWriting] = useState(false);
  const [page, setPage] = useState(1);
  const key = ["group-posts", group.id, user.id, page];
  const posts = useQuery({ queryKey: key, queryFn: () => request<PostPage>(`/posts?groupId=${encodeURIComponent(group.id)}&page=${page}`) });

  function refresh() {
    void client.invalidateQueries({ queryKey: ["group-posts", group.id] });
  }

  function update(post: Post) {
    client.setQueryData<PostPage>(key, (current) => current && {
      ...current, posts: current.posts.map((item) => item.id === post.id ? post : item),
    });
    refresh();
  }

  return <section className="space-y-4" aria-label={t("Group feed")}>
    {group.joined && (writing ? <PostComposer user={user} groupId={group.id} onCancel={() => setWriting(false)} onSave={() => {
      setWriting(false);
      setPage(1);
      refresh();
    }} /> : <div className={panel}>
      <button type="button" className="w-full rounded-full border border-[#E2E6EC] px-4 py-2.5 text-left font-medium hover:bg-[#F8FAFC]" onClick={() => setWriting(true)}>{t("Start a post in this group")}</button>
    </div>)}
    {posts.isLoading && <p role="status">{t("Loading group posts…")}</p>}
    {posts.error && <p role="alert" className="text-red-700">{t(posts.error.message)}</p>}
    {posts.data?.posts.length === 0 && <p className={panel}>{t("No posts in this group yet.")}</p>}
    {posts.data?.posts.map((post) => <PostCard key={post.id} post={post} userId={user.id} onChange={update} onCreate={refresh}
      onRemove={(id) => {
        client.setQueryData<PostPage>(key, (current) => current && { ...current, posts: current.posts.filter((item) => item.id !== id) });
        refresh();
      }} />)}
    {(page > 1 || posts.data?.hasMore) && <div className="flex gap-2">
      <button type="button" className={secondary} disabled={page === 1} onClick={() => setPage(page - 1)}>{t("Previous")}</button>
      <button type="button" className={secondary} disabled={!posts.data?.hasMore} onClick={() => setPage(page + 1)}>{t("Next")}</button>
    </div>}
  </section>;
}

function CommunityContent({ mode, user }: { mode: Mode; user: User }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const [selectedId, setSelectedId] = useState("");
  const key = ["community", mode, user.id];
  const catalog = useQuery({ queryKey: key, queryFn: () => request<Entry[]>(`/community/${mode}`) });
  const membership = useMutation({
    mutationFn: (entry: Entry) => request<Entry>(`/community/${mode}/${entry.id}/membership`, "PUT", { joined: !entry.joined }),
    onSuccess: (updated) => {
      client.setQueryData<Entry[]>(key, (items) => items?.map((item) => item.id === updated.id ? updated : item));
    },
  });
  const selected = catalog.data?.find((item) => item.id === selectedId) ?? catalog.data?.[0];
  const isGroup = mode === "groups";
  const label = isGroup ? "Groups" : "Events";
  if (catalog.isLoading) return <p role="status">{t("Loading") + " "}{t(label).toLowerCase()}…</p>;
  if (catalog.error) return <p role="alert">{t(catalog.error.message)}</p>;
  if (!selected) return <p>{t("No") + " "}{t(label).toLowerCase()}{" " + t("available.")}</p>;

  return <div className="grid items-start gap-6 lg:grid-cols-12">
    {isGroup && <aside className={panel + " lg:sticky lg:top-20 lg:col-span-3"}>
      <h2 className="text-[17px] font-semibold">{t("Your groups")}</h2>
      <ul className="mt-2 space-y-1">
        {catalog.data?.filter((item) => item.joined).map((item) => <li key={item.id}>
          <button type="button" onClick={() => setSelectedId(item.id)} className="w-full rounded-lg px-2 py-1 text-left hover:bg-[#F8FAFC]">{item.title}</button>
        </li>)}
      </ul>
      {!catalog.data?.some((item) => item.joined) && <p className="mt-2 text-sm text-[#525866]">{t("Join a group to see it here.")}</p>}
    </aside>}
    <div className={`min-w-0 space-y-4 ${isGroup ? "lg:col-span-6" : "lg:col-span-8"}`}>
      <article className="overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-sm">
        <div className={`relative overflow-hidden bg-[#E8EEF7] ${isGroup ? "h-32 sm:h-40" : "grid h-44 place-items-center bg-linear-to-br from-[#E8EEF7] to-[#B9D8F8] text-[#004182] sm:h-56"}`}>
          {isGroup ? <Image src="/dev3/company-cover.png" fill sizes="(max-width: 1024px) 100vw, 560px" alt="" className="object-cover" /> :
            <Icon name="event" size={64} />}
        </div>
        <div className="space-y-3 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-sm text-[#525866]">
            <Icon name={isGroup ? "group" : "event"} size={18} />
            {isGroup ? t("Public group") : selected.location}
          </div>
          <h1 className="text-2xl leading-8 font-semibold">{selected.title}</h1>
          <p className="text-sm text-[#525866]">{selected.memberCount} {isGroup ? t("members") : t("registered")}</p>
          <button type="button" className={selected.joined ? secondary : button} disabled={membership.isPending} onClick={() => membership.mutate(selected)}>
            {isGroup ? (selected.joined ? t("Leave group") : t("Join group")) : (selected.joined ? t("Cancel registration") : t("Register"))}
          </button>
          {membership.error && <p role="alert" className="text-red-700">{t(membership.error.message)}</p>}
        </div>
      </article>
      {isGroup ? <GroupFeed key={selected.id} group={selected} user={user} /> : <section className={panel}>
        <h2 className="text-[20px] font-semibold">{t("About this event")}</h2>
        <p className="mt-2">{selected.description}</p>
        {selected.joined && <p role="status" className="mt-3 font-medium text-[#057642]">{t("You’re registered for this event.")}</p>}
      </section>}
    </div>
    <aside className={panel + (isGroup ? " lg:col-span-3" : " lg:col-span-4")}>
      <h2 className="text-[17px] font-semibold">{isGroup ? t("Discover groups") : t("Hosted by")}</h2>
      {isGroup ? <ul className="mt-2 divide-y divide-[#E2E6EC]">
        {catalog.data?.map((item) => <li key={item.id} className="py-3">
          <button type="button" className="font-semibold text-[#0A66C2] hover:underline" onClick={() => setSelectedId(item.id)}>{item.title}</button>
          <p className="mt-1 text-sm text-[#525866]">{item.description}</p>
        </li>)}
      </ul> : <>
        <Link href="/groups" className="mt-2 inline-block font-semibold text-[#0A66C2] hover:underline">{selected.host}</Link>
        <h2 className="mt-5 border-t border-[#E2E6EC] pt-4 text-[17px] font-semibold">{t("Speakers")}</h2>
        <ul className="mt-3 space-y-3">
          <li className="flex items-center gap-3">
            <Image src="/dev3/event-sarah-jenkins.png" width={44} height={44} alt="" className="size-11 rounded-full object-cover" />
            <span className="font-semibold">Sarah Jenkins</span>
          </li>
          <li className="flex items-center gap-3">
            <Image src="/dev3/event-david-kim.png" width={44} height={44} alt="" className="size-11 rounded-full object-cover" />
            <span className="font-semibold">David Kim</span>
          </li>
        </ul>
      </>}
    </aside>
  </div>;
}

export default function Community({ mode }: { mode: Mode }) {
  return <Shell>{(user) => <CommunityContent mode={mode} user={user} />}</Shell>;
}
