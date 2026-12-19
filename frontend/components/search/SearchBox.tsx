"use client";
import { useI18n } from "@/lib/i18n";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders } from "@/lib/session";
import { resultHref, type SearchResult } from "./searchResults";

export default function SearchBox({ token, initialQuery = "" }: { token: string; initialQuery?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchResult[]>([]);

  useEffect(() => {
    if (!isOpen || !query.trim()) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      apiRequest<SearchResult[]>(`/search?q=${encodeURIComponent(query.trim())}&limit=5`, {
        headers: authHeaders(token),
        signal: controller.signal,
      }).then((results) => {
        if (!controller.signal.aborted) setSuggestions(results);
      }).catch(() => {
        if (!controller.signal.aborted) setSuggestions([]);
      });
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, token, isOpen]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsOpen(false);
    const value = query.trim();
    router.push(value ? `/search?q=${encodeURIComponent(value)}` : "/search");
  }

  return (
    <form className="relative min-w-0 flex-1" role="search" onSubmit={submit} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
    }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#525866]">
        <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" />
      </svg>
      <input
        type="search"
        aria-label={t("Search LinkedIn")}
        placeholder={t("Search people, jobs, posts...")}
        value={query}
        onChange={(event) => { setQuery(event.target.value); setSuggestions([]); }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={(event) => { if (event.key === "Escape") setIsOpen(false); }}
        className="w-full rounded-full border border-transparent bg-[#EFF2F6] py-2 pr-4 pl-10 text-sm outline-none focus:border-[#0A66C2] focus:bg-white"
      />
      {isOpen && query.trim() && suggestions.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 rounded-xl border border-slate-200 bg-white py-1 shadow-sm">
          {suggestions.map((result) => (
            <li key={`${result.type}-${result.id}`}>
              <Link href={resultHref(result) ?? `/search?q=${encodeURIComponent(query.trim())}&type=${result.type}`} onClick={() => setIsOpen(false)} className="block truncate px-3 py-2 text-sm hover:bg-slate-100">
                {result.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
