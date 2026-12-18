import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { personSummary } from "../services/social.js";
import { readData, updateData } from "../utils/db.js";

const router = Router();
const file = "notifications.json";
router.use(requireAuth);

router.get("/", async (request, response) => {
  const [rows, users] = await Promise.all([readData(file), readData("users.json")]);
  const people = new Map(users.map((user) => [user.id, personSummary(user)]));
  const items = rows.filter((row) => row.userId === request.user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  response.json({
    unread: items.filter((row) => !row.read).length,
    items: items.map((row) => ({ ...row, actor: people.get(row.fromUserId) ?? null })),
  });
});

router.patch("/read-all", async (request, response) => {
  await updateData(file, (rows) => {
    for (const row of rows) if (row.userId === request.user.id) row.read = true;
  });
  response.status(204).end();
});

router.patch("/:id/read", async (request, response) => {
  const found = await updateData(file, (rows) => {
    const row = rows.find((item) => item.id === request.params.id && item.userId === request.user.id);
    if (row) row.read = true;
    return Boolean(row);
  });
  if (!found) return response.status(404).json({ message: "Notification not found." });
  response.status(204).end();
});

export default router;
