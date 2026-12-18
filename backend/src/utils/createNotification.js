import { randomUUID } from "node:crypto";
import { getSocketServer } from "../socket.js";
import { updateData } from "./db.js";
import { allowsNotification } from "../services/preferences.js";

export async function createNotification(userId, type, fromUserId, entityId) {
  if (userId === fromUserId) return;
  const notification = {
    id: randomUUID(), userId, type, fromUserId, entityId, read: false,
    createdAt: new Date().toISOString(),
  };

  try {
    if (!(await allowsNotification(userId, type))) return;
    await updateData("notifications.json", (rows) => { rows.push(notification); });
    getSocketServer()?.to(userId).emit("notification:new", notification);
  } catch (error) {
    console.error("Notification delivery failed", error);
  }
}
