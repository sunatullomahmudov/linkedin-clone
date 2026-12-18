import { randomUUID } from "node:crypto";
import { readData, updateData } from "../utils/db.js";

const followsFile = "follows.json";

function matchesPair(connection, first, second) {
  return (connection.senderId === first && connection.receiverId === second) ||
    (connection.senderId === second && connection.receiverId === first);
}

export function personSummary(user) {
  return { id: user.id, firstName: user.firstName, lastName: user.lastName, headline: user.headline ?? "", avatarUrl: user.avatarUrl ?? "" };
}

export async function getSuggestions(userId) {
  const [users, connections] = await Promise.all([readData("users.json"), readData("connections.json")]);
  const neighbors = new Map();
  const excluded = new Set([userId]);

  for (const { senderId, receiverId, status } of connections) {
    if (status !== "declined" && senderId === userId) excluded.add(receiverId);
    if (status !== "declined" && receiverId === userId) excluded.add(senderId);
    if (status !== "accepted") continue;
    if (!neighbors.has(senderId)) neighbors.set(senderId, new Set());
    if (!neighbors.has(receiverId)) neighbors.set(receiverId, new Set());
    neighbors.get(senderId).add(receiverId);
    neighbors.get(receiverId).add(senderId);
  }

  const ownConnections = neighbors.get(userId) ?? new Set();

  return users.filter((user) => !excluded.has(user.id)).map((user) => ({
    ...personSummary(user),
    mutualCount: [...(neighbors.get(user.id) ?? [])].filter((id) => ownConnections.has(id)).length,
  })).sort((a, b) => b.mutualCount - a.mutualCount || a.firstName.localeCompare(b.firstName));
}

export async function getRelationship(viewerId, userId) {
  const [connections, follows] = await Promise.all([readData("connections.json"), readData(followsFile)]);
  const connection = connections.find((item) => item.status !== "declined" && matchesPair(item, viewerId, userId));
  const connectionCount = connections.filter((item) => item.status === "accepted" && (item.senderId === userId || item.receiverId === userId)).length;
  const followers = follows.filter((item) => item.targetType === "user" && item.targetId === userId);

  return { connection: connection ?? null, connectionCount, followerCount: followers.length, following: followers.some((item) => item.followerId === viewerId) };
}

export async function getFollowStatus(followerId, targetType, targetId) {
  const followers = (await readData(followsFile)).filter((item) => item.targetType === targetType && item.targetId === targetId);
  return { following: followers.some((item) => item.followerId === followerId), followerCount: followers.length };
}

export async function toggleFollow(followerId, targetType, targetId) {
  const fileName = targetType === "user" ? "users.json" : "companies.json";
  if (targetType === "user" && followerId === targetId) {
    throw Object.assign(new Error("You cannot follow yourself."), { status: 400 });
  }
  if (!(await readData(fileName)).some((item) => item.id === targetId)) {
    throw Object.assign(new Error("Follow target not found."), { status: 404 });
  }

  return updateData(followsFile, (follows) => {
    const matchesTarget = (item) => item.targetType === targetType && item.targetId === targetId;
    const index = follows.findIndex((item) => matchesTarget(item) && item.followerId === followerId);
    if (index === -1) {
      follows.push({ id: randomUUID(), followerId, targetType, targetId, createdAt: new Date().toISOString() });
    } else {
      follows.splice(index, 1);
    }
    return { following: index === -1, followerCount: follows.filter(matchesTarget).length };
  });
}
