import { Router } from "express";
import { leaderboardController } from "../controllers/leaderboard.controller";
import { requireAuthMiddleware } from "../middleware/auth.middleware";

const router = Router();

// Public global leaderboard discovery (unauthenticated allowed)
router.get("/global", (req, res, next) =>
  leaderboardController.getGlobal(req, res, next)
);

// Protected team-specific leaderboard (authenticated members only)
router.get("/teams/:teamId", requireAuthMiddleware, (req, res, next) =>
  leaderboardController.getTeamLeaderboard(req, res, next)
);

export default router;
