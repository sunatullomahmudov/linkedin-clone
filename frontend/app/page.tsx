import SessionStatus from "@/components/SessionStatus";
import Link from "next/link";

export default function Home() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="text-3xl font-semibold">LinkedIn Clone</h1>
      <SessionStatus />
      <nav className="mt-4 flex flex-wrap gap-4">
        <Link href="/jobs" className="font-semibold text-[#0a66c2]">Jobs</Link>
        <Link href="/messages" className="font-semibold text-[#0a66c2]">Messaging</Link>
      </nav>
      <a className="mt-4 inline-block underline" href={`${apiUrl}/health`}>
        Check Express API
      </a>
    </main>
  );
}
