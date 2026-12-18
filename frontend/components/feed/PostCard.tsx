"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { request } from "@/lib/dev3-api";
import Person, { imageUrl } from "@/components/network/Person";
import { button, input, panel } from "@/components/dev3/Shell";
import PostComposer from "./PostComposer";
import { reactionTypes, type Comment, type Post, type Reaction } from "./types";

type Props = { post: Post; userId: string; onChange: (post: Post) => void; onRemove: (id: string) => void; onCreate: (post: Post) => void; expanded?: boolean };

function PostBody({ post }: { post: Post }) {
  return (
    <>
      {post.text && <p className="whitespace-pre-wrap break-words">{post.text}</p>}
      {post.imageUrl && <Image src={imageUrl(post.imageUrl)} width={720} height={440} unoptimized alt="Post attachment" className="mt-3 max-h-[28rem] w-full rounded-xl object-contain" />}
      {post.hashtags.length > 0 && <div className="mt-2 flex flex-wrap gap-2">
        {post.hashtags.map((tag) => <Link key={tag} href={`/hashtag/${encodeURIComponent(tag)}`} className="break-all font-medium text-[#0A66C2] hover:underline">#{tag}</Link>)}
      </div>}
    </>
  );
}

function CommentText({ comment }: { comment: Comment }) {
  return (
    <div className="rounded-xl bg-[#F8FAFC] p-3">
      {comment.author && <Link href={`/profile/${comment.author.id}`} className="font-semibold">{comment.author.firstName} {comment.author.lastName}</Link>}
      <p className="whitespace-pre-wrap break-words text-sm">{comment.text}</p>
    </div>
  );
}

export default function PostCard({ post, userId, onChange, onRemove, onCreate, expanded }: Props) {
  const [mode, setMode] = useState<"edit" | "repost" | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(Boolean(expanded));
  const [replyId, setReplyId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const actionStyle = "rounded-lg px-2 py-2 text-sm font-medium text-[#525866] hover:bg-[#F8FAFC] disabled:opacity-50";
  const root = `/posts/${post.id}`;

  async function perform(path: string, method: string, body?: object) {
    setBusy(true);
    setError("");
    try {
      if (method === "DELETE") {
        await request<void>(path, method);
        onRemove(post.id);
      } else {
        const updated = await request<Post>(path, method, body);
        onChange(updated);
        if (path.endsWith("/comments")) {
          setCommentText("");
          setReplyId(null);
        }
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not complete this action.");
    } finally {
      setBusy(false);
    }
  }

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!commentText.trim() || busy) return;
    void perform(root + "/comments", "POST", { text: commentText, parentId: replyId });
  }

  if (mode) {
    return <PostComposer post={mode === "edit" ? post : undefined} repostId={mode === "repost" ? post.id : undefined} onCancel={() => setMode(null)} onSave={(result) => {
      if (mode === "edit") onChange(result);
      else onCreate(result);
      setMode(null);
    }} />;
  }

  return (
    <article className={panel + " space-y-4"}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        {post.author && <Person person={post.author} />}
        <div className="flex items-center gap-1">
          <Link href={root} className={actionStyle}>Open post</Link>
          {post.authorId === userId && <>
            <button type="button" className={actionStyle} onClick={() => setMode("edit")}>Edit</button>
            <button type="button" className={actionStyle} onClick={() => setConfirmDelete(!confirmDelete)}>Delete</button>
          </>}
        </div>
      </div>
      {confirmDelete && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-red-50 p-3 text-sm">
        <span>Delete this post?</span>
        <button type="button" disabled={busy} onClick={() => void perform(root, "DELETE")} className="font-semibold text-red-700">Delete post</button>
        <button type="button" onClick={() => setConfirmDelete(false)}>Cancel</button>
      </div>}
      <PostBody post={post} />
      {post.original && <div className="space-y-3 rounded-xl border border-[#E2E6EC] p-3">
        {post.original.author && <Person person={post.original.author} />}
        <PostBody post={post.original} />
      </div>}
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-[#525866]">
        {reactionTypes.filter((type) => post.reactionCounts[type]).map((type) => <span key={type} className="capitalize">{post.reactionCounts[type]} {type}</span>)}
        <span>{post.comments.length} comments</span>
      </div>
      <div className="flex flex-wrap items-center gap-1 border-y border-[#E2E6EC] py-1">
        <select aria-label="Reaction" value={post.myReaction ?? ""} disabled={busy} className={actionStyle} onChange={(event) => void perform(root + "/reaction", "PUT", { type: (event.target.value || null) as Reaction | null })}>
          <option value="">React</option>
          {reactionTypes.map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}
        </select>
        <button type="button" aria-expanded={commentsOpen} className={actionStyle} onClick={() => setCommentsOpen(!commentsOpen)}>Comment</button>
        <button type="button" className={actionStyle} onClick={() => setMode("repost")}>Repost</button>
        <button type="button" aria-pressed={post.isSaved} disabled={busy} className={actionStyle} onClick={() => void perform(root + "/bookmark", "POST")}>{post.isSaved ? "Unsave" : "Save"}</button>
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {commentsOpen && <section aria-label="Comments" className="space-y-3">
        {post.comments.filter((comment) => !comment.parentId).map((comment) => (
          <div key={comment.id} className="space-y-2">
            <CommentText comment={comment} />
            <button type="button" className="text-sm font-medium text-[#0A66C2]" onClick={() => setReplyId(comment.id)}>Reply</button>
            <div className="ml-3 space-y-2 border-l border-[#E2E6EC] pl-3 sm:ml-5">
              {post.comments.filter((item) => item.parentId === comment.id).map((reply) => <CommentText key={reply.id} comment={reply} />)}
            </div>
          </div>
        ))}
        <form onSubmit={submitComment} className="space-y-2">
          {replyId && <div className="flex gap-2 text-sm"><span>Replying to a comment</span><button type="button" onClick={() => setReplyId(null)} className="text-[#0A66C2]">Cancel reply</button></div>}
          <textarea aria-label={replyId ? "Write a reply" : "Write a comment"} maxLength={1000} rows={2} value={commentText} onChange={(event) => setCommentText(event.target.value)} className={input} />
          <button type="submit" disabled={busy || !commentText.trim()} className={button}>{replyId ? "Send reply" : "Send comment"}</button>
        </form>
      </section>}
    </article>
  );
}
