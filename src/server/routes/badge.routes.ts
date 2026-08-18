import { Router } from "express";
import { badgeController } from "../controllers/badge.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.get("/", requireAuthMiddleware, (req, res, next) =>
  badgeController.getUserBadges(req, res, next)
);

export default router;
