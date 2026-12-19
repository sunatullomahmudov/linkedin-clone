"use client";
import { useI18n } from "@/lib/i18n";

import Image from "next/image";
import { useEffect, useState, type ChangeEvent } from "react";
import { apiRequest } from "@/lib/api";
import { authHeaders, errorText } from "@/lib/session";
import type { Profile } from "./ProfilePage";

export default function ProfilePhoto({ token, onSave }: { token: string; onSave: (profile: Profile) => void }) {
  const { t } = useI18n();
  const [kind, setKind] = useState<"avatar" | "cover">("avatar");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    setFile(null);
    setPreview("");
    setError("");
    if (!selected) return;
    if (selected.size > 2 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      setError("Choose a JPG, PNG or WebP image up to 2 MB.");
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");

    const element = event.currentTarget;
    const form = new FormData();
    form.set("kind", kind);
    form.set("image", file);
    try {
      const result = await apiRequest<{ profile: Profile }>("/upload/image", { method: "POST", headers: authHeaders(token), body: form });
      onSave(result.profile);
      element.reset();
      setFile(null);
      setPreview("");
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer font-semibold text-[#0a66c2]">{t("Edit profile photos")}</summary>
      <form onSubmit={(event) => void upload(event)} className="mt-3 space-y-3">
        <label className="block">{t("Photo type")}<select value={kind} onChange={(event) => setKind(event.target.value === "avatar" ? "avatar" : "cover")} disabled={busy} className="ml-2 rounded border border-slate-300 px-2 py-1">
            <option value="avatar">{t("Profile photo")}</option>
            <option value="cover">{t("Cover image")}</option>
          </select>
        </label>
        <label className="block">{t("Choose image")}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectFile} disabled={busy} className="mt-1 block max-w-full" />
        </label>
        {preview && <Image src={preview} alt={t("Selected image preview")} width={240} height={140} unoptimized className="h-32 w-auto max-w-full rounded-lg object-contain" />}
        {error && <p role="alert" className="text-red-700">{t(error)}</p>}
        <button type="submit" disabled={!file || busy} className="rounded-full bg-[#0a66c2] px-4 py-2 font-semibold text-white disabled:opacity-50">
          {busy ? t("Uploading…") : t("Save photo")}
        </button>
      </form>
    </details>
  );
}
