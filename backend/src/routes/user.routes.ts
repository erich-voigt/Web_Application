import { Router } from "express";
import {
  approveUserAccount,
  listDirectory,
  listPendingUsers,
  listUsers,
  rejectUserAccount,
} from "../controllers/user.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

// Any logged-in user: names of approved users, to pick who to share a resource with.
router.get("/directory", requireAuth, listDirectory);

// Everything below is admin-only.
router.use(requireAuth, requireRole("admin"));

router.get("/", listUsers);
router.get("/pending", listPendingUsers);
router.post("/:id/approve", approveUserAccount);
router.post("/:id/reject", rejectUserAccount);

export default router;
