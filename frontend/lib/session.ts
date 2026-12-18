"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest, ApiError, tokenKey, type User } from "./api";

export function useSession() {
  const router = useRouter();
  const [session, setSession] = useState<{ user: User; token: string } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem(tokenKey);
    if (!token) {
      router.replace("/login");
      return;
    }

    apiRequest<User>("/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then((user) => {
      if (!controller.signal.aborted) setSession({ user, token });
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) {
        localStorage.removeItem(tokenKey);
        router.replace("/login");
        return;
      }
      setError("Could not load your account.");
    });

    return () => controller.abort();
  }, [router]);

  return { session, error };
}

export function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export function errorText(error: unknown) {
  return error instanceof ApiError ? error.message : "Could not complete the request.";
}
