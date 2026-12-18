"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText, useSession } from "@/lib/session";
import MemberHeader from "@/components/MemberHeader";
import FollowButton from "@/components/network/FollowButton";
import { imageUrl } from "@/components/network/Person";
import ProfileActivity from "./ProfileActivity";
import ProfileConnection, { type ProfileConnectionRecord } from "./ProfileConnection";
import ProfileEditor from "./ProfileEditor";
import ProfileHistory, { type HistoryEntry } from "./ProfileHistory";
import ProfilePhoto from "./ProfilePhoto";
import ProfileSkills, { type Skill } from "./ProfileSkills";

export type Profile = {
  id: string;
  firstName: string;
  lastName: string;
  headline: string;
  location: string;
  about: string;
  avatarUrl: string;
  coverUrl: string;
  connection: ProfileConnectionRecord | null;
  connectionCount: number;
  followerCount: number;
  experience: HistoryEntry[];
  education: HistoryEntry[];
  skills: Skill[];
};

export default function ProfilePage({ id, showActivity }: { id: string; showActivity: boolean }) {
  const { session, error: sessionError } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [editor, setEditor] = useState<"intro" | "about" | null>(null);
  const [error, setError] = useState("");
  const token = session?.token;
  const viewerId = session?.user.id;
  const isOwner = !!profile && profile.id === viewerId;

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    apiRequest<Profile>(`/users/${encodeURIComponent(id)}`, {
      headers: authHeaders(token),
      signal: controller.signal,
    }).then((data) => {
      if (!controller.signal.aborted) setProfile(data);
    }).catch((error) => {
      if (!controller.signal.aborted) setError(errorText(error));
    });

    return () => controller.abort();
  }, [id, token]);

  function saveProfile({ firstName, lastName, headline, location, about, avatarUrl, coverUrl }: Profile) {
    setProfile((current) => current && { ...current, firstName, lastName, headline, location, about, avatarUrl, coverUrl });
  }

  function updateSection(section: "experience" | "education" | "skills" | "connection", data: Profile[typeof section]) {
    setProfile((current) => current && { ...current, [section]: data });
  }

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-[#191c21]">
      {session && <MemberHeader userId={session.user.id} token={session.token} />}
      <main className="mx-auto max-w-[1200px] px-4 py-6">
        {(error || sessionError) && <p role="alert">{error || sessionError}</p>}
        {!profile && !error && !sessionError && <p role="status">Loading profile…</p>}

        {profile && token && viewerId && (
          <div className="max-w-[760px] space-y-4">
            <nav aria-label="Profile sections" className="flex gap-2 text-sm font-semibold">
              <Link href={`/profile/${encodeURIComponent(id)}`} aria-current={!showActivity ? "page" : undefined} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 aria-[current=page]:border-[#0a66c2] aria-[current=page]:text-[#0a66c2]">Profile</Link>
              <Link href={`/profile/${encodeURIComponent(id)}?tab=activity`} aria-current={showActivity ? "page" : undefined} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 aria-[current=page]:border-[#0a66c2] aria-[current=page]:text-[#0a66c2]">Activity</Link>
            </nav>
            {showActivity ? <ProfileActivity id={profile.id} token={token} isOwner={false} /> : <>
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="relative h-28 bg-[#ebf3fc] sm:h-48">
                  {profile.coverUrl && <Image src={imageUrl(profile.coverUrl)} alt="" fill unoptimized className="object-cover" />}
                </div>

                <div className="px-4 pb-6 sm:px-6">
                  <div className="flex items-end justify-between gap-4">
                    <div className="relative -mt-12 grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-white bg-[#ebf3fc] text-2xl font-semibold text-[#004182] sm:-mt-16 sm:size-32">
                      {profile.avatarUrl ? (
                        <Image src={imageUrl(profile.avatarUrl)} alt="" fill unoptimized className="object-cover" />
                      ) : (
                        <span aria-hidden="true">{profile.firstName[0]}{profile.lastName[0]}</span>
                      )}
                    </div>
                    {isOwner && <button type="button" onClick={() => setEditor("intro")} className="rounded-full px-3 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50">Edit intro</button>}
                  </div>

                  <h1 className="mt-3 break-words text-2xl font-semibold">{profile.firstName} {profile.lastName}</h1>
                  {profile.headline && <p className="mt-1 break-words">{profile.headline}</p>}
                  {profile.location && <p className="mt-2 break-words text-sm text-[#525866]">{profile.location}</p>}
                  <p className="mt-2 text-sm font-medium text-[#0a66c2]">
                    {profile.connectionCount} {profile.connectionCount === 1 ? "connection" : "connections"}
                    {isOwner && ` · ${profile.followerCount} ${profile.followerCount === 1 ? "follower" : "followers"}`}
                  </p>
                  {isOwner ? <ProfilePhoto token={token} onSave={saveProfile} /> : (
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <ProfileConnection token={token} viewerId={viewerId} profileId={profile.id} connection={profile.connection} onChange={(connection) => updateSection("connection", connection)} />
                      <FollowButton token={token} type="user" id={profile.id} />
                    </div>
                  )}
                </div>
              </section>

              {(isOwner || profile.about) && (
                <section className="rounded-2xl border border-slate-200 bg-white px-4 py-5 sm:px-6">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-[17px] font-semibold">About</h2>
                    {isOwner && <button type="button" onClick={() => setEditor("about")} className="rounded-full px-3 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50">Edit about section</button>}
                  </div>
                  {profile.about && <p className="mt-2 whitespace-pre-wrap break-words">{profile.about}</p>}
                </section>
              )}

              <ProfileActivity id={profile.id} token={token} isOwner={isOwner} />
              <ProfileHistory token={token} section="experience" items={profile.experience} isOwner={isOwner} onChange={(items) => updateSection("experience", items)} />
              <ProfileHistory token={token} section="education" items={profile.education} isOwner={isOwner} onChange={(items) => updateSection("education", items)} />
              <ProfileSkills token={token} profileId={profile.id} viewerId={viewerId} skills={profile.skills} connected={profile.connection?.status === "accepted"} onChange={(skills) => updateSection("skills", skills)} />

              {editor && <ProfileEditor mode={editor} profile={profile} onClose={() => setEditor(null)} onSave={saveProfile} />}
            </>}
          </div>
        )}
      </main>
    </div>
  );
}
