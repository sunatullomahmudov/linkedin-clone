"use client";
import { useI18n } from "@/lib/i18n";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, apiRequest, tokenKey, type User } from "@/lib/api";

export default function SessionStatus() {
  const { t } = useI18n();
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

  if (isLoading) return <p className="mt-4">{t("Loading account…")}</p>;
  if (error) return <p className="mt-4 text-red-700" role="alert">{t(error)}</p>;

  if (user) {
    return (
      <section className="mt-4">
        <p>{t("Signed in as") + " "}{user.firstName} {user.lastName} ({t(user.role)})</p>
        <div className="mt-2 flex flex-wrap gap-4">
          <Link className="underline" href={`/profile/${user.id}`}>{t("View profile")}</Link>
          <Link className="underline" href="/feed">{t("Feed")}</Link>
          <Link className="underline" href="/notifications">{t("Notifications")}</Link>
          <Link className="underline" href="/network">{t("My Network")}</Link>
          <Link className="underline" href="/search">{t("Search")}</Link>
          <button className="underline" onClick={logout}>{t("Sign out")}</button>
        </div>
      </section>
    );
  }

  return (
    <nav className="mt-4 flex gap-4">
      <Link className="underline" href="/login">{t("Sign in")}</Link>
      <Link className="underline" href="/register">{t("Create account")}</Link>
    </nav>
  );
}

