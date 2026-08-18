import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { notificationService } from "../services/notification.service";
import { AppError } from "../middleware/error.middleware";

export class NotificationController {
  public async getUserNotifications(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const limit = parseInt(String(req.query.limit || "30"), 10);
      const result = await notificationService.getUserNotifications(clerkUserId, limit);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async markAsRead(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const notificationId = String(req.params.id);
      await notificationService.markAsRead(clerkUserId, notificationId);
      return res.status(200).json({ success: true });
    } catch (error) {
      return next(error);
    }
  }

  public async markAllAsRead(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      await notificationService.markAllAsRead(clerkUserId);
      return res.status(200).json({ success: true });
    } catch (error) {
      return next(error);
    }
  }
}

export const notificationController = new NotificationController();
