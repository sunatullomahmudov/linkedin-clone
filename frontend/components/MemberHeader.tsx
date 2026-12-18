"use client";

import { useRouter } from "next/navigation";
import { tokenKey, type User } from "@/lib/api";
import { SharedMemberHeader } from "./dev3/Shell";

export default function MemberHeader({ token, user, query }: { token: string; user: User; query?: string }) {
  const router = useRouter();

  function signOut() {
    localStorage.removeItem(tokenKey);
    router.replace("/login");
  }

  return <SharedMemberHeader user={user} token={token} query={query} onSignOut={signOut} />;
}
