import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as c from "../controllers/career.js";
const router = Router();
router.use(requireAuth);
router.get("/me",requireRole("user"),c.myApplications);
router.put("/:id/status",requireRole("recruiter"),c.changeStatus);
export default router;
