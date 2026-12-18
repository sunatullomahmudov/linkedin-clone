import { Router } from "express";
import multer from "multer";
import { uploadImage } from "../controllers/uploads.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 1 } });

router.post("/image", requireAuth, upload.single("image"), uploadImage);

export default router;
