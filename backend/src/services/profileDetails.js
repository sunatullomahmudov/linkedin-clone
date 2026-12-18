import { randomUUID } from "node:crypto";
import { readData, updateData } from "../utils/db.js";
import { personSummary } from "./social.js";

const usersFile = "users.json";
const viewsFile = "profileViews.json";

function profileError(status, message) {
  return Object.assign(new Error(message), { status });
}

function text(value, name, required = false) {
  if (value == null && !required) return "";
  if (typeof value !== "string" || (required && !value.trim())) {
    throw profileError(400, `Enter a valid ${name}.`);
  }
  return value.trim();
}

function changeUser(userId, change) {
  return updateData(usersFile, (users) => {
    const user = users.find((item) => item.id === userId);
    if (!user) throw profileError(404, "Profile not found.");
    return change(user);
  });
}

export function saveHistory(userId, section, entryId, body) {
  const entry = section === "experience"
    ? { title: text(body.title, "title", true), company: text(body.company, "company", true), description: text(body.description, "description") }
    : { school: text(body.school, "school", true), degree: text(body.degree, "degree") };

  entry.startDate = text(body.startDate, "start date");
  entry.endDate = text(body.endDate, "end date");
  for (const date of [entry.startDate, entry.endDate]) {
    if (date && !/^\d{4}-(0[1-9]|1[0-2])$/.test(date)) throw profileError(400, "Use a valid month and year.");
  }
  if (entry.startDate && entry.endDate && entry.endDate < entry.startDate) {
    throw profileError(400, "End date must be after the start date.");
  }

  return changeUser(userId, (user) => {
    const entries = user[section] ??= [];
    if (!entryId) {
      entries.push({ id: randomUUID(), ...entry });
    } else {
      const item = entries.find((record) => record.id === entryId);
      if (!item) throw profileError(404, "Entry not found.");
      Object.assign(item, entry);
    }
    return entries;
  });
}

export function removeHistory(userId, section, entryId) {
  return changeUser(userId, (user) => {
    const entries = user[section] ?? [];
    const index = entries.findIndex((record) => record.id === entryId);
    if (index === -1) throw profileError(404, "Entry not found.");
    entries.splice(index, 1);
    return entries;
  });
}

export function changeSkill(userId, value, remove) {
  const name = text(value, "skill", true);
  return changeUser(userId, (user) => {
    const skills = user.skills ??= [];
    const index = skills.findIndex((skill) => skill.name.toLowerCase() === name.toLowerCase());
    if (remove) {
      if (index === -1) throw profileError(404, "Skill not found.");
      skills.splice(index, 1);
    } else {
      if (index !== -1) throw profileError(409, "This skill already exists.");
      skills.push({ name, endorsedBy: [] });
    }
    return skills;
  });
}

export async function endorseSkill(viewerId, userId, name) {
  const connections = await readData("connections.json");
  const connected = connections.some(({ senderId, receiverId, status }) => status === "accepted" &&
    ((senderId === viewerId && receiverId === userId) || (senderId === userId && receiverId === viewerId)));
  if (!connected) throw profileError(403, "Only connections can endorse this skill.");

  return changeUser(userId, (user) => {
    const skill = (user.skills ?? []).find((item) => item.name === name);
    if (!skill) throw profileError(404, "Skill not found.");
    const endorsements = skill.endorsedBy ??= [];
    const index = endorsements.indexOf(viewerId);
    if (index === -1) endorsements.push(viewerId);
    else endorsements.splice(index, 1);
    return user.skills;
  });
}

export function recordProfileView(profileId, viewerId) {
  if (profileId === viewerId) return;

  return updateData(viewsFile, (views) => {
    const existing = views.find((item) => item.profileId === profileId && item.viewerId === viewerId);
    const createdAt = new Date().toISOString();
    if (existing) {
      existing.createdAt = createdAt;
    } else {
      views.push({ id: randomUUID(), profileId, viewerId, createdAt });
    }
  });
}

export async function getProfileViews(userId) {
  const [views, users] = await Promise.all([readData(viewsFile), readData(usersFile)]);
  const byId = new Map(users.map((user) => [user.id, user]));
  const ownViews = views.filter((item) => item.profileId === userId);
  ownViews.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return {
    count: ownViews.length,
    recent: ownViews.filter((item) => byId.has(item.viewerId)).slice(0, 5).map((item) => ({
      ...personSummary(byId.get(item.viewerId)), viewedAt: item.createdAt,
    })),
  };
}

export async function getProfilePosts(id) {
  const posts = await readData("posts.json");
  return posts.filter((post) => post.authorId === id)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map(({ id, authorId, text, content, imageUrl, createdAt }) => ({ id, authorId, text: text ?? content ?? "", imageUrl, createdAt }));
}
