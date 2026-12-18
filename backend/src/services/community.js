import { readData, updateData } from "../utils/db.js";

const groups = [
  { id: "design-systems-guild", title: "Design Systems Guild", description: "Discuss design tokens, component libraries, and design-to-code workflows." },
  { id: "product-leadership-forum", title: "Product Leadership Forum", description: "Exchange ideas about building products and leading teams." },
];

const events = [{
  id: "design-systems-summit",
  title: "Design Systems Summit 2026: Scaling Multi-Brand UI",
  description: "A discussion about scaling design tokens and component libraries across products and platforms.",
  location: "Online event",
  host: "Design Systems Guild",
}];

const catalog = { groups, events };
const membershipFile = "community-memberships.json";

function entryView(entry, type, rows, userId) {
  const members = rows.filter((row) => row.type === type && row.entryId === entry.id);
  return { ...entry, memberCount: members.length, joined: members.some((row) => row.userId === userId) };
}

export async function listCommunity(type, userId) {
  const memberships = await readData(membershipFile);
  return catalog[type].map((entry) => entryView(entry, type, memberships, userId));
}

export async function updateMembership(type, entryId, userId, joined) {
  const entry = catalog[type].find((item) => item.id === entryId);
  if (!entry) throw Object.assign(new Error("This community item was not found."), { status: 404 });
  return updateData(membershipFile, (rows) => {
    const index = rows.findIndex((row) => row.type === type && row.entryId === entryId && row.userId === userId);
    if (joined && index === -1) rows.push({ type, entryId, userId });
    if (!joined && index !== -1) rows.splice(index, 1);
    return entryView(entry, type, rows, userId);
  });
}

export async function canPostInGroup(groupId, userId) {
  const memberships = await readData(membershipFile);
  return memberships.some((row) => row.type === "groups" && row.entryId === groupId && row.userId === userId);
}
