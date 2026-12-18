"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders } from "@/lib/session";
import { resultHref, type SearchResult } from "./searchResults";

export default function SearchBox({ token, initialQuery = "" }: { token: string; initialQuery?: string }) {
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
    if (!query.trim()) return;
    setIsOpen(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <form className="relative order-last min-w-0 basis-full sm:order-none sm:max-w-80 sm:flex-1" role="search" onSubmit={submit} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
    }}>
      <input
        type="search"
        aria-label="Search LinkedIn"
        placeholder="Search"
        value={query}
        onChange={(event) => { setQuery(event.target.value); setSuggestions([]); }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={(event) => { if (event.key === "Escape") setIsOpen(false); }}
        className="w-full rounded-lg border border-slate-200 bg-[#f4f6f8] px-3 py-2 text-sm"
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
