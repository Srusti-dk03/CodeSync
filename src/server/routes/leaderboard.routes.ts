import { Router } from "express";
import { leaderboardController } from "../controllers/leaderboard.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.use(requireAuthMiddleware);

router.get("/global", (req, res, next) =>
  leaderboardController.getGlobal(req, res, next)
);

router.get("/teams/:teamId", (req, res, next) =>
  leaderboardController.getTeamLeaderboard(req, res, next)
);

export default router;
