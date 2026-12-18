import FeedPage from "@/components/feed/FeedPage";
export default async function Page({ params }: { params: Promise<{ tag: string }> }) {
  return <FeedPage mode="hashtag" value={(await params).tag} />;
}
