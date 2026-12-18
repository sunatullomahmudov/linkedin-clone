import Settings from "@/components/Settings";

export default async function Page({ searchParams }: PageProps<"/settings">) {
  const { tab } = await searchParams;
  return <Settings showNotifications={tab === "notifications"} />;
}
