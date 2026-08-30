import { Request, Response, NextFunction } from "express";
import { config } from "../config";

interface RateLimitStore {
  count: number;
  resetTime: number;
}

export function createRateLimiter(options: { windowMs: number; max: number; message?: string }) {
  const store = new Map<string, RateLimitStore>();

  // Periodically clean up expired entries; unref so timer doesn't keep serverless process alive
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of store.entries()) {
      if (now > record.resetTime) {
        store.delete(key);
      }
    }
  }, 300000);

  if (typeof timer === "object" && typeof timer.unref === "function") {
    timer.unref();
  }

  return (req: Request, res: Response, next: NextFunction) => {
    // Authenticated User Keying vs IP-based keying
    const clerkUserId = (req as any).auth?.userId;
    const clientKey = clerkUserId
      ? `user:${clerkUserId}`
      : (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
        req.socket?.remoteAddress ||
        (req as any).ip ||
        "unknown-ip";

    const now = Date.now();
    const record = store.get(clientKey);

    if (!record || now > record.resetTime) {
      store.set(clientKey, {
        count: 1,
        resetTime: now + options.windowMs,
      });
      return next();
    }

    if (record.count >= options.max) {
      return res.status(429).json({
        error: {
          message:
            options.message ||
            "Too many requests. Please wait a moment before trying again.",
          status: 429,
        },
      });
    }

    record.count += 1;
    store.set(clientKey, record);
    return next();
  };
}

// 1. General API Limiter: Configurable threshold (default 300 requests per 15 minutes)
export const apiLimiter = createRateLimiter({
  windowMs: config.apiRateLimitWindowMs,
  max: config.apiRateLimitMax,
  message: "Too many requests. Please wait a moment before trying again.",
});

// 2. Gemini AI Limiter: 10 requests per minute
export const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  message: "Too many AI processing requests. Please wait a minute.",
});

// 3. LeetCode Sync Limiter: 5 requests per 15 minutes (stricter limit for sync)
export const syncLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "LeetCode sync rate limit exceeded. Please wait before syncing again.",
});

// 4. LeetCode Verification Polling Limiter: Allows ~3-second status checks during active 3-minute verification sessions
export const verificationLimiter = createRateLimiter({
  windowMs: 3 * 60 * 1000,
  max: 120,
  message: "Verification polling rate limit exceeded. Please slow down your requests.",
});

// 5. Challenge Report Limiter: 10 reports per 10 minutes per user/IP
export const reportLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: "Too many challenge reports submitted. Please wait before submitting another report.",
});


