import NetworkPage from "@/components/network/NetworkPage";

export default async function Page({ searchParams }: PageProps<"/network">) {
  const { view } = await searchParams;
  return <NetworkPage showConnections={view === "connections"} />;
}
