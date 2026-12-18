import ProfilePage from "@/components/profile/ProfilePage";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProfilePage key={id} id={id} />;
}
