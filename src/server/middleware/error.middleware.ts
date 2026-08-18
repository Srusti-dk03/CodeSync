import { Request, Response, NextFunction } from "express";
import { config } from "../config";

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
) {
  const statusCode = "statusCode" in err ? err.statusCode : 500;
  const message = err.message || "Internal Server Error";

  if (config.nodeEnv === "development" && statusCode === 500) {
    console.error("Unhandled Error:", err);
  }

  return res.status(statusCode).json({
    error: {
      message: statusCode === 500 && config.nodeEnv === "production"
        ? "Internal Server Error"
        : message,
      status: statusCode,
    },
  });
}
