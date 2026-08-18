import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { leaderboardService } from "../services/leaderboard.service";
import { AppError } from "../middleware/error.middleware";

export class LeaderboardController {
  public async getGlobal(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const metric = String(req.query.metric || "problemsSolved");
      const page = parseInt(String(req.query.page || "1"), 10);
      const limit = parseInt(String(req.query.limit || "50"), 10);

      const result = await leaderboardService.getGlobalLeaderboard(
        metric,
        page,
        limit
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async getTeamLeaderboard(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const teamId = String(req.params.teamId);
      const metric = String(req.query.metric || "problemsSolved");

      const entries = await leaderboardService.getTeamLeaderboard(
        clerkUserId,
        teamId,
        metric
      );
      return res.status(200).json(entries);
    } catch (error) {
      return next(error);
    }
  }
}

export const leaderboardController = new LeaderboardController();
