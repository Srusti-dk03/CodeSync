import { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { AppError } from "./error.middleware";

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
  };
}

export function requireAuthMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const auth = getAuth(req);

    if (!auth || !auth.userId) {
      return next(new AppError("Unauthorized: Authentication required", 401));
    }

    req.auth = { userId: auth.userId };
    return next();
  } catch (error) {
    return next(new AppError("Unauthorized: Invalid token or session", 401));
  }
}
