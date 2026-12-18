import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getPreferences, savePreferences } from "../services/preferences.js";

const router = Router();
router.use(requireAuth);
router.get("/", async (req, res) => res.json(await getPreferences(req.user.id)));
router.patch("/", async (req, res) => res.json(await savePreferences(req.user.id, req.body)));
export default router;
