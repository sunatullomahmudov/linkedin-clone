import SearchPage from "@/components/search/SearchPage";
import { searchTabs } from "@/components/search/searchResults";

type Props = { searchParams: Promise<{ q?: string | string[]; type?: string | string[] }> };

export default async function Page({ searchParams }: Props) {
  const { q, type } = await searchParams;
  const selected = searchTabs.find((tab) => tab.type === type)?.type ?? "people";
  const query = typeof q === "string" ? q.trim() : "";
  return <SearchPage key={`${query}:${selected}`} query={query} type={selected} />;
}
