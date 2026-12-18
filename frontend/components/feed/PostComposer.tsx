"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { request } from "@/lib/dev3-api";
import { button, input, panel, secondary } from "@/components/dev3/Shell";
import { imageUrl } from "@/components/network/Person";
import type { Post } from "./types";

type Props = {
  post?: Post;
  repostId?: string;
  onSave: (post: Post) => void;
  onCancel?: () => void;
};

export default function PostComposer({ post, repostId, onSave, onCancel }: Props) {
  const [text, setText] = useState(post?.text ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [existingImage, setExistingImage] = useState(post?.imageUrl ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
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
        text, imageUrl: uploadedImage, repostId,
      });
      setText("");
      setExistingImage("");
      onSave(result);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the post.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className={panel + " space-y-3"}>
      <h2 className="text-[17px] font-semibold">{title}</h2>
      <textarea value={text} onChange={(event) => setText(event.target.value)} aria-label="Post text" placeholder="What do you want to talk about?" rows={3} maxLength={3000} className={input + " resize-y"} />
      {displayedImage && <div className="space-y-2">
        <Image src={displayedImage} unoptimized alt="Post image preview" width={640} height={360} className="max-h-56 w-full rounded-lg object-contain" />
        <button type="button" disabled={pending} className="text-sm text-[#0A66C2]" onClick={() => { setExistingImage(""); setFile(null); setPreview(""); }}>Remove image</button>
      </div>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className={secondary + " cursor-pointer"}>
          Add photo
          <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Post photo" className="sr-only" disabled={pending} onChange={(event) => {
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
        </label>
        <div className="flex gap-2">
          {onCancel && <button type="button" onClick={onCancel} disabled={pending} className={secondary}>Cancel</button>}
          <button type="submit" disabled={pending || (!text.trim() && !displayedImage && !repostId && !post?.repostId)} className={button}>
            {pending ? "Saving…" : post ? "Save" : repostId ? "Repost" : "Post"}
          </button>
        </div>
      </div>
    </form>
  );
}
