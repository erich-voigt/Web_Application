import { Router } from "express";
import {
  approveUserAccount,
  listPendingUsers,
  listUsers,
  rejectUserAccount,
} from "../controllers/user.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

// Everything under /api/users is admin-only.
router.use(requireAuth, requireRole("admin"));

router.get("/", listUsers);
router.get("/pending", listPendingUsers);
router.post("/:id/approve", approveUserAccount);
router.post("/:id/reject", rejectUserAccount);

export default router;
