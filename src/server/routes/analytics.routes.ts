import { Router } from "express";
import { analyticsController } from "../controllers/analytics.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuthMiddleware);

router.get("/", (req, res, next) =>
  analyticsController.getUserAnalytics(req, res, next)
);

export default router;
