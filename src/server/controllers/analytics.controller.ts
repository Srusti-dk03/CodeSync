import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { analyticsService } from "../services/analytics.service";
import { AppError } from "../middleware/error.middleware";

export class AnalyticsController {
  public async getUserAnalytics(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const analytics = await analyticsService.getUserAnalytics(clerkUserId);
      return res.status(200).json(analytics);
    } catch (error) {
      return next(error);
    }
  }
}

export const analyticsController = new AnalyticsController();
