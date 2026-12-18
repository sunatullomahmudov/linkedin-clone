export const searchTabs = [
  { type: "people", label: "People" },
  { type: "posts", label: "Posts" },
  { type: "jobs", label: "Jobs" },
  { type: "companies", label: "Companies" },
] as const;

export type SearchType = typeof searchTabs[number]["type"];
export type SearchResult = {
  id: string;
  type: SearchType;
  title: string;
  subtitle: string;
  authorId?: string;
};

export function resultHref(result: SearchResult) {
  const id = encodeURIComponent(result.id);
  if (result.type === "people") return `/profile/${id}`;
  if (result.type === "jobs") return `/jobs/${id}`;
  if (result.type === "companies") return `/companies/${id}`;
  return result.authorId ? `/profile/${encodeURIComponent(result.authorId)}?tab=activity` : null;
}
