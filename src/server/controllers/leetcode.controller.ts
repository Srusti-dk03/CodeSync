import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { leetCodeService } from "../services/leetcode.service";
import { userService } from "../services/user.service";
import { AppError } from "../middleware/error.middleware";
import { config } from "../config";

export class LeetCodeController {
  public async startVerification(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const { username } = req.body;
      if (!username || typeof username !== "string" || !username.trim()) {
        return next(new AppError("Please provide a valid LeetCode username", 400));
      }

      const result = await leetCodeService.startVerificationSession(
        clerkUserId,
        username
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async getVerificationStatus(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const result = await leetCodeService.checkVerificationStatus(clerkUserId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async cancelVerification(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const result = await leetCodeService.cancelVerificationSession(clerkUserId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async regenerateProblem(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const result = await leetCodeService.regenerateAssignedProblem(clerkUserId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async connect(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const { username } = req.body;
      if (!username || typeof username !== "string" || !username.trim()) {
        return next(new AppError("Please provide a valid LeetCode username", 400));
      }

      const result = await leetCodeService.startVerificationSession(clerkUserId, username);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async verify(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const result = await leetCodeService.checkVerificationStatus(clerkUserId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async getProfile(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const result = await leetCodeService.getProfile(clerkUserId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async sync(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const result = await leetCodeService.syncProfile(clerkUserId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async disconnect(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      await leetCodeService.disconnectProfile(clerkUserId);
      return res.status(200).json({ success: true });
    } catch (error) {
      return next(error);
    }
  }

  public async getDashboard(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const user = await userService.getOrCreateUserByAuthId(clerkUserId, req.auth?.email || "");
      const leetcode = await leetCodeService.getProfile(clerkUserId);

      return res.status(200).json({
        user,
        leetcode,
      });
    } catch (error) {
      return next(error);
    }
  }
}

export const leetCodeController = new LeetCodeController();
