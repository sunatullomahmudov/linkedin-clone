"use client";
import { useI18n } from "@/lib/i18n";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { request } from "@/lib/dev3-api";
import type { User } from "@/lib/api";
import { Avatar, Icon, button, input, panel, secondary } from "@/components/dev3/Shell";
import { imageUrl } from "@/components/network/Person";
import type { Post } from "./types";

type Props = {
  user?: User;
  groupId?: string;
  post?: Post;
  repostId?: string;
  onSave: (post: Post) => void;
  onCancel?: () => void;
};

export default function PostComposer({ user, groupId, post, repostId, onSave, onCancel }: Props) {
  const { t } = useI18n();
  const [text, setText] = useState(post?.text ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [existingImage, setExistingImage] = useState(post?.imageUrl ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [options, setOptions] = useState<{ id: string; label: string }[]>([]);
  const polling = options.length > 0;
  const displayedImage = preview || (existingImage ? imageUrl(existingImage) : "");
  const title = post ? "Edit post" : repostId ? "Repost" : "Create a post";

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const fields = new FormData(event.currentTarget);
      const poll = polling ? {
        question: fields.get("question"),
        options: options.map((option) => option.label),
        days: Number(fields.get("duration")),
      } : undefined;
      let uploadedImage = existingImage;
      if (file) {
        const body = new FormData();
        body.set("image", file);
        uploadedImage = (await request<{ url: string }>("/upload/image", "POST", body)).url;
        setExistingImage(uploadedImage);
        setFile(null);
        setPreview("");
      }

      const result = await request<Post>(post ? `/posts/${post.id}` : "/posts", post ? "PATCH" : "POST", {
        text, imageUrl: uploadedImage, repostId, poll, groupId,
      });
      setText("");
      setOptions([]);
      setExistingImage("");
      onSave(result);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the post.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className={user ? "overflow-hidden rounded-[20px] border border-[#E2E6EC] bg-white shadow-xl" : panel + " space-y-3"}>
      {user ? <header className="flex items-center gap-3 border-b border-[#E2E6EC] px-5 py-4">
        <Avatar person={user} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-semibold">{user.firstName} {user.lastName}</h2>
          <p className="text-xs text-[#525866]">{groupId ? t("Post to group") : t("Post to Anyone")}</p>
        </div>
        <button type="button" aria-label={t("Close modal")} onClick={onCancel} disabled={pending} className="grid size-9 place-items-center rounded-full hover:bg-[#EFF2F6]"><Icon name="close" /></button>
      </header> : <h2 className="text-[17px] font-semibold">{t(title)}</h2>}
      <div className={user ? "space-y-3 p-5" : "space-y-3"}>
      <textarea value={text} onChange={(event) => setText(event.target.value)} aria-label={t("Post text")} placeholder={t("What do you want to talk about?")} rows={user ? 4 : 3} maxLength={3000}
        className={user ? "block w-full resize-y text-base outline-none" : input + " resize-y"} />
      {displayedImage && <div className="space-y-2">
        <Image src={displayedImage} unoptimized alt={t("Post image preview")} width={640} height={360} className="max-h-56 w-full rounded-lg object-contain" />
        <button type="button" disabled={pending} className="text-sm text-[#0A66C2]" onClick={() => { setExistingImage(""); setFile(null); setPreview(""); }}>{t("Remove image")}</button>
      </div>}
      {error && <p role="alert" className="text-red-700">{t(error)}</p>}
      {polling && <fieldset disabled={pending} className="space-y-3 rounded-xl border border-[#E2E6EC] p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">{t("Create a poll")}</h3>
          <button type="button" className="text-[#0A66C2]" onClick={() => setOptions([])}>{t("Remove poll")}</button>
        </div>
        <label className="block">{t("Question")}<input name="question" required maxLength={140} className={input} /></label>
        {options.map((option, index) => <label key={option.id} className="block">{t("Option") + " "}{index + 1}
          <input required maxLength={30} value={option.label} className={input}
            onChange={(event) => setOptions((current) => current.map((item) => item.id === option.id ? { ...item, label: event.target.value } : item))} />
        </label>)}
        {options.length < 4 && <button type="button" className={secondary} onClick={() => setOptions([...options, { id: crypto.randomUUID(), label: "" }])}>{t("Add option")}</button>}
        <label className="block">{t("Poll duration")}<select name="duration" defaultValue="7" className={input}>
            <option value="1">{t("1 day")}</option><option value="3">{t("3 days")}</option><option value="7">{t("1 week")}</option><option value="14">{t("2 weeks")}</option>
          </select>
        </label>
      </fieldset>}
      </div>
      <div className={`flex flex-wrap items-center justify-between gap-2 ${user ? "border-t border-[#E2E6EC] px-5 py-4" : ""}`}>
        <div className="flex items-center gap-2">
        {!polling && !post?.poll && <label className={user ? "grid size-9 cursor-pointer place-items-center rounded-full text-[#525866] hover:bg-[#EFF2F6] focus-within:outline-2 focus-within:outline-[#0A66C2]" : secondary + " cursor-pointer"}>
          {user ? <Icon name="image" size={22} /> : t("Add photo")}
          <input type="file" accept="image/png,image/jpeg,image/webp" aria-label={t("Post photo")} className="sr-only" disabled={pending} onChange={(event) => {
            const selected = event.target.files?.[0];
            event.target.value = "";
            if (!selected) return;
            if (selected.size > 2 * 1024 * 1024) {
              setError("Choose an image up to 2 MB.");
              return;
            }
            setError("");
            setFile(selected);
            setPreview(URL.createObjectURL(selected));
          }} />
        </label>}
        {!post && !repostId && !polling && !displayedImage && <button type="button" aria-label={t("Create a poll")} title={t("Create a poll")}
          className="grid size-9 place-items-center rounded-full text-[#525866] hover:bg-[#EFF2F6]"
          onClick={() => setOptions([{ id: crypto.randomUUID(), label: "" }, { id: crypto.randomUUID(), label: "" }])}>
          <Icon name="poll" size={22} />
        </button>}
        </div>
        <div className="flex gap-2">
          {!user && onCancel && <button type="button" onClick={onCancel} disabled={pending} className={secondary}>{t("Cancel")}</button>}
          <button type="submit" disabled={pending || (!text.trim() && !displayedImage && !repostId && !post?.repostId && !post?.poll && !polling)} className={button}>
            {pending ? t("Saving…") : post ? t("Save") : repostId ? t("Repost") : t("Post")}
          </button>
        </div>
      </div>
    </form>
  );
}
