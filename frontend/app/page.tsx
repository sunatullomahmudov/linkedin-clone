import SessionStatus from "@/components/SessionStatus";

export default function Home() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="text-3xl font-semibold">LinkedIn Clone</h1>
      <SessionStatus />
      <a className="mt-4 inline-block underline" href={`${apiUrl}/health`}>
        Check Express API
      </a>
    </main>
  );
}
