import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { aiInsightsService } from "../services/ai-insights.service";
import { AppError } from "../middleware/error.middleware";

export class InsightsController {
  public async getUserInsights(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const insights = await aiInsightsService.getUserInsights(clerkUserId);
      return res.status(200).json(insights);
    } catch (error) {
      return next(error);
    }
  }

  public async refreshInsights(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const refreshed = await aiInsightsService.refreshInsights(clerkUserId);
      return res.status(200).json({
        summary: refreshed.summary,
        strengths: refreshed.strengths || [],
        weakAreas: refreshed.weakAreas || [],
        recommendations: refreshed.recommendations || [],
        difficultyRecommendation: refreshed.difficultyRecommendation,
        updatedAt: refreshed.updatedAt,
      });
    } catch (error) {
      return next(error);
    }
  }
}

export const insightsController = new InsightsController();
