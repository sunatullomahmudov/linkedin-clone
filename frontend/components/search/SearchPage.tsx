"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText, useSession } from "@/lib/session";
import MemberHeader from "@/components/MemberHeader";
import FollowButton from "@/components/network/FollowButton";
import { resultHref, searchTabs, type SearchResult, type SearchType } from "./searchResults";

export default function SearchPage({ query, type }: { query: string; type: SearchType }) {
  const { session, error: sessionError } = useSession();
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [error, setError] = useState("");
  const token = session?.token;

  useEffect(() => {
    if (!token || !query) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ q: query, type });
    apiRequest<SearchResult[]>(`/search?${params}`, {
      headers: authHeaders(token),
      signal: controller.signal,
    }).then((data) => {
      if (!controller.signal.aborted) setResults(data);
    }).catch((error) => {
      if (!controller.signal.aborted) setError(errorText(error));
    });
    return () => controller.abort();
  }, [query, token, type]);

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-[#191c21]">
      {session && <MemberHeader token={session.token} userId={session.user.id} query={query} />}
      <main className="mx-auto max-w-[1200px] px-4 py-6">
        <div className="max-w-[760px] rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <h1 className="text-xl font-semibold">Search results</h1>
          <nav aria-label="Search filters" className="mt-4 flex flex-wrap gap-2">
            {searchTabs.map((tab) => (
              <Link key={tab.type} aria-current={tab.type === type ? "page" : undefined} href={`/search?q=${encodeURIComponent(query)}&type=${tab.type}`}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium ${tab.type === type ? "border-[#0a66c2] bg-[#0a66c2] text-white" : "border-slate-200"}`}>
                {tab.label}
              </Link>
            ))}
          </nav>

          {(sessionError || error) && <p role="alert" className="mt-4 text-red-700">{sessionError || error}</p>}
          {!query && <p className="mt-4 text-sm text-[#525866]">Enter a search term.</p>}
          {query && !results && !error && !sessionError && <p role="status" className="mt-4">Searching…</p>}
          {results?.length === 0 && <p className="mt-4 text-sm text-[#525866]">No matching results.</p>}
          {results && <ul className="mt-4 divide-y divide-slate-200">
            {results.map((result) => {
              const href = resultHref(result);
              return (
                <li key={result.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                  <div className="min-w-0 max-w-full break-words">
                    {href ? <Link href={href} className="font-semibold hover:underline">{result.title}</Link> : <p className="font-semibold">{result.title}</p>}
                    {result.subtitle && <p className="mt-1 text-sm text-[#525866]">{result.subtitle}</p>}
                  </div>
                  {result.type === "companies" && token && <FollowButton token={token} type="company" id={result.id} />}
                </li>
              );
            })}
          </ul>}
        </div>
      </main>
    </div>
  );
}
