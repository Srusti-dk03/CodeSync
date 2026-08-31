import express, { Express } from "express";
import cors from "cors";
import { config, validateEnv } from "./config";
import healthRoutes from "./routes/health.routes";
import userRoutes from "./routes/user.routes";
import leetcodeRoutes from "./routes/leetcode.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import teamRoutes from "./routes/team.routes";
import leaderboardRoutes from "./routes/leaderboard.routes";
import challengeRoutes from "./routes/challenge.routes";
import badgeRoutes from "./routes/badge.routes";
import activityRoutes from "./routes/activity.routes";
import notificationRoutes from "./routes/notification.routes";
import verificationRoutes from "./routes/verification.routes";
import masteryRoutes from "./routes/mastery.routes";
import analyticsRoutes from "./routes/analytics.routes";
import insightsRoutes from "./routes/insights.routes";
import adminRoutes from "./routes/admin.routes";
import { userController } from "./controllers/user.controller";
import { apiLimiter } from "./middleware/rate-limit.middleware";
import { optionalAuthMiddleware } from "./middleware/auth.middleware";
import { errorHandler, AppError } from "./middleware/error.middleware";

export function createApp(): Express {
  // Validate configuration on server startup
  validateEnv();

  const app = express();

  // Security Headers Middleware
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // CORS configuration
  const allowedOrigins = [
    config.clientUrl,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.CLIENT_URL,
    "http://localhost:3000",
    "http://localhost:3001",
  ].filter(Boolean) as string[];

  app.use(
    cors({
      origin: (origin, callback) => {
        // In development mode, safely allow local dev ports (e.g. localhost:3000, localhost:3001, etc.)
        const isLocalDev =
          config.nodeEnv === "development" &&
          origin &&
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

        if (!origin || allowedOrigins.includes(origin) || isLocalDev) {
          callback(null, true);
        } else {
          callback(new AppError("Not allowed by CORS", 403));
        }
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  // JSON Body Parser
  app.use(express.json({ limit: "1mb" }));

  // Extract optional authentication token if present for rate limiter keying
  app.use("/api", (req, res, next) => {
    optionalAuthMiddleware(req, res, next);
  });

  // Apply general API rate limiter to all /api routes (keys by user if authenticated, IP if unauthenticated)
  app.use("/api", apiLimiter);

  // Register Routes
  app.use("/", healthRoutes);
  app.use("/api", healthRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/public/users/:username", (req, res, next) => {
    return userController.getPublicProfile(req, res, next);
  });
  app.use("/api/leetcode", leetcodeRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/teams", teamRoutes);
  app.use("/api/leaderboard", leaderboardRoutes);
  app.use("/api/challenges", challengeRoutes);
  app.use("/api/badges", badgeRoutes);
  app.use("/api/activity", activityRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/verifications", verificationRoutes);
  app.use("/api/mastery", masteryRoutes);
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/insights", insightsRoutes);
  app.use("/api/admin", adminRoutes);

  // 404 Handler for undefined API routes
  app.use((req, res, next) => {
    next(new AppError(`Route ${req.originalUrl} not found`, 404));
  });

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
}
