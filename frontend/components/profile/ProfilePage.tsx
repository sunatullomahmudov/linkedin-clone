"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, apiRequest, tokenKey, type User } from "@/lib/api";
import ProfileEditor from "./ProfileEditor";

export type Profile = {
  id: string;
  firstName: string;
  lastName: string;
  headline: string;
  location: string;
  about: string;
  avatarUrl: string;
  coverUrl: string;
};

export default function ProfilePage({ id }: { id: string }) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [viewerId, setViewerId] = useState("");
  const [editor, setEditor] = useState<"intro" | "about" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      const token = localStorage.getItem(tokenKey);
      if (!token) {
        router.replace("/login");
        return;
      }

      const options = {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      };

      try {
        const [viewer, currentProfile] = await Promise.all([
          apiRequest<User>("/auth/me", options),
          apiRequest<Profile>(`/users/${encodeURIComponent(id)}`, options),
        ]);
        if (controller.signal.aborted) return;
        setViewerId(viewer.id);
        setProfile(currentProfile);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          localStorage.removeItem(tokenKey);
          router.replace("/login");
          return;
        }

        setError(error instanceof ApiError ? error.message : "Could not load this profile.");
      }
    }

    void loadProfile();
    return () => controller.abort();
  }, [id, router]);

  const isOwnProfile = profile?.id === viewerId;

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-[#191c21]">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4">
          <Link href="/" className="font-semibold text-[#0a66c2]">LinkedIn Clone</Link>
          {viewerId && (
            <Link href={`/profile/${viewerId}`} className="rounded-full bg-[#ebf3fc] px-4 py-2 text-sm font-medium text-[#004182]">
              Me
            </Link>
          )}
        </nav>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-6">
        {error && <p role="alert">{error}</p>}
        {!profile && !error && <p role="status">Loading profile…</p>}

        {profile && (
          <div className="max-w-[760px] space-y-4">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="relative h-28 bg-[#ebf3fc] sm:h-48">
                {profile.coverUrl && (
                  <Image src={profile.coverUrl} alt="" fill unoptimized className="object-cover" />
                )}
              </div>

              <div className="px-4 pb-6 sm:px-6">
                <div className="flex items-end justify-between gap-4">
                  <div className="relative -mt-12 grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-white bg-[#ebf3fc] text-2xl font-semibold text-[#004182] sm:-mt-16 sm:size-32">
                    {profile.avatarUrl ? (
                      <Image src={profile.avatarUrl} alt="" fill unoptimized className="object-cover" />
                    ) : (
                      <span aria-hidden="true">{profile.firstName[0]}{profile.lastName[0]}</span>
                    )}
                  </div>
                  {isOwnProfile && (
                    <button type="button" onClick={() => setEditor("intro")} className="rounded-full px-3 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50">
                      Edit intro
                    </button>
                  )}
                </div>

                <h1 className="mt-3 text-2xl font-semibold">{profile.firstName} {profile.lastName}</h1>
                {profile.headline && <p className="mt-1 break-words">{profile.headline}</p>}
                {profile.location && <p className="mt-2 break-words text-sm text-[#525866]">{profile.location}</p>}
              </div>
            </section>

            {(isOwnProfile || profile.about) && (
              <section className="rounded-2xl border border-slate-200 bg-white px-4 py-5 sm:px-6">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-[17px] font-semibold">About</h2>
                  {isOwnProfile && (
                    <button type="button" onClick={() => setEditor("about")} className="rounded-full px-3 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50">
                      Edit about section
                    </button>
                  )}
                </div>
                {profile.about && <p className="mt-2 whitespace-pre-wrap break-words">{profile.about}</p>}
              </section>
            )}

            {editor && (
              <ProfileEditor
                mode={editor}
                profile={profile}
                onClose={() => setEditor(null)}
                onSave={setProfile}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
