import { Router } from "express";
import { insightsController } from "../controllers/insights.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";
import { aiLimiter } from "../middleware/rate-limit.middleware";

const router = Router();

router.use(requireAuthMiddleware);

router.get("/", (req, res, next) => insightsController.getUserInsights(req, res, next));
router.post("/refresh", aiLimiter, (req, res, next) =>
  insightsController.refreshInsights(req, res, next)
);

export default router;
