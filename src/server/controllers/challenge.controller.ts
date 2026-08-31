import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { challengeService } from "../services/challenge.service";
import { moderationService } from "../services/moderation.service";
import { AppError } from "../middleware/error.middleware";

export class ChallengeController {
  public async createChallenge(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const challenge = await challengeService.createChallenge(clerkUserId, req.body);
      return res.status(201).json(challenge);
    } catch (error) {
      return next(error);
    }
  }

  public async getChallenges(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      const scope = req.query.scope ? String(req.query.scope) : undefined;

      // Personal user challenges explicitly require authentication
      if (scope === "my" && !clerkUserId) {
        return next(new AppError("Unauthorized: Please sign in to view your personal challenges", 401));
      }

      const status = req.query.status ? String(req.query.status) : undefined;
      const teamId = req.query.teamId ? String(req.query.teamId) : undefined;
      const search = req.query.search ? String(req.query.search).trim() : undefined;
      const challenges = await challengeService.getChallenges(
        clerkUserId,
        status,
        scope,
        teamId,
        search
      );
      return res.status(200).json(challenges);
    } catch (error) {
      return next(error);
    }
  }

  public async getChallengeById(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const challengeId = String(req.params.challengeId);
      const challenge = await challengeService.getChallengeById(clerkUserId, challengeId);
      return res.status(200).json(challenge);
    } catch (error) {
      return next(error);
    }
  }

  public async joinChallenge(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const challengeId = String(req.params.challengeId);
      const challenge = await challengeService.joinChallenge(clerkUserId, challengeId);
      return res.status(200).json(challenge);
    } catch (error) {
      return next(error);
    }
  }

  public async leaveChallenge(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const challengeId = String(req.params.challengeId);
      await challengeService.leaveChallenge(clerkUserId, challengeId);
      return res.status(200).json({ success: true });
    } catch (error) {
      return next(error);
    }
  }

  public async updateChallenge(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const challengeId = String(req.params.challengeId);
      const challenge = await challengeService.updateChallenge(clerkUserId, challengeId, req.body);
      return res.status(200).json(challenge);
    } catch (error) {
      return next(error);
    }
  }

  public async deleteChallenge(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const challengeId = String(req.params.challengeId);
      const result = await challengeService.deleteChallenge(clerkUserId, challengeId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  public async reportChallenge(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const challengeId = String(req.params.challengeId);
      const result = await moderationService.reportChallenge(
        clerkUserId,
        challengeId,
        req.body
      );
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

export const challengeController = new ChallengeController();
