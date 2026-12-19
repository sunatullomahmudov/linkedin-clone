"use client";
import { useI18n } from "@/lib/i18n";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText } from "@/lib/session";
import Person, { type PersonSummary } from "@/components/network/Person";

type Views = { count: number; recent: (PersonSummary & { viewedAt: string })[] };
type Post = { id: string; text?: string; content?: string; createdAt?: string };

export default function ProfileActivity({ id, token, isOwner }: { id: string; token: string; isOwner: boolean }) {
  const { t } = useI18n();
  const [views, setViews] = useState<Views | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const options = { headers: authHeaders(token), signal: controller.signal };
    function report(error: unknown) {
      if (!controller.signal.aborted) setError(errorText(error));
    }

    apiRequest<Post[]>(`/users/${encodeURIComponent(id)}/posts`, options).then((items) => {
      if (!controller.signal.aborted) setPosts(items);
    }).catch(report);
    if (isOwner) {
      apiRequest<Views>("/users/me/views", options).then((data) => {
        if (!controller.signal.aborted) setViews(data);
      }).catch(report);
    }
    return () => controller.abort();
  }, [id, token, isOwner]);

  return (
    <>
      {error && <p role="alert" className="text-sm text-red-700">{t(error)}</p>}
      {views && <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 className="text-[17px] font-semibold">{t("Analytics")}</h2>
        <p className="mt-1 text-sm text-[#525866]">{t("Private to you")}</p>
        <details className="mt-3">
          <summary className="cursor-pointer font-medium">{views.count}{" " + t("profile") + " "}{views.count === 1 ? t("viewer") : t("viewers")}</summary>
          <ul className="mt-3 space-y-3">{views.recent.map((viewer) => <li key={viewer.id}><Person person={viewer} /></li>)}</ul>
        </details>
      </section>}
      <section id="activity" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 className="text-[17px] font-semibold">{t("Activity")}</h2>
        {!posts && !error && <p role="status" className="mt-2 text-sm">{t("Loading activity…")}</p>}
        {posts?.length === 0 && <p className="mt-2 text-sm text-[#525866]">{t("No posts yet.")}</p>}
        {posts && <ul className="divide-y divide-slate-100">
          {posts.map((post) => <li key={post.id} className="whitespace-pre-wrap break-words py-3 text-sm"><Link href={`/posts/${encodeURIComponent(post.id)}`} className="hover:underline">{post.text || post.content || t("Open post")}</Link></li>)}
        </ul>}
      </section>
    </>
  );
}
