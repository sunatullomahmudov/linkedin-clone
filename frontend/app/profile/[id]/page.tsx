import ProfilePage from "@/components/profile/ProfilePage";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
};

export default async function Page({ params, searchParams }: Props) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  return <ProfilePage key={id} id={id} showActivity={tab === "activity"} />;
}
