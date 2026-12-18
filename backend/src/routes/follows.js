import { Router } from "express";
import { changeFollow, followStatus } from "../controllers/follows.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/:type/:id", requireAuth, followStatus);
router.post("/:type/:id", requireAuth, changeFollow);

export default router;
