import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { userService } from "../services/user.service";
import { updateUserProfileSchema } from "../validation/user.validation";
import { AppError } from "../middleware/error.middleware";

export class UserController {
  /**
   * GET /api/users/me
   * Retrieve the current authenticated user's profile.
   */
  public async getCurrentUser(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const authUserId = req.auth?.userId;
      if (!authUserId) {
        return next(new AppError("Unauthorized", 401));
      }

      const user = await userService.getOrCreateUserByAuthId(
        authUserId,
        req.auth?.email || ""
      );
      return res.status(200).json(user);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * PATCH /api/users/me
   * Update the current authenticated user's profile.
   */
  public async updateProfile(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const authUserId = req.auth?.userId;
      if (!authUserId) {
        return next(new AppError("Unauthorized", 401));
      }

      const validationResult = updateUserProfileSchema.safeParse(req.body);
      if (!validationResult.success) {
        const errorMessage = validationResult.error.issues
          .map((e) => e.message)
          .join(", ");
        return next(new AppError(`Validation Error: ${errorMessage}`, 400));
      }

      const updatedUser = await userService.updateUserProfile(
        authUserId,
        validationResult.data
      );

      return res.status(200).json(updatedUser);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/users/public/:username
   * Retrieve a developer's safe public profile (unauthenticated).
   */
  public async getPublicProfile(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const rawUsername = Array.isArray(req.params.username)
        ? req.params.username[0]
        : req.params.username;
      const { publicProfileService } = await import("../services/public-profile.service");
      const profile = await publicProfileService.getPublicProfileByUsername(rawUsername || "");
      return res.status(200).json(profile);
    } catch (error) {
      return next(error);
    }
  }
}

export const userController = new UserController();
