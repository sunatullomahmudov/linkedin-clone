"use client";
import { useI18n } from "@/lib/i18n";

import Link from "next/link";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText } from "@/lib/session";

export type ProfileConnectionRecord = { id: string; senderId: string; receiverId: string; status: "accepted" | "pending" | "declined" };

export default function ProfileConnection({ token, viewerId, profileId, connection, onChange }: {
  token: string;
  viewerId: string;
  profileId: string;
  connection: ProfileConnectionRecord | null;
  onChange: (connection: ProfileConnectionRecord | null) => void;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const buttonStyle = "rounded-full bg-[#0a66c2] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50";

  async function connect() {
    setBusy(true);
    setError("");

    try {
      onChange(await apiRequest<ProfileConnectionRecord>(`/connections/${encodeURIComponent(profileId)}`, {
        method: "POST", headers: authHeaders(token),
      }));
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  if (connection?.status === "accepted") return <Link href={`/messages?userId=${encodeURIComponent(profileId)}`} className={buttonStyle}>{t("Message")}</Link>;
  if (connection?.status === "pending") {
    return <Link href={connection.senderId === viewerId ? "/network#sent" : "/network#invitations"} className="text-sm font-semibold text-[#0a66c2]">
      {connection.senderId === viewerId ? t("Request sent") : t("Respond to invitation")}
    </Link>;
  }

  return (
    <div>
      <button type="button" className={buttonStyle} disabled={busy} onClick={() => void connect()}>{t("Connect")}</button>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{t(error)}</p>}
    </div>
  );
}
