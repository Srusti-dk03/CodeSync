import { Router } from "express";
import { activityController } from "../controllers/activity.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuthMiddleware);

router.get("/", (req, res, next) => activityController.getUserActivity(req, res, next));
router.get("/teams/:teamId", (req, res, next) =>
  activityController.getTeamActivity(req, res, next)
);

export default router;
