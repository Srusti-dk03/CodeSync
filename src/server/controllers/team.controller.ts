import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { teamService } from "../services/team.service";
import { AppError } from "../middleware/error.middleware";

export class TeamController {
  public async createTeam(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const { name, description, visibility } = req.body;
      const team = await teamService.createTeam(clerkUserId, { name, description, visibility });
      return res.status(201).json(team);
    } catch (error) {
      return next(error);
    }
  }

  public async getPublicTeams(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const search = req.query.search ? String(req.query.search) : undefined;
      const teams = await teamService.getPublicTeams(clerkUserId, search);
      return res.status(200).json(teams);
    } catch (error) {
      return next(error);
    }
  }

  public async joinTeam(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const { inviteCode, teamId } = req.body;
      if (inviteCode) {
        const team = await teamService.joinTeamByInviteCode(clerkUserId, String(inviteCode));
        return res.status(200).json(team);
      } else if (teamId || req.params.teamId) {
        const targetId = String(teamId || req.params.teamId);
        const team = await teamService.joinPublicTeam(clerkUserId, targetId);
        return res.status(200).json(team);
      } else {
        return next(new AppError("Please provide an invite code or team ID to join", 400));
      }
    } catch (error) {
      return next(error);
    }
  }

  public async joinPublicTeam(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const teamId = String(req.params.teamId || req.body.teamId);
      if (!teamId) return next(new AppError("Team ID is required", 400));

      const team = await teamService.joinPublicTeam(clerkUserId, teamId);
      return res.status(200).json(team);
    } catch (error) {
      return next(error);
    }
  }

  public async getUserTeams(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const teams = await teamService.getUserTeams(clerkUserId);
      return res.status(200).json(teams);
    } catch (error) {
      return next(error);
    }
  }

  public async getTeamById(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const teamId = String(req.params.teamId);
      const team = await teamService.getTeamById(clerkUserId, teamId);
      return res.status(200).json(team);
    } catch (error) {
      return next(error);
    }
  }

  public async updateTeam(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const teamId = String(req.params.teamId);
      const { name, description, visibility } = req.body;
      const updated = await teamService.updateTeam(clerkUserId, teamId, {
        name,
        description,
        visibility,
      });
      return res.status(200).json(updated);
    } catch (error) {
      return next(error);
    }
  }

  public async leaveTeam(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const teamId = String(req.params.teamId);
      await teamService.leaveTeam(clerkUserId, teamId);
      return res.status(200).json({ success: true });
    } catch (error) {
      return next(error);
    }
  }

  public async removeMember(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const teamId = String(req.params.teamId);
      const userId = String(req.params.userId);
      await teamService.removeMember(clerkUserId, teamId, userId);
      return res.status(200).json({ success: true });
    } catch (error) {
      return next(error);
    }
  }

  public async regenerateInviteCode(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const clerkUserId = req.auth?.userId;
      if (!clerkUserId) return next(new AppError("Unauthorized", 401));

      const teamId = String(req.params.teamId);
      const result = await teamService.regenerateInviteCode(clerkUserId, teamId);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

export const teamController = new TeamController();
