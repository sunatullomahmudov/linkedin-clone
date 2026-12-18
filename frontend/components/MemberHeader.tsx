import Link from "next/link";
import SearchBox from "./search/SearchBox";

export default function MemberHeader({ token, userId, query }: { token: string; userId: string; query?: string }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav aria-label="Primary navigation" className="mx-auto flex min-h-16 max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <Link href="/" className="font-semibold text-[#0a66c2]">LinkedIn Clone</Link>
        <SearchBox key={query} token={token} initialQuery={query} />
        <div className="ml-auto flex items-center gap-3">
          <Link href="/network" className="text-sm font-medium hover:underline">My Network</Link>
          <Link href={`/profile/${userId}`} className="rounded-full bg-[#ebf3fc] px-3 py-2 text-sm font-medium text-[#004182]">Me</Link>
        </div>
      </nav>
    </header>
  );
}
