import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { verificationService } from "../services/verification.service";
import { AppError } from "../middleware/error.middleware";

export class VerificationController {
  public async createVerification(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const verification = await verificationService.createVerification(clerkUserId, req.body);
      return res.status(201).json(verification);
    } catch (error) {
      return next(error);
    }
  }

  public async submitAnswer(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const verificationId = String(req.params.verificationId);
      const { questionId, answer } = req.body;

      if (!questionId || typeof questionId !== "string") {
        return next(new AppError("questionId is required", 400));
      }

      const result = await verificationService.submitAnswer(
        clerkUserId,
        verificationId,
        questionId,
        answer || ""
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async getUserVerifications(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const history = await verificationService.getUserVerifications(clerkUserId);
      return res.status(200).json(history);
    } catch (error) {
      return next(error);
    }
  }

  public async getVerificationById(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const verificationId = String(req.params.verificationId);
      const verification = await verificationService.getVerificationById(
        clerkUserId,
        verificationId
      );
      return res.status(200).json(verification);
    } catch (error) {
      return next(error);
    }
  }
}

export const verificationController = new VerificationController();
