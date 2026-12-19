import { Router } from "express";
import { login, me, register } from "../controllers/auth.js";
import { requireAuth } from "../middleware/auth.js";

import { limitLogin } from "../middleware/loginRateLimit.js";

const router = Router();

router.post("/register", register);
router.post("/login", limitLogin, login);
router.get("/me", requireAuth, me);

export default router;

