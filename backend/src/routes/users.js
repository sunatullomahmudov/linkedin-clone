import { Router } from "express";
import { getUser, getUserSuggestions, updateMe } from "../controllers/users.js";
import { addSkill, createHistory, deleteHistory, deleteSkill, endorse, getPosts, getViews, updateHistory } from "../controllers/profileDetails.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.get("/suggestions", getUserSuggestions);
router.get("/me/views", getViews);
router.put("/me", updateMe);

router.post("/me/experience", createHistory("experience"));
router.put("/me/experience/:entryId", updateHistory("experience"));
router.delete("/me/experience/:entryId", deleteHistory("experience"));
router.post("/me/education", createHistory("education"));
router.delete("/me/education/:entryId", deleteHistory("education"));
router.post("/me/skills", addSkill);
router.delete("/me/skills/:name", deleteSkill);

router.get("/:id/posts", getPosts);
router.post("/:id/skills/:name/endorse", endorse);
router.get("/:id", getUser);

export default router;
