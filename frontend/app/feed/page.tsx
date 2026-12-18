import FeedPage from "@/components/feed/FeedPage";

export default async function Page({ searchParams }: PageProps<"/feed">) {
  const { compose } = await searchParams;
  return <FeedPage key={compose === "1" ? "compose" : "feed"} mode="feed" openComposer={compose === "1"} />;
}
