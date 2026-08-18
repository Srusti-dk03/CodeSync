import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { masteryService } from "../services/mastery.service";
import { AppError } from "../middleware/error.middleware";

export class MasteryController {
  public async getMasteryScore(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const mastery = await masteryService.getMasteryScore(clerkUserId);
      return res.status(200).json(mastery);
    } catch (error) {
      return next(error);
    }
  }

  public async getMasteryHistory(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const history = await masteryService.getMasteryHistory(clerkUserId);
      return res.status(200).json(history);
    } catch (error) {
      return next(error);
    }
  }
}

export const masteryController = new MasteryController();
