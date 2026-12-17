import express, { Router } from "express";
import { downloadResource } from "../controllers/download.controller.js";
import {
  getSharing,
  listResources,
  removeResource,
  renameResource,
  updateSharing,
  uploadResource,
} from "../controllers/resource.controller.js";
import { MAX_UPLOAD_BYTES } from "../config/storage.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);

router.get("/", listResources);
// The file itself is sent as the raw request body (no multipart library needed).
router.post(
  "/",
  express.raw({ type: "application/octet-stream", limit: MAX_UPLOAD_BYTES }),
  uploadResource,
);
router.get("/:id/download", downloadResource); // also answers HEAD
router.patch("/:id", renameResource);
router.delete("/:id", removeResource);
router.get("/:id/sharing", getSharing);
router.put("/:id/sharing", updateSharing);

export default router;
