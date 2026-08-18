import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { activityService } from "../services/activity.service";
import { AppError } from "../middleware/error.middleware";

export class ActivityController {
  public async getUserActivity(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const limit = parseInt(String(req.query.limit || "20"), 10);
      const activities = await activityService.getUserActivity(clerkUserId, limit);
      return res.status(200).json(activities);
    } catch (error) {
      return next(error);
    }
  }

  public async getTeamActivity(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const teamId = String(req.params.teamId);
      const limit = parseInt(String(req.query.limit || "20"), 10);
      const activities = await activityService.getTeamActivity(clerkUserId, teamId, limit);
      return res.status(200).json(activities);
    } catch (error) {
      return next(error);
    }
  }
}

export const activityController = new ActivityController();
