import { Router } from "express";
import { masteryController } from "../controllers/mastery.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuthMiddleware);

router.get("/", (req, res, next) => masteryController.getMasteryScore(req, res, next));
router.get("/history", (req, res, next) =>
  masteryController.getMasteryHistory(req, res, next)
);

export default router;
