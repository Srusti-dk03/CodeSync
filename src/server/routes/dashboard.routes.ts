import { Router } from "express";
import { leetCodeController } from "../controllers/leetcode.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.get("/", requireAuthMiddleware, (req, res, next) =>
  leetCodeController.getDashboard(req, res, next)
);

export default router;
