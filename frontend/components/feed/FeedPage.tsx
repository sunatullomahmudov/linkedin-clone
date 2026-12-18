"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@/lib/api";
import { request } from "@/lib/dev3-api";
import Shell, { Avatar, Icon, panel, secondary } from "@/components/dev3/Shell";
import Person, { imageUrl, type PersonSummary } from "@/components/network/Person";
import PostComposer from "./PostComposer";
import PostCard from "./PostCard";
import type { Post, PostPage } from "./types";
import type { Preferences } from "@/lib/preferences";

type Mode = "feed" | "saved" | "hashtag" | "post";
type Props = { mode: Mode; value?: string; openComposer?: boolean };

const news = [
  ["Enterprise AI hiring rebounds 28%", "2h ago · 14,820 readers"],
  ["SaaS pricing shifts to usage-based", "4h ago · 9,340 readers"],
  ["Remote-first hubs expand in Europe", "6h ago · 7,190 readers"],
  ["Design systems cut dev cycles", "1d ago · 5,610 readers"],
];

function FeedNews({ className }: { className: string }) {
  return (
    <section className={panel + " " + className}>
      <h2 className="text-[17px] font-semibold">LinkedIn News</h2>
      <ul className="mt-3 space-y-3">
        {news.map(([title, metadata], index) => (
          <li key={title} className={index > 1 ? "hidden lg:block" : undefined}>
            <p className="font-semibold">{title}</p>
            <p className="text-[13px] text-[#525866]">{metadata}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FeedContent({ user, mode, value, openComposer = false }: Props & { user: User }) {
  const client = useQueryClient();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [selectedFilter, setFilter] = useState<string>();
  const composer = useRef<HTMLDialogElement>(null);
  const [compose, setCompose] = useState(openComposer);
  useEffect(() => {
    if (compose && !composer.current?.open) composer.current?.showModal();
  }, [compose]);
  const detail = mode === "post";
  const preferences = useQuery({
    queryKey: ["preferences", user.id],
    queryFn: () => request<Preferences>("/preferences"),
    enabled: mode === "feed",
  });
  const filter = selectedFilter ?? preferences.data?.feed ?? "all";
  const params = new URLSearchParams({ page: String(page), filter });
  if (mode === "saved") params.set("saved", "true");
  if (mode === "hashtag" && value) params.set("hashtag", value);
  const path = detail ? `/posts/${encodeURIComponent(value ?? "")}` : `/posts?${params}`;
  const key = ["posts", user.id, path];
  const { data, error, isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => detail
      ? { posts: [await request<Post>(path)], hasMore: false, page: 1 }
      : request<PostPage>(path),
  });
  const { data: suggestions } = useQuery({
    queryKey: ["feed-suggestions", user.id],
    queryFn: () => request<PersonSummary[]>("/users/suggestions"),
    enabled: mode === "feed",
  });
  const heading = mode === "saved" ? "Saved posts" : mode === "hashtag" ? `#${value}` : detail ? "Post" : "Feed";

  function updatePost(post: Post) {
    client.setQueryData<PostPage>(key, (current) => {
      if (!current) return current;
      const posts = mode === "saved" && !post.isSaved
        ? current.posts.filter((item) => item.id !== post.id)
        : current.posts.map((item) => item.id === post.id ? post : item);
      return { ...current, posts };
    });
    void client.invalidateQueries({ queryKey: ["posts", user.id] });
  }

  function addPost() {
    if (mode === "feed") setPage(1);
    void client.invalidateQueries({ queryKey: ["posts", user.id] });
  }

  function removePost(id: string) {
    client.setQueryData<PostPage>(key, (current) => current && { ...current, posts: current.posts.filter((item) => item.id !== id) });
    void client.invalidateQueries({ queryKey: ["posts", user.id] });
  }

  return (
    <div className="grid items-start gap-4 md:grid-cols-12 lg:gap-6">
      <aside className={`space-y-4 md:col-span-4 lg:sticky lg:top-20 lg:col-span-3 ${mode === "feed" ? "hidden md:block" : ""}`}>
        <div className="overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-sm">
          {mode === "feed" && <div className="relative h-20 bg-[#EBF3FC]">
            <Image src={user.coverUrl ? imageUrl(user.coverUrl) : "/dev3/company-cover.png"} fill alt="" unoptimized={Boolean(user.coverUrl)} sizes="280px" className="object-cover" />
          </div>}
          {mode === "feed" && <Link href={`/profile/${user.id}`} className="relative -mt-8 flex flex-col items-start gap-2 p-4 font-semibold hover:underline">
            <span className="rounded-full border-2 border-white"><Avatar person={user} size={64} /></span>
            <span className="text-[17px]">{user.firstName} {user.lastName}</span>
            {user.headline && <span className="text-[13px] font-normal text-[#525866]">{user.headline}</span>}
          </Link>}
          <nav aria-label="Feed navigation" className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[#E2E6EC] p-4 text-sm font-medium md:flex-col">
            {mode === "saved" && <h1 className="text-[17px] font-semibold">My items</h1>}
            <Link href="/saved" className="flex items-center gap-2 hover:text-[#0A66C2]"><Icon name="bookmark" size={16} /> {mode === "saved" ? "Saved posts" : "Saved items"}</Link>
            {mode === "feed" && <>
              <Link href="/groups" className="flex items-center gap-2 hover:text-[#0A66C2]"><Icon name="group" size={16} /> Groups</Link>
              <Link href="/events" className="flex items-center gap-2 hover:text-[#0A66C2]"><Icon name="event" size={16} /> Events</Link>
            </>}
            {mode === "saved" && <Link href="/jobs/saved" className="flex items-center gap-2 hover:text-[#0A66C2]"><Icon name="work" size={16} /> Saved jobs</Link>}
            {mode !== "feed" && <Link href="/feed" className="flex items-center gap-2 hover:text-[#0A66C2]"><Icon name="arrow_back" size={16} /> Back to feed</Link>}
          </nav>
        </div>
        {mode === "feed" && <FeedNews className="hidden md:block lg:hidden" />}
      </aside>
      <section className={`min-w-0 space-y-4 md:col-span-8 ${mode === "feed" ? "lg:col-span-6" : "lg:col-span-9"}`}>
        {mode === "feed" && <>
          <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <Avatar person={user} size={44} />
              <button type="button" className="flex-1 rounded-full border border-[#E2E6EC] px-4 py-2.5 text-left font-medium text-[#525866] hover:bg-[#F8FAFC]" onClick={() => setCompose(true)}>Start a post<span className="hidden lg:inline">, share an insight</span>...</button>
              <button type="button" aria-label="Add media" onClick={() => setCompose(true)} className="p-2 text-[#0A66C2] sm:hidden"><Icon name="image" size={22} /></button>
            </div>
            <button type="button" onClick={() => setCompose(true)} className="mt-2 hidden items-center gap-2 rounded-lg px-3 py-2 font-medium text-[#525866] hover:bg-[#F8FAFC] sm:inline-flex">
              <span className="text-[#0A66C2]"><Icon name="image" size={22} /></span> Media
            </button>
          </div>
          <dialog ref={composer} aria-label="Create a post" onClose={() => {
            setCompose(false);
            if (openComposer) router.replace("/feed", { scroll: false });
          }} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[560px] overflow-auto rounded-2xl bg-transparent text-inherit backdrop:bg-slate-900/55">
            {compose && <PostComposer user={user} onCancel={() => composer.current?.close()} onSave={() => {
              addPost();
              composer.current?.close();
            }} />}
          </dialog>
        </>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className={mode === "feed" || mode === "saved" ? "sr-only" : "break-all text-2xl font-semibold"}>{heading}</h1>
          {mode === "saved" && <h2 className="text-[17px] font-semibold">Saved posts</h2>}
          {mode === "feed" && <label className="flex items-center gap-2 text-sm">Show
            <select value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }} className="rounded-full border border-[#E2E6EC] bg-white px-3 py-2">
              <option value="all">All posts</option>
              <option value="network">Connections and follows</option>
            </select>
          </label>}
        </div>
        {isLoading && <div role="status" className={panel + " animate-pulse"}>Loading posts…</div>}
        {error && <p role="alert" className="text-red-700">{error.message}</p>}
        {data?.posts.length === 0 && <p className={panel}>{mode === "saved" ? "No saved posts yet." : "No posts to show."}</p>}
        {data?.posts.map((post) => <PostCard key={post.id} post={post} userId={user.id} onChange={updatePost} onRemove={removePost} onCreate={addPost} expanded={detail} />)}
        {mode === "feed" && <FeedNews className="md:hidden" />}
        {!detail && (page > 1 || data?.hasMore) && <nav aria-label="Feed pages" className="flex flex-wrap items-center gap-2">
          <button type="button" className={secondary} disabled={page === 1 || isLoading} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page}</span>
          <button type="button" className={secondary} disabled={!data?.hasMore || isLoading} onClick={() => setPage(page + 1)}>Next</button>
        </nav>}
      </section>
      {mode === "feed" && <aside className="hidden space-y-4 lg:sticky lg:top-20 lg:col-span-3 lg:block">
        <FeedNews className="" />
        <section className={panel + " space-y-3"}>
          <h2 className="text-[17px] font-semibold">Recommended for you</h2>
          {suggestions && <ul className="space-y-3">
            {suggestions.slice(0, 2).map((person) => <li key={person.id}><Person person={person} /></li>)}
          </ul>}
          <Link href="/network" className="inline-block font-semibold text-[#0A66C2] hover:underline">View all recommendations</Link>
        </section>
      </aside>}
    </div>
  );
}

export default function FeedPage(props: Props) {
  return <Shell>{(user) => <FeedContent {...props} user={user} />}</Shell>;
}
