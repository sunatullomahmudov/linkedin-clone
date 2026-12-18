import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { list,messages } from "../controllers/conversations.js";
const router=Router();
router.use(requireAuth);
router.get("/",list);
router.get("/:userId/messages",messages);
export default router;
