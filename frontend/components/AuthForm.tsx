"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest, tokenKey, type Session } from "@/lib/api";

const inputClass = "w-full rounded border border-gray-400 px-3 py-2";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const isRegister = mode === "register";
  const title = isRegister ? "Create account" : "Sign in";
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setIsPending(true);

    try {
      const session = await apiRequest<Session>(`/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      localStorage.setItem(tokenKey, session.token);
      router.replace("/");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Try again.");
      setIsPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <form onSubmit={handleSubmit} aria-busy={isPending} className="mt-6 space-y-4">
        {isRegister && (
          <>
            <label className="block space-y-1">
              <span>First name</span>
              <input className={inputClass} name="firstName" autoComplete="given-name" required />
            </label>
            <label className="block space-y-1">
              <span>Last name</span>
              <input className={inputClass} name="lastName" autoComplete="family-name" required />
            </label>
          </>
        )}

        <label className="block space-y-1">
          <span>Email</span>
          <input className={inputClass} type="email" name="email" autoComplete="username" required />
        </label>

        <label className="block space-y-1">
          <span>Password</span>
          <input
            className={inputClass}
            type="password"
            name="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={isRegister ? 8 : undefined}
            required
          />
        </label>

        {isRegister && (
          <label className="block space-y-1">
            <span>Account type</span>
            <select className={inputClass} name="role" defaultValue="user">
              <option value="user">Looking for work</option>
              <option value="recruiter">Recruiter</option>
            </select>
          </label>
        )}

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded bg-blue-700 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          {isPending ? "Please wait…" : title}
        </button>
      </form>

      <Link href={isRegister ? "/login" : "/register"} className="mt-4 inline-block underline">
        {isRegister ? "Already have an account? Sign in" : "Create account"}
      </Link>
    </main>
  );
}

