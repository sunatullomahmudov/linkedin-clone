import { randomUUID } from "node:crypto";
import { readData, updateData } from "../utils/db.js";
import { personSummary } from "./social.js";
import { createNotification } from "../utils/createNotification.js";
import { canPostInGroup } from "./community.js";

const file = "posts.json";
const reactions = ["like", "celebrate", "support", "love", "insightful", "funny"];

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function postById(posts, id) {
  const post = posts.find((item) => item.id === id);
  if (!post) fail(404, "Post not found.");
  return post;
}

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function imagePath(value) {
  const imageUrl = cleanText(value);
  if (imageUrl && !/^\/uploads\/images\/[0-9a-f-]+\.(png|jpg|webp)$/.test(imageUrl)) {
    fail(400, "Choose an uploaded image.");
  }
  return imageUrl;
}

function tags(text) {
  return [...new Set([...text.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((match) => match[1].toLowerCase()))];
}

function createPoll(body) {
  if (body == null) return null;
  const question = cleanText(body.question);
  const labels = Array.isArray(body.options) ? body.options.map(cleanText) : [];
  const days = body.days;
  if (!question || question.length > 140 || labels.length < 2 || labels.length > 4 ||
    labels.some((label) => !label || label.length > 30) ||
    new Set(labels.map((label) => label.toLowerCase())).size !== labels.length ||
    ![1, 3, 7, 14].includes(days)) {
    fail(400, "Enter a question, 2 to 4 unique options, and a valid duration.");
  }
  return {
    question,
    options: labels.map((label) => ({ id: randomUUID(), label })),
    closesAt: new Date(Date.now() + days * 86_400_000).toISOString(),
    votes: [],
  };
}

function pollView(poll, viewerId) {
  if (!poll) return null;
  const { question, options, closesAt, votes } = poll;
  return {
    question, closesAt, closed: Date.parse(closesAt) <= Date.now(),
    votedOptionId: votes.find((vote) => vote.userId === viewerId)?.optionId ?? null,
    totalVotes: votes.length,
    options: options.map((option) => ({
      ...option, votes: votes.filter((vote) => vote.optionId === option.id).length,
    })),
  };
}

function authorMap(users) {
  return new Map(users.map((user) => [user.id, personSummary(user)]));
}

function postView(post, viewerId, authors, byId, includeOriginal = true) {
  const postReactions = post.reactions ?? [];
  const comments = post.comments ?? [];
  const original = includeOriginal && post.repostId ? byId.get(post.repostId) : undefined;
  return {
    id: post.id,
    authorId: post.authorId,
    author: authors.get(post.authorId) ?? null,
    text: post.text ?? post.content ?? "",
    imageUrl: post.imageUrl ?? "",
    hashtags: post.hashtags ?? tags(post.text ?? post.content ?? ""),
    createdAt: post.createdAt,
    repostId: post.repostId ?? null,
    original: original ? postView(original, viewerId, authors, byId, false) : null,
    poll: pollView(post.poll, viewerId),
    groupId: post.groupId ?? null,
    isSaved: (post.savedBy ?? []).includes(viewerId),
    myReaction: postReactions.find((item) => item.userId === viewerId)?.type ?? null,
    reactionCounts: Object.fromEntries(reactions.map((type) => [type, postReactions.filter((item) => item.type === type).length])),
    comments: comments.map((comment) => ({ ...comment, author: authors.get(comment.authorId) ?? null })),
  };
}

export async function getPost(id, viewerId) {
  const [posts, users] = await Promise.all([readData(file), readData("users.json")]);
  return postView(postById(posts, id), viewerId, authorMap(users), new Map(posts.map((post) => [post.id, post])));
}

export async function listPosts(viewerId, query) {
  const [posts, users, connections, follows] = await Promise.all([
    readData(file), readData("users.json"), readData("connections.json"), readData("follows.json"),
  ]);
  const people = new Set([viewerId]);
  for (const connection of connections) {
    if (connection.status !== "accepted") continue;
    if (connection.senderId === viewerId) people.add(connection.receiverId);
    if (connection.receiverId === viewerId) people.add(connection.senderId);
  }
  for (const follow of follows) {
    if (follow.followerId === viewerId && follow.targetType === "user") people.add(follow.targetId);
  }
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = 10;
  const tag = cleanText(query.hashtag).replace(/^#/, "").toLowerCase();
  const filtered = posts.filter((post) => {
    if (query.groupId && post.groupId !== query.groupId) return false;
    if (!query.groupId && query.saved !== "true" && post.groupId) return false;
    if (query.saved === "true" && !(post.savedBy ?? []).includes(viewerId)) return false;
    if (query.filter === "network" && !people.has(post.authorId)) return false;
    return !tag || (post.hashtags ?? tags(post.text ?? post.content ?? "")).includes(tag);
  }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const byId = new Map(posts.map((post) => [post.id, post]));
  const authors = authorMap(users);
  return {
    posts: filtered.slice((page - 1) * limit, page * limit).map((post) => postView(post, viewerId, authors, byId)),
    page, hasMore: filtered.length > page * limit,
  };
}

export async function createPost(userId, body = {}) {
  const text = cleanText(body.text);
  const imageUrl = imagePath(body.imageUrl);
  const poll = createPoll(body.poll);
  if (poll && (imageUrl || body.repostId)) fail(400, "A poll cannot include an image or a repost.");
  if (text.length > 3000) fail(400, "Use at most 3000 characters.");
  const post = { id: randomUUID(), authorId: userId, text, imageUrl, hashtags: tags(text), createdAt: new Date().toISOString() };
  if (body.groupId) {
    if (!(await canPostInGroup(body.groupId, userId))) fail(403, "Join the group before posting.");
    post.groupId = body.groupId;
  }
  if (poll) post.poll = poll;
  const original = await updateData(file, (posts) => {
    let source;
    if (body.repostId) {
      source = postById(posts, body.repostId);
      if (source.repostId) source = postById(posts, source.repostId);
      post.repostId = source.id;
      post.hashtags = [...new Set([...post.hashtags, ...(source.hashtags ?? [])])];
    }
    if (!text && !imageUrl && !source && !poll) fail(400, "Write something, add an image, or create a poll.");
    posts.push(post);
    return source;
  });
  if (original) await createNotification(original.authorId, "repost", userId, original.id);
  return getPost(post.id, userId);
}

export async function editPost(id, userId, body = {}) {
  await updateData(file, (posts) => {
    const post = postById(posts, id);
    if (post.authorId !== userId) fail(403, "Only the author can edit this post.");
    const text = Object.hasOwn(body, "text") ? cleanText(body.text) : post.text ?? post.content ?? "";
    const imageUrl = Object.hasOwn(body, "imageUrl") ? imagePath(body.imageUrl) : post.imageUrl;
    if (text.length > 3000) fail(400, "Use at most 3000 characters.");
    if (post.poll && imageUrl) fail(400, "A poll cannot include an image.");
    if (!text && !imageUrl && !post.repostId && !post.poll) fail(400, "Write something or add an image.");
    post.text = text;
    post.imageUrl = imageUrl ?? "";
    const source = posts.find((item) => item.id === post.repostId);
    post.hashtags = [...new Set([...tags(text), ...(source?.hashtags ?? [])])];
  });
  return getPost(id, userId);
}

export async function voteOnPoll(id, userId, optionId) {
  await updateData(file, (posts) => {
    const { poll } = postById(posts, id);
    if (!poll) fail(404, "Poll not found.");
    if (Date.parse(poll.closesAt) <= Date.now()) fail(409, "This poll has ended.");
    if (!poll.options.some((option) => option.id === optionId)) fail(400, "Choose a poll option.");
    const vote = poll.votes.find((item) => item.userId === userId);
    if (vote && vote.optionId !== optionId) fail(409, "You already voted in this poll.");
    if (!vote) poll.votes.push({ userId, optionId });
  });
  return getPost(id, userId);
}

export function removePost(id, userId) {
  return updateData(file, (posts) => {
    const post = postById(posts, id);
    if (post.authorId !== userId) fail(403, "Only the author can delete this post.");
    for (let index = posts.length - 1; index >= 0; index--) {
      if (posts[index].id === id || posts[index].repostId === id) posts.splice(index, 1);
    }
  });
}

export async function reactToPost(id, userId, type) {
  if (type !== null && !reactions.includes(type)) fail(400, "Unknown reaction.");
  const recipient = await updateData(file, (posts) => {
    const post = postById(posts, id);
    const list = post.reactions ??= [];
    const index = list.findIndex((item) => item.userId === userId);
    if (type === null) {
      if (index !== -1) list.splice(index, 1);
      return null;
    }
    if (index !== -1) {
      if (list[index].type === type) return null;
      list[index].type = type;
      return null;
    }
    list.push({ userId, type });
    return post.authorId;
  });
  if (recipient) await createNotification(recipient, "reaction", userId, id);
  return getPost(id, userId);
}

export async function addComment(id, userId, body = {}) {
  const text = cleanText(body.text);
  if (!text || text.length > 1000) fail(400, "Write a comment up to 1000 characters.");
  const mentionIds = Array.isArray(body.mentionIds)
    ? new Set(body.mentionIds.filter((value) => typeof value === "string").slice(0, 5))
    : new Set();
  const mentioned = new Set();
  if (mentionIds.size) {
    for (const user of await readData("users.json")) {
      if (!mentionIds.has(user.id) || user.id === userId) continue;
      const name = [user.firstName, user.lastName].join(" ").trim();
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const tag = new RegExp(`(^|[^\\p{L}\\p{N}_@])@${escaped}(?![\\p{L}\\p{N}_])`, "iu");
      if (name && tag.test(text)) mentioned.add(user.id);
    }
  }
  const target = await updateData(file, (posts) => {
    const post = postById(posts, id);
    const comments = post.comments ??= [];
    const parent = body.parentId ? comments.find((item) => item.id === body.parentId) : null;
    if (body.parentId && (!parent || parent.parentId)) fail(400, "Reply to a top-level comment.");
    comments.push({ id: randomUUID(), authorId: userId, text, parentId: parent?.id ?? null, createdAt: new Date().toISOString() });
    return [...new Set([post.authorId, parent?.authorId].filter(Boolean))];
  });
  await Promise.all([
    ...target.filter((recipient) => !mentioned.has(recipient)).map((recipient) => createNotification(recipient, "comment", userId, id)),
    ...[...mentioned].map((recipient) => createNotification(recipient, "mention", userId, id)),
  ]);
  return getPost(id, userId);
}

export async function toggleBookmark(id, userId) {
  await updateData(file, (posts) => {
    const post = postById(posts, id);
    const saved = post.savedBy ??= [];
    const index = saved.indexOf(userId);
    if (index === -1) saved.push(userId);
    else saved.splice(index, 1);
  });
  return getPost(id, userId);
}
