"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, apiRequest, tokenKey, type User } from "@/lib/api";

export default function SessionStatus() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const token = localStorage.getItem(tokenKey);
        if (!token) return;

        const currentUser = await apiRequest<User>("/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (active) setUser(currentUser);
      } catch (error) {
        if (!active) return;

        if (error instanceof ApiError && error.status === 401) {
          localStorage.removeItem(tokenKey);
        } else {
          setError("Could not load your account. Try reloading.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadUser();
    return () => { active = false; };
  }, []);

  function logout() {
    localStorage.removeItem(tokenKey);
    setUser(null);
  }

  if (isLoading) return <p className="mt-4">Loading account…</p>;
  if (error) return <p className="mt-4 text-red-700" role="alert">{error}</p>;

  if (user) {
    return (
      <section className="mt-4">
        <p>Signed in as {user.firstName} {user.lastName} ({user.role})</p>
        <div className="mt-2 flex flex-wrap gap-4">
          <Link className="underline" href={`/profile/${user.id}`}>View profile</Link>
          <Link className="underline" href="/feed">Feed</Link>
          <Link className="underline" href="/notifications">Notifications</Link>
          <Link className="underline" href="/network">My Network</Link>
          <Link className="underline" href="/search">Search</Link>
          <button className="underline" onClick={logout}>Sign out</button>
        </div>
      </section>
    );
  }

  return (
    <nav className="mt-4 flex gap-4">
      <Link className="underline" href="/login">Sign in</Link>
      <Link className="underline" href="/register">Create account</Link>
    </nav>
  );
}

