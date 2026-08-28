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
}

export const userController = new UserController();
