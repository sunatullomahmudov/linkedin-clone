"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@/lib/api";
import { request } from "@/lib/dev3-api";
import Shell, { Avatar, panel, secondary } from "@/components/dev3/Shell";
import PostComposer from "./PostComposer";
import PostCard from "./PostCard";
import type { Post, PostPage } from "./types";

type Mode = "feed" | "saved" | "hashtag" | "post";
type Props = { mode: Mode; value?: string };

function FeedContent({ user, mode, value }: Props & { user: User }) {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const detail = mode === "post";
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
    <div className="grid items-start gap-5 md:grid-cols-[220px_minmax(0,650px)]">
      <aside className={panel + " flex flex-wrap items-center gap-3 md:flex-col md:items-start"}>
        <Link href={`/profile/${user.id}`} className="flex items-center gap-2 font-semibold"><Avatar person={user} size={36} />{user.firstName} {user.lastName}</Link>
        <Link href="/feed" className="font-medium text-[#0A66C2]">Feed</Link>
        <Link href="/saved" className="font-medium text-[#0A66C2]">Saved posts</Link>
      </aside>
      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="break-all text-2xl font-semibold">{heading}</h1>
          {mode === "feed" && <label className="flex items-center gap-2 text-sm">Show
            <select value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }} className="rounded-full border border-[#E2E6EC] bg-white px-3 py-2">
              <option value="all">All posts</option>
              <option value="network">Connections and follows</option>
            </select>
          </label>}
        </div>
        {mode === "feed" && <PostComposer onSave={addPost} />}
        {isLoading && <div role="status" className={panel + " animate-pulse"}>Loading posts…</div>}
        {error && <p role="alert" className="text-red-700">{error.message}</p>}
        {data?.posts.length === 0 && <p className={panel}>{mode === "saved" ? "No saved posts yet." : "No posts to show."}</p>}
        {data?.posts.map((post) => <PostCard key={post.id} post={post} userId={user.id} onChange={updatePost} onRemove={removePost} onCreate={addPost} expanded={detail} />)}
        {!detail && (page > 1 || data?.hasMore) && <nav aria-label="Feed pages" className="flex flex-wrap items-center gap-2">
          <button type="button" className={secondary} disabled={page === 1 || isLoading} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page}</span>
          <button type="button" className={secondary} disabled={!data?.hasMore || isLoading} onClick={() => setPage(page + 1)}>Next</button>
        </nav>}
      </section>
    </div>
  );
}

export default function FeedPage(props: Props) {
  return <Shell>{(user) => <FeedContent {...props} user={user} />}</Shell>;
}
