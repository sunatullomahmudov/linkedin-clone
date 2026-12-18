import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { toggleCompanyFollow } from "../controllers/career.js";
const router=Router();
router.post("/:id",requireAuth,toggleCompanyFollow);
export default router;
