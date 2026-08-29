import { Request, Response, NextFunction } from "express";
import { createClient } from "@supabase/supabase-js";
import { config } from "../config";
import { AppError } from "./error.middleware";
import { userService, UserResponseDto } from "../services/user.service";

// Initialize backend Supabase client for token verification
const supabase = createClient(
  config.supabaseUrl || process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  config.supabaseServiceRoleKey || config.supabaseAnonKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    email?: string;
  };
  user?: UserResponseDto;
}

export async function requireAuthMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new AppError("Unauthorized: Authentication required", 401));
    }

    const token = authHeader.split(" ")[1]?.trim();
    if (!token) {
      return next(new AppError("Unauthorized: Authentication token missing", 401));
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user || !user.id) {
      return next(new AppError("Unauthorized: Invalid token or expired session", 401));
    }

    req.auth = {
      userId: user.id,
      email: user.email,
    };

    // Extract metadata
    const meta = user.user_metadata || {};
    const fallbackName =
      (meta.full_name as string) ||
      (meta.name as string) ||
      user.email?.split("@")[0] ||
      "Developer";
    const profileImage =
      (meta.avatar_url as string) ||
      (meta.picture as string) ||
      "";

    // Resolve or create MongoDB User record
    const dbUser = await userService.getOrCreateUserByAuthId(
      user.id,
      user.email || "",
      fallbackName,
      profileImage
    );

    req.user = dbUser;

    return next();
  } catch (error) {
    return next(new AppError("Unauthorized: Authentication failed", 401));
  }
}

export async function optionalAuthMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1]?.trim();
      if (token) {
        const {
          data: { user },
        } = await supabase.auth.getUser(token);
        if (user && user.id) {
          req.auth = {
            userId: user.id,
            email: user.email,
          };
          const meta = user.user_metadata || {};
          const fallbackName =
            (meta.full_name as string) ||
            (meta.name as string) ||
            user.email?.split("@")[0] ||
            "Developer";
          const profileImage =
            (meta.avatar_url as string) ||
            (meta.picture as string) ||
            "";

          const dbUser = await userService.getOrCreateUserByAuthId(
            user.id,
            user.email || "",
            fallbackName,
            profileImage
          );
          req.user = dbUser;
        }
      }
    }
    return next();
  } catch {
    return next();
  }
}

export async function requireAdminMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      await requireAuthMiddleware(req, res, (err) => {
        if (err) return next(err);
        verifyRole();
      });
    } else {
      verifyRole();
    }

    function verifyRole() {
      const user = req.user;
      if (!user) {
        return next(new AppError("Unauthorized: Authentication required", 401));
      }

      const role = user.role;
      if (role === "ADMIN" || role === "MODERATOR") {
        return next();
      }

      return next(
        new AppError(
          "Forbidden: Administrator or Moderator privileges required",
          403
        )
      );
    }
  } catch (error) {
    return next(new AppError("Forbidden: Authorization check failed", 403));
  }
}

