import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { moderationService } from "../services/moderation.service";
import { AppError } from "../middleware/error.middleware";

export class AdminController {
  /**
   * GET /api/admin/reports
   */
  public async getReports(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const status = req.query.status ? String(req.query.status) : undefined;
      const page = req.query.page ? parseInt(String(req.query.page), 10) : 1;
      const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 50;

      const result = await moderationService.getReports(
        clerkUserId,
        status,
        page,
        limit
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/admin/reports/:reportId
   */
  public async getReportById(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const reportId = String(req.params.reportId);
      const report = await moderationService.getReportById(clerkUserId, reportId);
      return res.status(200).json(report);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * PATCH /api/admin/challenges/:challengeId/moderation
   */
  public async moderateChallenge(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const challengeId = String(req.params.challengeId);
      const result = await moderationService.moderateChallenge(
        clerkUserId,
        challengeId,
        req.body
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/admin/stats
   */
  public async getStats(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const stats = await moderationService.getModerationStats(clerkUserId);
      return res.status(200).json(stats);
    } catch (error) {
      return next(error);
    }
  }
}

export const adminController = new AdminController();
