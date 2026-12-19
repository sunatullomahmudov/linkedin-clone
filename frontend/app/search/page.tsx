import SearchPage from "@/components/search/SearchPage";
import { searchTabs } from "@/components/search/searchResults";

export default async function Page({ searchParams }: PageProps<"/search">) {
  const { q, type, degree, location, company } = await searchParams;
  const selected = searchTabs.find((tab) => tab.type === type)?.type ?? "all";
  const query = typeof q === "string" ? q.trim() : "";
  const filters = {
    degrees: (Array.isArray(degree) ? degree : [degree]).filter((value): value is string => value === "1" || value === "2" || value === "3"),
    location: typeof location === "string" ? location.trim() : "",
    company: typeof company === "string" ? company.trim() : "",
  };
  return <SearchPage key={JSON.stringify([query, selected, filters])} query={query} type={selected} filters={filters} />;
}
