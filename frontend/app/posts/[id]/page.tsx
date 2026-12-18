import FeedPage from "@/components/feed/FeedPage";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <FeedPage mode="post" value={(await params).id} />;
}
