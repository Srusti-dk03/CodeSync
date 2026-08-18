import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { badgeService } from "../services/badge.service";
import { AppError } from "../middleware/error.middleware";

export class BadgeController {
  public async getUserBadges(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const badges = await badgeService.getUserBadges(clerkUserId);
      return res.status(200).json(badges);
    } catch (error) {
      return next(error);
    }
  }
}

export const badgeController = new BadgeController();
