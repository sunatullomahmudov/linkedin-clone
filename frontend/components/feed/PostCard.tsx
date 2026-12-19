"use client";
import { useI18n } from "@/lib/i18n";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { request } from "@/lib/dev3-api";
import Person, { imageUrl } from "@/components/network/Person";
import { Icon, button, input, panel } from "@/components/dev3/Shell";
import PostComposer from "./PostComposer";
import { reactionTypes, type Comment, type Poll, type Post } from "./types";
import type { SearchResult } from "@/components/search/searchResults";

type Props = { post: Post; userId: string; onChange: (post: Post) => void; onRemove: (id: string) => void; onCreate: (post: Post) => void; expanded?: boolean };

function PostBody({ post }: { post: Post }) {
  const { t } = useI18n();
  return (
    <>
      {post.text && <p className="whitespace-pre-wrap break-words">{post.text}</p>}
      {post.imageUrl && <Image src={imageUrl(post.imageUrl)} width={720} height={440} unoptimized alt={t("Post attachment")} className="mt-3 h-56 w-full rounded-xl border border-[#E2E6EC] object-cover sm:h-64" />}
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

function PollCard({ poll, busy, onVote }: { poll: Poll; busy: boolean; onVote?: (optionId: string) => void }) {
  const { t } = useI18n();
  const showResults = poll.closed || Boolean(poll.votedOptionId) || !onVote;
  return <section aria-label={t("Poll")} className="space-y-3 rounded-xl border border-[#E2E6EC] p-4">
    <h3 className="font-semibold">{poll.question}</h3>
    {poll.options.map((option) => {
      const percent = poll.totalVotes ? Math.round(option.votes / poll.totalVotes * 100) : 0;
      return showResults ? (
        <div key={option.id} className="relative overflow-hidden rounded-full border border-[#E2E6EC]">
          <div aria-hidden="true" className="absolute inset-y-0 left-0 bg-[#EBF3FC]" style={{ width: percent + "%" }} />
          <div className="relative flex justify-between gap-3 px-3 py-2">
            <span>{option.label}{poll.votedOptionId === option.id && " ✓"}</span><span>{percent}%</span>
          </div>
        </div>
      ) : <button key={option.id} type="button" disabled={busy} onClick={() => onVote?.(option.id)}
        className="block w-full rounded-full border border-[#0A66C2] px-3 py-2 text-left font-semibold text-[#0A66C2] hover:bg-[#EBF3FC]">{option.label}</button>;
    })}
    <p className="text-sm text-[#525866]">{poll.totalVotes} {poll.totalVotes === 1 ? t("vote") : t("votes")} · {poll.closed ? t("Poll closed") : `${t("Ends")} ${new Date(poll.closesAt).toLocaleDateString()}`}</p>
  </section>;
}

export default function PostCard({ post, userId, onChange, onRemove, onCreate, expanded }: Props) {
  const { t } = useI18n();
  const [mode, setMode] = useState<"edit" | "repost" | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(Boolean(expanded));
  const [replyId, setReplyId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [mentions, setMentions] = useState<SearchResult[]>([]);
  const [suggestions, setSuggestions] = useState<SearchResult[]>([]);
  const commentInput = useRef<HTMLTextAreaElement>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const actionStyle = "flex min-w-0 items-center justify-center gap-1 rounded-lg px-1 py-2 text-xs font-medium text-[#525866] hover:bg-[#F8FAFC] disabled:opacity-50 sm:gap-2 sm:text-sm";
  const root = `/posts/${post.id}`;
  const mentionDraft = commentText.match(/(?:^|\s)@([\p{L}\p{N}'’ -]{1,60})$/u)?.[1];

  useEffect(() => {
    if (!commentsOpen || !mentionDraft?.trim() || mentions.length >= 5 ||
      mentions.some(({ title }) => mentionDraft.startsWith(title + " "))) return;
    let active = true;
    const params = new URLSearchParams({ q: mentionDraft.trim(), type: "people", limit: "5" });
    const timer = window.setTimeout(async () => {
      try {
        const people = await request<SearchResult[]>(`/search?${params}`);
        if (active) setSuggestions(people.filter((person) => person.id !== userId && !mentions.some((item) => item.id === person.id)));
      } catch {
        if (active) setSuggestions([]);
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [commentsOpen, mentionDraft, mentions, userId]);

  function selectMention(person: SearchResult) {
    if (!mentionDraft) return;
    const text = commentText.slice(0, -mentionDraft.length) + person.title + " ";
    if (text.length > 1000) return;
    setCommentText(text);
    setMentions([...mentions, person]);
    setSuggestions([]);
    commentInput.current?.focus();
  }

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
          setMentions([]);
          setSuggestions([]);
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
    void perform(root + "/comments", "POST", { text: commentText, parentId: replyId, mentionIds: mentions.map(({ id }) => id) });
  }

  async function sharePost() {
    const url = new URL(root, window.location.origin).href;
    setError("");
    try {
      if (navigator.share) {
        await navigator.share({ url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setError("Could not share this post.");
    }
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
        <details className="relative">
          <summary aria-label={t("Post options")} className="grid size-9 cursor-pointer list-none place-items-center rounded-full text-[#525866] hover:bg-[#F8FAFC]">
            <Icon name="more_horiz" />
          </summary>
          <div className="absolute right-0 z-10 min-w-40 space-y-1 rounded-xl border border-[#E2E6EC] bg-white p-2 shadow-md">
            <Link href={root} className={actionStyle}>{t("Open post")}</Link>
            <button type="button" aria-pressed={post.isSaved} disabled={busy} className={actionStyle + " w-full"} onClick={() => void perform(root + "/bookmark", "POST")}>{post.isSaved ? t("Unsave") : t("Save")}</button>
            <select aria-label={t("Reaction")} value={post.myReaction ?? ""} disabled={busy} className={actionStyle + " w-full bg-white"} onChange={(event) => void perform(root + "/reaction", "PUT", { type: event.target.value || null })}>
              <option value="">{t("No reaction")}</option>
              {reactionTypes.map((type) => <option key={type} value={type}>{t(type)}</option>)}
            </select>
            {post.authorId === userId && <>
              <button type="button" className={actionStyle + " w-full"} onClick={() => setMode("edit")}>{t("Edit")}</button>
              <button type="button" className={actionStyle + " w-full"} onClick={() => setConfirmDelete(!confirmDelete)}>{t("Delete")}</button>
            </>}
          </div>
        </details>
      </div>
      {confirmDelete && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-red-50 p-3 text-sm">
        <span>{t("Delete this post?")}</span>
        <button type="button" disabled={busy} onClick={() => void perform(root, "DELETE")} className="font-semibold text-red-700">{t("Delete post")}</button>
        <button type="button" onClick={() => setConfirmDelete(false)}>{t("Cancel")}</button>
      </div>}
      <PostBody post={post} />
      {post.poll && <PollCard poll={post.poll} busy={busy} onVote={(optionId) => void perform(root + "/poll/vote", "PUT", { optionId })} />}
      {post.original && <div className="space-y-3 rounded-xl border border-[#E2E6EC] p-3">
        {post.original.author && <Person person={post.original.author} />}
        <PostBody post={post.original} />
        {post.original.poll && <PollCard poll={post.original.poll} busy={busy} />}
      </div>}
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-[#525866]">
        {reactionTypes.filter((type) => post.reactionCounts[type]).map((type) => <span key={type} className="capitalize">{post.reactionCounts[type]} {t(type)}</span>)}
        <span>{post.comments.length}{" " + t("comments")}</span>
      </div>
      <div className="grid grid-cols-4 gap-1 border-t border-[#E2E6EC] pt-1">
        <button type="button" aria-pressed={post.myReaction === "like"} disabled={busy} className={actionStyle + " aria-pressed:text-[#0A66C2]"} onClick={() => void perform(root + "/reaction", "PUT", { type: post.myReaction === "like" ? null : "like" })}>
          <Icon name="thumb_up" size={17} />{post.myReaction === "like" ? t("Liked") : t("Like")}
        </button>
        <button type="button" aria-expanded={commentsOpen} className={actionStyle} onClick={() => setCommentsOpen(!commentsOpen)}><Icon name="chat_bubble" size={17} />{t("Comment")}</button>
        <button type="button" className={actionStyle} onClick={() => setMode("repost")}><Icon name="repeat" size={17} />{t("Repost")}</button>
        <button type="button" className={actionStyle} onClick={() => void sharePost()}><Icon name="send" size={17} />{copied ? t("Copied") : t("Send")}</button>
      </div>
      {error && <p role="alert" className="text-red-700">{t(error)}</p>}
      {commentsOpen && <section aria-label={t("Comments")} className="space-y-3">
        {post.comments.filter((comment) => !comment.parentId).map((comment) => (
          <div key={comment.id} className="space-y-2">
            <CommentText comment={comment} />
            <button type="button" className="text-sm font-medium text-[#0A66C2]" onClick={() => setReplyId(comment.id)}>{t("Reply")}</button>
            <div className="ml-3 space-y-2 border-l border-[#E2E6EC] pl-3 sm:ml-5">
              {post.comments.filter((item) => item.parentId === comment.id).map((reply) => <CommentText key={reply.id} comment={reply} />)}
            </div>
          </div>
        ))}
        <form onSubmit={submitComment} className="space-y-2">
          {replyId && <div className="flex gap-2 text-sm"><span>{t("Replying to a comment")}</span><button type="button" onClick={() => setReplyId(null)} className="text-[#0A66C2]">{t("Cancel reply")}</button></div>}
          <textarea ref={commentInput} aria-label={replyId ? t("Write a reply") : t("Write a comment")} placeholder={replyId ? t("Write a reply...") : t("Add a comment...")} maxLength={1000} rows={2} value={commentText} onChange={(event) => {
            const text = event.target.value;
            setCommentText(text);
            setSuggestions([]);
            if (mentions.some((person) => !text.includes("@" + person.title))) {
              setMentions(mentions.filter((person) => text.includes("@" + person.title)));
            }
          }} className={input} />
          {mentionDraft && suggestions.length > 0 && <ul aria-label={t("Mention suggestions")} className="divide-y divide-[#E2E6EC] rounded-xl border border-[#E2E6EC] bg-white">
            {suggestions.map((person) => <li key={person.id}>
              <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-[#F8FAFC]" onClick={() => selectMention(person)}>
                <span className="block font-semibold">{person.title}</span>
                {person.subtitle && <span className="block text-[#525866]">{person.subtitle}</span>}
              </button>
            </li>)}
          </ul>}
          <button type="submit" disabled={busy || !commentText.trim()} className={button}>{replyId ? t("Send reply") : t("Send comment")}</button>
        </form>
      </section>}
    </article>
  );
}
