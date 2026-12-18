import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { listCommunity, updateMembership } from "../services/community.js";

const router = Router();
router.use(requireAuth);

for (const type of ["groups", "events"]) {
  router.get(`/${type}`, async (req, res) => res.json(await listCommunity(type, req.user.id)));
  router.put(`/${type}/:id/membership`, async (req, res) => {
    if (typeof req.body?.joined !== "boolean") return res.status(400).json({ message: "Choose a membership state." });
    res.json(await updateMembership(type, req.params.id, req.user.id, req.body.joined));
  });
}

export default router;
