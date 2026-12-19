import FeedPage from "@/components/feed/FeedPage";

export default async function Page({ searchParams }: PageProps<"/feed">) {
  const { compose, filter } = await searchParams;
  const initialFilter = filter === "network" ? "network" : undefined;
  return <FeedPage key={`${compose === "1"}:${initialFilter}`} mode="feed" openComposer={compose === "1"} initialFilter={initialFilter} />;
}
