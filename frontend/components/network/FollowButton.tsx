"use client";
import { useI18n } from "@/lib/i18n";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText } from "@/lib/session";

type FollowState = { following: boolean; followerCount: number };

export default function FollowButton({ token, type, id }: { token: string; type: "user" | "company"; id: string }) {
  const { t } = useI18n();
  const [follow, setFollow] = useState<FollowState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = `/follow/${type}/${encodeURIComponent(id)}`;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<FollowState>(path, { headers: authHeaders(token), signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setFollow(data); })
      .catch((error) => { if (!controller.signal.aborted) setError(errorText(error)); });
    return () => controller.abort();
  }, [path, token]);

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      setFollow(await apiRequest<FollowState>(path, { method: "POST", headers: authHeaders(token) }));
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={busy || !follow} onClick={() => void toggle()} className="rounded-full border border-[#0a66c2] px-4 py-1.5 text-sm font-semibold text-[#0a66c2] disabled:opacity-50">
        {follow?.following ? t("Unfollow") : t("Follow")}
      </button>
      {follow && <span className="text-sm text-[#525866]">{follow.followerCount} {follow.followerCount === 1 ? t("follower") : t("followers")}</span>}
      {error && <p role="alert" className="text-sm text-red-700">{t(error)}</p>}
    </div>
  );
}
