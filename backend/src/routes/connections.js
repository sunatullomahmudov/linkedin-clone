import { Router } from "express";
import {
  acceptRequest,
  createRequest,
  declineRequest,
  deleteConnection,
  getConnections,
  getRequests,
  getSentRequests,
} from "../controllers/connections.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", getConnections);
router.get("/requests", getRequests);
router.get("/sent", getSentRequests);
router.post("/:userId", createRequest);
router.put("/:id/accept", acceptRequest);
router.put("/:id/decline", declineRequest);
router.delete("/:id", deleteConnection);

export default router;
