import { Router } from "express";
import { listResources } from "../controllers/resource.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.get("/", listResources);

export default router;
