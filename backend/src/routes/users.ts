import { Router } from "express";
import { listAgents } from "../controllers/userController.js";
import { requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/agents", requireRole("agent"), listAgents);

export default router;
