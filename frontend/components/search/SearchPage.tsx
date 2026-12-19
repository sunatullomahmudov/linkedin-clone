"use client";
import { useI18n } from "@/lib/i18n";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText, useSession } from "@/lib/session";
import MemberHeader from "@/components/MemberHeader";
import { Icon, MemberSurface } from "@/components/dev3/Shell";
import { imageUrl } from "@/components/network/Person";
import FollowButton from "@/components/network/FollowButton";
import { resultHref, searchTabs, type PeopleFilters, type SearchResult, type SearchType } from "./searchResults";

const degreeOptions = [["1", "1st degree"], ["2", "2nd degree"], ["3", "3rd+ degree"]];

export default function SearchPage({ query, type, filters }: { query: string; type: SearchType | "all"; filters: PeopleFilters }) {
  const { t } = useI18n();
  const { session, error: sessionError } = useSession();
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [error, setError] = useState("");
  const token = session?.token;
  const hasFilters = Boolean(type === "people" && (filters.degrees.length || filters.location || filters.company));
  const shouldSearch = Boolean(query || hasFilters);

  useEffect(() => {
    if (!token || !shouldSearch) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ q: query });
    if (type !== "all") params.set("type", type);
    if (type === "people") {
      filters.degrees.forEach((degree) => params.append("degree", degree));
      if (filters.location) params.set("location", filters.location);
      if (filters.company) params.set("company", filters.company);
    }
    apiRequest<SearchResult[]>(`/search?${params}`, {
      headers: authHeaders(token),
      signal: controller.signal,
    }).then((data) => {
      if (!controller.signal.aborted) setResults(data);
    }).catch((error) => {
      if (!controller.signal.aborted) setError(errorText(error));
    });
    return () => controller.abort();
  }, [filters, query, shouldSearch, token, type]);

  const filterHref = (category: SearchType | "all") => `/search?q=${encodeURIComponent(query)}${category === "all" ? "" : `&type=${category}`}`;
  const groups = searchTabs.filter((tab) => type === "all" || type === tab.type);

  return (
    <MemberSurface>
      {session && <MemberHeader token={session.token} user={session.user} query={query} />}
      <div className="border-b border-[#E2E6EC] bg-white">
          <nav aria-label={t("Search filters")} className="mx-auto flex max-w-[1200px] flex-wrap gap-2 px-4 py-3 sm:px-6">
            {[{ type: "all", label: "All" } as const, ...searchTabs].map((tab) => (
              <Link key={tab.type} aria-current={tab.type === type ? "page" : undefined} href={filterHref(tab.type)}
                className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${tab.type === type ? "border-[#0A66C2] bg-[#0A66C2] text-white" : "border-[#E2E6EC] hover:bg-[#F8FAFC]"}`}>
                {t(tab.label)}
              </Link>
            ))}
          </nav>
      </div>
      <main className="mx-auto grid max-w-[1200px] items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {type === "people" && <form action="/search" className="min-w-0 space-y-4 rounded-2xl border border-[#E2E6EC] bg-white p-5 shadow-sm lg:sticky lg:top-20 lg:col-span-4">
          <input type="hidden" name="q" value={query} />
          <input type="hidden" name="type" value="people" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold">{t("Filters")}</h2>
            {hasFilters && <Link href={filterHref("people")} className="text-sm font-semibold text-[#0A66C2] hover:underline">{t("Reset all")}</Link>}
          </div>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">{t("Connections")}</legend>
            {degreeOptions.map(([value, label]) => <label key={value} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="degree" value={value} defaultChecked={filters.degrees.includes(value)} />
              {t(label)}
            </label>)}
          </fieldset>
          <label className="block border-t border-[#E2E6EC] pt-3 text-sm font-semibold">
            {t("Location")}
            <input name="location" type="search" defaultValue={filters.location} className="mt-2 w-full rounded-lg border border-[#E2E6EC] px-3 py-2 font-normal" />
          </label>
          <label className="block border-t border-[#E2E6EC] pt-3 text-sm font-semibold">
            {t("Current company")}
            <input name="company" type="search" defaultValue={filters.company} className="mt-2 w-full rounded-lg border border-[#E2E6EC] px-3 py-2 font-normal" />
          </label>
          <button type="submit" className="rounded-full bg-[#0A66C2] px-4 py-2 text-sm font-semibold text-white">{t("Apply filters")}</button>
        </form>}
        <div className="min-w-0 space-y-4 lg:col-span-8">
          <h1 className="sr-only">{t("Search results")}</h1>
          {(sessionError || error) && <p role="alert" className="mt-4 text-red-700">{t(sessionError || error)}</p>}
          {!shouldSearch && <p className="mt-4 text-sm text-[#525866]">{t("Enter a search term.")}</p>}
          {shouldSearch && !results && !error && !sessionError && <p role="status" className="mt-4">{t("Searching…")}</p>}
          {results?.length === 0 && <p className="mt-4 text-sm text-[#525866]">{t("No matching results.")}</p>}
          {results && groups.map((group) => {
            const matches = results.filter((result) => result.type === group.type);
            if (!matches.length) return null;
            return <section key={group.type} className="rounded-2xl border border-[#E2E6EC] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-[20px] font-semibold">{t(group.label)}</h2>
            <ul className="mt-3 divide-y divide-[#E2E6EC]">
            {(type === "all" ? matches.slice(0, 3) : matches).map((result) => {
              const href = resultHref(result);
              return (
                <li key={result.id} className="flex items-start gap-4 py-4">
                  <div className={`relative grid size-14 shrink-0 place-items-center overflow-hidden border border-[#E2E6EC] bg-[#E8EEF7] font-semibold text-[#24344D] ${result.type === "people" ? "rounded-full" : "rounded-xl"}`}>
                    {result.avatarUrl ? <Image src={imageUrl(result.avatarUrl)} fill sizes="56px" unoptimized alt="" className="object-cover" /> : <Icon name={result.type === "people" ? "group" : result.type === "jobs" ? "work" : result.type === "companies" ? "domain" : "description"} />}
                  </div>
                  <div className="min-w-0 flex-1 break-words">
                    {href ? <Link href={href} className="font-semibold hover:underline">{result.title}</Link> : <p className="font-semibold">{result.title}</p>}
                    {result.subtitle && <p className="mt-1 line-clamp-2 text-sm text-[#525866]">{result.subtitle}</p>}
                    {result.type === "companies" && token && <div className="mt-2"><FollowButton token={token} type="company" id={result.id} /></div>}
                  </div>
                </li>
              );
            })}
            </ul>
            {type === "all" && <Link href={filterHref(group.type)} className="block border-t border-[#E2E6EC] pt-3 text-center font-semibold text-[#0A66C2] hover:underline">{t("See all") + " "}{t(group.label)}{" " + t("results")}</Link>}
            </section>;
          })}
        </div>
        {query && type !== "people" && <aside className="hidden rounded-2xl border border-[#E2E6EC] bg-white p-5 shadow-sm lg:sticky lg:top-20 lg:col-span-4 lg:block">
          <h2 className="text-[17px] font-semibold">{t("Related searches")}</h2>
          <ul className="mt-2 space-y-1">
            {searchTabs.filter((tab) => tab.type !== type).map((tab) => (
              <li key={tab.type}><Link href={filterHref(tab.type)} className="flex items-center gap-2 rounded-lg p-2 text-[#525866] hover:bg-[#F8FAFC]"><Icon name="search" size={18} />{query} · {t(tab.label)}</Link></li>
            ))}
          </ul>
        </aside>}
      </main>
    </MemberSurface>
  );
}
