import { Router } from "express";
import * as posts from "../controllers/posts.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);
router.get("/", posts.list);
router.post("/", posts.create);
router.get("/:id", posts.get);
router.patch("/:id", posts.edit);
router.delete("/:id", posts.remove);
router.put("/:id/reaction", posts.react);
router.put("/:id/poll/vote", posts.vote);
router.post("/:id/comments", posts.comment);
router.post("/:id/bookmark", posts.bookmark);

export default router;
