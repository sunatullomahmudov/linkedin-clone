import { Router } from "express";
import { getUser, updateMe } from "../controllers/users.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/:id", requireAuth, getUser);
router.put("/me", requireAuth, updateMe);

export default router;
