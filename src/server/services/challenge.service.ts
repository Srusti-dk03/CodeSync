import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import Challenge, { IChallengeDocument } from "@/lib/db/models/Challenge";
import ChallengeParticipant, {
  IChallengeParticipantDocument,
} from "@/lib/db/models/ChallengeParticipant";
import LeetCodeProfile from "@/lib/db/models/LeetCodeProfile";
import TeamMember from "@/lib/db/models/TeamMember";
import Team, { ITeamDocument } from "@/lib/db/models/Team";
import { badgeService } from "./badge.service";
import { activityService } from "./activity.service";
import { notificationService } from "./notification.service";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";

export interface ChallengeParticipantDto {
  userId: string;
  name: string;
  username?: string;
  profileImage: string;
  progress: number;
  points: number;
  completed: boolean;
  completedAt?: Date | string;
  rank?: number;
}

export interface ChallengeDto {
  id: string;
  creatorId: string;
  creatorName?: string;
  creatorUsername?: string;
  creatorAvatar?: string;
  isOwner?: boolean;
  title: string;
  description: string;
  type: string;
  target: number;
  topic?: string;
  difficulty?: string;
  teamId?: string;
  teamName?: string;
  startDate: Date | string;
  endDate: Date | string;
  points: number;
  status: string;
  visibility: "PERSONAL" | "TEAM" | "PUBLIC" | "PRIVATE" | string;
  targetMode?: "PROBLEMS" | "DAYS";
  consecutiveDays?: boolean;
  moderationStatus?: "ACTIVE" | "FLAGGED" | "HIDDEN" | "REMOVED" | string;
  flaggedReason?: string;
  moderatorNote?: string;
  reportCount?: number;
  participantCount: number;
  userParticipant?: {
    progress: number;
    points: number;
    completed: boolean;
    joinedAt: Date | string;
  };
  participants?: ChallengeParticipantDto[];
  createdAt: Date | string;
}

const problemDetailsCache = new Map<string, { difficulty: string; topics: string[] }>();

async function getProblemDetails(
  titleSlug: string
): Promise<{ difficulty: string; topics: string[] }> {
  const slug = titleSlug.trim();
  if (!slug) return { difficulty: "Medium", topics: [] };

  if (problemDetailsCache.has(slug)) {
    return problemDetailsCache.get(slug)!;
  }

  // 1. Check Verification collection in MongoDB
  try {
    const Verification = (await import("@/lib/db/models/Verification")).default;
    const vDoc = await Verification.findOne({ problemSlug: slug });
    if (vDoc && vDoc.difficulty) {
      const result = {
        difficulty: vDoc.difficulty,
        topics: vDoc.topics || [],
      };
      problemDetailsCache.set(slug, result);
      return result;
    }
  } catch {
    // Continue fallback
  }

  // 2. Fetch details from LeetCode GraphQL adapter
  try {
    const { leetCodeAdapter } = await import("../adapters/leetcode.adapter");
    const details = await leetCodeAdapter.fetchQuestionDetails(slug);
    if (details) {
      const result = {
        difficulty: details.difficulty || "Medium",
        topics: details.topics || [],
      };
      problemDetailsCache.set(slug, result);
      return result;
    }
  } catch {
    // Fallback on API rate-limit or network failure
  }

  const fallback = { difficulty: "Medium", topics: [] };
  problemDetailsCache.set(slug, fallback);
  return fallback;
}

export class ChallengeService {
  /**
   * Create a new Challenge (PERSONAL, TEAM, or PUBLIC).
   */
  public async createChallenge(
    clerkUserId: string,
    data: {
      title: string;
      description?: string;
      type: "STREAK" | "PROBLEM_SOLVING" | "TOPIC" | "DIFFICULTY" | "TEAM" | "UNDERSTANDING";
      target: number;
      targetMode?: "PROBLEMS" | "DAYS";
      consecutiveDays?: boolean;
      topic?: string;
      difficulty?: "Easy" | "Medium" | "Hard";
      teamId?: string;
      startDate: string;
      endDate: string;
      points?: number;
      visibility?: "PERSONAL" | "TEAM" | "PUBLIC" | "PRIVATE";
    }
  ): Promise<ChallengeDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    if (!data.title || !data.title.trim()) {
      throw new AppError("Challenge title is required", 400);
    }
    if (data.title.trim().length > 100) {
      throw new AppError("Challenge title cannot exceed 100 characters", 400);
    }
    if (data.description && data.description.trim().length > 500) {
      throw new AppError("Challenge description cannot exceed 500 characters", 400);
    }
    if (!data.target || data.target < 1) {
      throw new AppError("Target must be at least 1", 400);
    }

    const start = new Date(data.startDate);
    const end = new Date(data.endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new AppError("Invalid start or end date", 400);
    }
    if (end <= start) {
      throw new AppError("End date must be after start date", 400);
    }

    // Determine normalized audience
    let normalizedVisibility: "PERSONAL" | "TEAM" | "PUBLIC" = "PUBLIC";
    if (data.visibility === "PERSONAL" || data.visibility === "PRIVATE") {
      normalizedVisibility = "PERSONAL";
    } else if (data.visibility === "TEAM" || data.type === "TEAM" || data.teamId) {
      normalizedVisibility = "TEAM";
    } else {
      normalizedVisibility = "PUBLIC";
    }

    let finalTeamId: mongoose.Types.ObjectId | undefined = undefined;

    // Audience Specific Validation
    if (normalizedVisibility === "TEAM") {
      if (!data.teamId) {
        throw new AppError("Team selection is required for team challenges", 400);
      }
      const team = await Team.findById(data.teamId);
      if (!team) {
        throw new AppError("Selected team not found", 404);
      }
      const membership = await TeamMember.findOne({
        teamId: team._id,
        userId: user._id,
      });
      if (!membership) {
        throw new AppError("You must be a member of the selected team to create a team challenge", 403);
      }
      finalTeamId = team._id;
    } else if (normalizedVisibility === "PUBLIC") {
      // Spam Protection: rate limit creating public challenges (max 5 in 10 minutes)
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
      const recentCount = await Challenge.countDocuments({
        creatorId: user._id,
        visibility: "PUBLIC",
        createdAt: { $gte: tenMinutesAgo },
      });
      if (recentCount >= 5) {
        throw new AppError(
          "You have created multiple public challenges recently. Please wait a few minutes before creating another.",
          429
        );
      }
    }

    const points = Math.min(1000, Math.max(10, Number(data.points) || 100));

    const challenge = await Challenge.create({
      creatorId: user._id,
      title: data.title.trim(),
      description: data.description?.trim() || "",
      type: data.type,
      target: Number(data.target),
      targetMode: data.targetMode || (data.type === "STREAK" ? "DAYS" : "PROBLEMS"),
      consecutiveDays: data.consecutiveDays ?? (data.type === "STREAK"),
      topic: data.topic?.trim() || "",
      difficulty: data.difficulty || undefined,
      teamId: finalTeamId,
      startDate: start,
      endDate: end,
      points,
      status: start > new Date() ? "UPCOMING" : "ACTIVE",
      visibility: normalizedVisibility,
      moderationStatus: "ACTIVE",
      reportCount: 0,
    });

    // Automatically join the creator to the challenge
    await ChallengeParticipant.create({
      challengeId: challenge._id,
      userId: user._id,
      teamId: challenge.teamId,
      progress: 0,
      points: 0,
    });

    return this.getChallengeById(clerkUserId, challenge._id.toString());
  }

  /**
   * Update an existing Challenge (Owner only).
   */
  public async updateChallenge(
    clerkUserId: string,
    challengeId: string,
    data: {
      title?: string;
      description?: string;
      type?: "STREAK" | "PROBLEM_SOLVING" | "TOPIC" | "DIFFICULTY" | "TEAM" | "UNDERSTANDING";
      targetMode?: "PROBLEMS" | "DAYS";
      target?: number;
      consecutiveDays?: boolean;
      topic?: string;
      difficulty?: "Easy" | "Medium" | "Hard" | "";
      teamId?: string;
      startDate?: string;
      endDate?: string;
      points?: number;
      visibility?: "PERSONAL" | "TEAM" | "PUBLIC" | "PRIVATE";
    }
  ): Promise<ChallengeDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) throw new AppError("Challenge not found", 404);

    // Server-side authorization: verify ownership!
    if (challenge.creatorId.toString() !== user._id.toString()) {
      throw new AppError("Forbidden: Only the challenge creator can edit this challenge", 403);
    }

    // Disallow editing permanently removed challenges
    if (challenge.moderationStatus === "REMOVED") {
      throw new AppError(
        "This challenge has been removed by platform moderation and cannot be edited",
        403
      );
    }

    if (data.title !== undefined) {
      if (!data.title.trim()) throw new AppError("Challenge title is required", 400);
      if (data.title.trim().length > 100) throw new AppError("Challenge title cannot exceed 100 characters", 400);
      challenge.title = data.title.trim();
    }
    if (data.description !== undefined) {
      challenge.description = data.description.trim();
    }
    if (data.type !== undefined) challenge.type = data.type;
    if (data.targetMode !== undefined) challenge.targetMode = data.targetMode;
    if (data.consecutiveDays !== undefined) challenge.consecutiveDays = data.consecutiveDays;

    if (data.target !== undefined) {
      if (Number(data.target) < 1) throw new AppError("Target must be at least 1", 400);
      challenge.target = Number(data.target);
    }
    if (data.points !== undefined) {
      const p = Number(data.points);
      if (p < 10 || p > 1000) throw new AppError("Points must be between 10 and 1000", 400);
      challenge.points = p;
    }
    if (data.topic !== undefined) challenge.topic = data.topic.trim();
    if (data.difficulty !== undefined) {
      challenge.difficulty = data.difficulty ? (data.difficulty as "Easy" | "Medium" | "Hard") : undefined;
    }

    if (data.startDate !== undefined) challenge.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) challenge.endDate = new Date(data.endDate);

    if (isNaN(challenge.startDate.getTime()) || isNaN(challenge.endDate.getTime())) {
      throw new AppError("Invalid start or end date", 400);
    }
    if (challenge.endDate <= challenge.startDate) {
      throw new AppError("End date must be after start date", 400);
    }

    // Handle Audience / Visibility updates
    if (data.visibility !== undefined) {
      let targetVis = data.visibility;
      if (targetVis === "PRIVATE") targetVis = "PERSONAL";

      if (targetVis === "TEAM") {
        const teamIdToUse = data.teamId || challenge.teamId?.toString();
        if (!teamIdToUse) {
          throw new AppError("Team selection is required when changing audience to Team", 400);
        }
        const membership = await TeamMember.findOne({
          teamId: teamIdToUse,
          userId: user._id,
        });
        if (!membership) {
          throw new AppError("You must be a member of the selected team", 403);
        }
        challenge.visibility = "TEAM";
        challenge.teamId = new mongoose.Types.ObjectId(teamIdToUse);
      } else if (targetVis === "PERSONAL") {
        challenge.visibility = "PERSONAL";
        challenge.teamId = undefined;
      } else {
        challenge.visibility = "PUBLIC";
        challenge.teamId = undefined;
      }
    }

    challenge.status = challenge.startDate > new Date() ? "UPCOMING" : "ACTIVE";

    await challenge.save();

    // Recalculate progress for all participants under the updated rules
    const participants = await ChallengeParticipant.find({ challengeId: challenge._id });
    for (const p of participants) {
      await this.evaluateUserProgress(p.userId, challenge._id);
    }

    return this.getChallengeById(clerkUserId, challengeId);
  }

  /**
   * Delete a Challenge (Owner only).
   */
  public async deleteChallenge(
    clerkUserId: string,
    challengeId: string
  ): Promise<{ success: boolean }> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) throw new AppError("Challenge not found", 404);

    // Server-side authorization: verify ownership!
    if (challenge.creatorId.toString() !== user._id.toString()) {
      throw new AppError("Forbidden: Only the challenge creator can delete this challenge", 403);
    }

    // Clean up related participant records
    await ChallengeParticipant.deleteMany({ challengeId: challenge._id });

    // Delete challenge document
    await Challenge.deleteOne({ _id: challenge._id });

    return { success: true };
  }

  /**
   * List challenges accessible to user based on scope ("my" vs "community"), teamId, status filter, and search.
   */
  public async getChallenges(
    clerkUserId?: string,
    filterStatus?: string,
    scope?: string,
    teamId?: string,
    search?: string
  ): Promise<ChallengeDto[]> {
    await connectToDatabase();

    let user = clerkUserId ? await findUserByAuthId(clerkUserId) : null;
    if (!user && clerkUserId) {
      try {
        const { userService } = await import("./user.service");
        await userService.getOrCreateUserByAuthId(clerkUserId);
        user = await findUserByAuthId(clerkUserId);
      } catch {
        // Fallback gracefully if provisioning encounters a transient issue
      }
    }

    const userId = user?._id;

    // 1. Determine user team memberships & participating challenge IDs if user exists
    let userTeamIds: mongoose.Types.ObjectId[] = [];
    let userParticipatingChallengeIds: mongoose.Types.ObjectId[] = [];

    if (userId) {
      const userMemberships = await TeamMember.find({ userId });
      userTeamIds = userMemberships.map((m) => m.teamId);

      const userParticipations = await ChallengeParticipant.find({ userId });
      userParticipatingChallengeIds = userParticipations.map((p) => p.challengeId);
    }

    // 2. Build MongoDB query strictly enforcing audience visibility & moderation status
    let query: Record<string, unknown> = {};

    if (scope === "my") {
      if (!userId) return [];
      // My Challenges: challenges created by user OR challenges joined by user (active/completed)
      query = {
        $or: [
          { creatorId: userId },
          { _id: { $in: userParticipatingChallengeIds }, moderationStatus: { $ne: "REMOVED" } },
        ],
      };
    } else if (scope === "community") {
      // Community Challenges: strictly PUBLIC challenges that are not HIDDEN or REMOVED
      query = {
        visibility: "PUBLIC",
        moderationStatus: { $nin: ["HIDDEN", "REMOVED"] },
      };
    } else if (teamId) {
      // Team specific challenges
      const isMember = userTeamIds.some((tId) => tId.toString() === teamId);
      const team = await Team.findById(teamId);
      if (!isMember && (!team || team.visibility !== "PUBLIC")) {
        throw new AppError("Access denied: You are not a member of this team", 403);
      }
      query = {
        teamId: new mongoose.Types.ObjectId(teamId),
        moderationStatus: { $ne: "REMOVED" },
      };
    } else {
      // Default: All challenges visible to this user
      const conditions: Record<string, unknown>[] = [
        { visibility: "PUBLIC", moderationStatus: { $nin: ["HIDDEN", "REMOVED"] } },
      ];
      if (userId) {
        conditions.push(
          { creatorId: userId },
          { _id: { $in: userParticipatingChallengeIds }, moderationStatus: { $ne: "REMOVED" } },
          { visibility: "TEAM", teamId: { $in: userTeamIds }, moderationStatus: { $ne: "REMOVED" } }
        );
      }
      query = { $or: conditions };
    }

    // Safe server-side search filter (title, description, topic)
    if (search && search.trim()) {
      const sanitized = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchRegex = { $regex: sanitized, $options: "i" };
      query = {
        $and: [
          query,
          {
            $or: [
              { title: searchRegex },
              { description: searchRegex },
              { topic: searchRegex },
            ],
          },
        ],
      };
    }

    const challenges = await Challenge.find(query)
      .sort({ startDate: -1 })
      .limit(200)
      .populate<{ creatorId: IUserDocument }>("creatorId")
      .populate<{ teamId: ITeamDocument }>("teamId");

    const challengeIds = challenges.map((c) => c._id);

    // Auto-evaluate current user's progress for participating active challenges
    if (userId) {
      for (const c of challenges) {
        if (userParticipatingChallengeIds.some((id) => id.toString() === c._id.toString())) {
          await this.evaluateUserProgress(userId, c._id);
        }
      }
    }

    const participants = await ChallengeParticipant.find({
      challengeId: { $in: challengeIds },
    });

    const result: ChallengeDto[] = [];

    for (const c of challenges) {
      const cParticipants = participants.filter(
        (p) => p.challengeId.toString() === c._id.toString()
      );
      const userP = userId
        ? cParticipants.find((p) => p.userId.toString() === userId.toString())
        : undefined;

      const isCompletedByUser = userP?.completed === true;
      const isOwner = userId && c.creatorId && (c.creatorId as any)._id
        ? (c.creatorId as any)._id.toString() === userId.toString()
        : userId && c.creatorId?.toString() === userId.toString();

      const computedStatus = isCompletedByUser ? "COMPLETED" : c.status;

      // Filter logic by status:
      if (filterStatus === "ACTIVE") {
        if (computedStatus !== "ACTIVE") continue;
      } else if (filterStatus === "COMPLETED") {
        if (computedStatus !== "COMPLETED") continue;
      } else if (filterStatus === "UPCOMING") {
        if (computedStatus !== "UPCOMING") continue;
      }

      const creatorDoc = c.creatorId as any;
      const teamDoc = c.teamId as any;

      result.push({
        id: c._id.toString(),
        creatorId: creatorDoc?._id ? creatorDoc._id.toString() : c.creatorId?.toString() || "",
        creatorName: creatorDoc?.name || "Developer",
        creatorUsername: creatorDoc?.username || creatorDoc?.name || "developer",
        creatorAvatar: creatorDoc?.profileImage || "",
        isOwner: Boolean(isOwner),
        title: c.title,
        description: c.description,
        type: c.type,
        target: c.target,
        topic: c.topic,
        difficulty: c.difficulty,
        teamId: teamDoc?._id ? teamDoc._id.toString() : undefined,
        teamName: teamDoc?.name || undefined,
        startDate: c.startDate,
        endDate: c.endDate,
        points: c.points,
        status: computedStatus,
        visibility: c.visibility,
        targetMode: c.targetMode,
        consecutiveDays: c.consecutiveDays,
        moderationStatus: c.moderationStatus || "ACTIVE",
        flaggedReason: isOwner ? c.flaggedReason : undefined,
        moderatorNote: isOwner ? c.moderatorNote : undefined,
        reportCount: isOwner ? c.reportCount : undefined,
        participantCount: cParticipants.length,
        userParticipant: userP
          ? {
              progress: userP.progress,
              points: userP.points,
              completed: userP.completed,
              joinedAt: userP.joinedAt,
            }
          : undefined,
        createdAt: c.createdAt,
      });
    }

    return result;
  }

  /**
   * Get detailed challenge info + participant leaderboard with strict audience authorization.
   */
  public async getChallengeById(
    clerkUserId: string,
    challengeId: string
  ): Promise<ChallengeDto> {
    await connectToDatabase();

    let user = await findUserByAuthId(clerkUserId);
    if (!user && clerkUserId) {
      try {
        const { userService } = await import("./user.service");
        await userService.getOrCreateUserByAuthId(clerkUserId);
        user = await findUserByAuthId(clerkUserId);
      } catch {}
    }
    if (!user) throw new AppError("User not found", 404);

    const challenge = await Challenge.findById(challengeId)
      .populate<{ creatorId: IUserDocument }>("creatorId")
      .populate<{ teamId: ITeamDocument }>("teamId");

    if (!challenge) throw new AppError("Challenge not found", 404);

    const creatorIdStr = challenge.creatorId && (challenge.creatorId as any)._id
      ? (challenge.creatorId as any)._id.toString()
      : challenge.creatorId?.toString();
    const isOwner = creatorIdStr === user._id.toString();

    // Check Audience Authorization & Moderation State
    const { isUserAdminByEmail } = await import("./user.service");
    const isAdmin =
      user.role === "ADMIN" ||
      user.role === "MODERATOR" ||
      isUserAdminByEmail(user.email);

    // If challenge is REMOVED: only creator and admin can view details
    if (challenge.moderationStatus === "REMOVED" && !isOwner && !isAdmin) {
      throw new AppError("This challenge has been removed by platform moderation", 404);
    }

    // If challenge is HIDDEN: only creator, existing participants, and admin can view details
    if (challenge.moderationStatus === "HIDDEN" && !isOwner && !isAdmin) {
      const isParticipant = await ChallengeParticipant.findOne({
        challengeId: challenge._id,
        userId: user._id,
      });
      if (!isParticipant) {
        throw new AppError("This challenge is currently under moderation review", 404);
      }
    }

    const visibility = challenge.visibility;
    if (visibility === "PERSONAL" || visibility === "PRIVATE") {
      const isParticipant = await ChallengeParticipant.findOne({
        challengeId: challenge._id,
        userId: user._id,
      });
      if (!isOwner && !isParticipant && !isAdmin) {
        throw new AppError("Access denied: This is a private personal challenge", 403);
      }
    } else if (visibility === "TEAM" || challenge.teamId) {
      const teamIdObj = (challenge.teamId as any)?._id || challenge.teamId;
      if (teamIdObj) {
        const membership = await TeamMember.findOne({
          teamId: teamIdObj,
          userId: user._id,
        });
        if (!membership && !isOwner && !isAdmin) {
          throw new AppError("Access denied: You must be a member of this team to view this challenge", 403);
        }
      }
    }

    // Automatically recalculate current user's progress from server data
    await this.evaluateUserProgress(user._id, challenge._id);

    const participants = await ChallengeParticipant.find({
      challengeId: challenge._id,
    }).populate<{ userId: IUserDocument }>("userId");

    const userP = participants.find(
      (p) => p.userId && p.userId._id.toString() === user._id.toString()
    );

    const isCompletedByUser = userP?.completed === true;
    const computedStatus = isCompletedByUser ? "COMPLETED" : challenge.status;

    // Format participant leaderboard
    const formattedParticipants: ChallengeParticipantDto[] = participants
      .filter((p) => p.userId)
      .map((p) => ({
        userId: p.userId._id.toString(),
        name: p.userId.name,
        username: p.userId.username || p.userId.name || "developer",
        profileImage: p.userId.profileImage || "",
        progress: p.progress,
        points: p.points,
        completed: p.completed,
        completedAt: p.completedAt,
      }));

    // Rank participants
    formattedParticipants.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return b.progress - a.progress;
    });

    formattedParticipants.forEach((p, idx) => {
      p.rank = idx + 1;
    });

    const creatorDoc = challenge.creatorId as any;
    const teamDoc = challenge.teamId as any;

    return {
      id: challenge._id.toString(),
      creatorId: creatorIdStr || "",
      creatorName: creatorDoc?.name || "Developer",
      creatorUsername: creatorDoc?.username || creatorDoc?.name || "developer",
      creatorAvatar: creatorDoc?.profileImage || "",
      isOwner,
      title: challenge.title,
      description: challenge.description,
      type: challenge.type,
      target: challenge.target,
      topic: challenge.topic,
      difficulty: challenge.difficulty,
      teamId: teamDoc?._id ? teamDoc._id.toString() : undefined,
      teamName: teamDoc?.name || undefined,
      startDate: challenge.startDate,
      endDate: challenge.endDate,
      points: challenge.points,
      status: computedStatus,
      visibility: challenge.visibility,
      targetMode: challenge.targetMode,
      consecutiveDays: challenge.consecutiveDays,
      moderationStatus: challenge.moderationStatus || "ACTIVE",
      flaggedReason: isOwner || isAdmin ? challenge.flaggedReason : undefined,
      moderatorNote: isOwner || isAdmin ? challenge.moderatorNote : undefined,
      reportCount: isOwner || isAdmin ? challenge.reportCount : undefined,
      participantCount: formattedParticipants.length,
      userParticipant: userP
        ? {
            progress: userP.progress,
            points: userP.points,
            completed: userP.completed,
            joinedAt: userP.joinedAt,
          }
        : undefined,
      participants: formattedParticipants,
      createdAt: challenge.createdAt,
    };
  }

  /**
   * Join an active challenge (Enforcing Personal / Team / Public access rules).
   */
  public async joinChallenge(
    clerkUserId: string,
    challengeId: string
  ): Promise<ChallengeDto> {
    await connectToDatabase();

    let user = await findUserByAuthId(clerkUserId);
    if (!user && clerkUserId) {
      try {
        const { userService } = await import("./user.service");
        await userService.getOrCreateUserByAuthId(clerkUserId);
        user = await findUserByAuthId(clerkUserId);
      } catch {}
    }
    if (!user) throw new AppError("User not found", 404);

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) throw new AppError("Challenge not found", 404);

    // Prevent joining HIDDEN or REMOVED challenges
    if (challenge.moderationStatus === "HIDDEN" || challenge.moderationStatus === "REMOVED") {
      throw new AppError("This challenge is no longer available to join", 403);
    }

    // 1. PERSONAL challenge cannot be joined by other users
    if (challenge.visibility === "PERSONAL" || challenge.visibility === "PRIVATE") {
      if (challenge.creatorId.toString() !== user._id.toString()) {
        throw new AppError("Personal challenges cannot be joined by other users", 403);
      }
    }

    // 2. TEAM challenge requires team membership
    if (challenge.visibility === "TEAM" || challenge.teamId) {
      if (!challenge.teamId) {
        throw new AppError("Team challenge configuration is invalid", 400);
      }
      const membership = await TeamMember.findOne({
        teamId: challenge.teamId,
        userId: user._id,
      });
      if (!membership) {
        throw new AppError("You must be a member of the team to join this team challenge", 403);
      }
    }

    // 3. Prevent duplicate participation
    const existing = await ChallengeParticipant.findOne({
      challengeId: challenge._id,
      userId: user._id,
    });
    if (existing) {
      throw new AppError("You have already joined this challenge", 400);
    }

    await ChallengeParticipant.create({
      challengeId: challenge._id,
      userId: user._id,
      teamId: challenge.teamId,
      progress: 0,
      points: 0,
    });

    // Log Activity & Notification
    await activityService.createActivity(user._id, "CHALLENGE_JOINED", {
      challengeId: challenge._id.toString(),
      challengeTitle: challenge.title,
    });

    await notificationService.createNotification(
      user._id,
      "CHALLENGE_JOINED",
      `🎯 You joined the challenge "${challenge.title}"!`,
      { challengeId: challenge._id.toString() }
    );

    // Evaluate badges
    await badgeService.evaluateUserBadges(user._id);

    return this.getChallengeById(clerkUserId, challengeId);
  }

  /**
   * Leave an uncompleted challenge (PERSONAL challenges cannot be left).
   */
  public async leaveChallenge(
    clerkUserId: string,
    challengeId: string
  ): Promise<boolean> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) throw new AppError("Challenge not found", 404);

    if (challenge.visibility === "PERSONAL" || challenge.visibility === "PRIVATE") {
      throw new AppError("You cannot leave your own personal challenge", 400);
    }

    const participant = await ChallengeParticipant.findOne({
      challengeId,
      userId: user._id,
    });

    if (!participant) {
      throw new AppError("You are not a participant of this challenge", 400);
    }

    if (participant.completed) {
      throw new AppError("Completed challenges cannot be left", 400);
    }

    await ChallengeParticipant.deleteOne({ _id: participant._id });
    return true;
  }

  /**
   * Server-side progress evaluation engine for user in a challenge.
   * Uses structured configuration fields (type, target, targetMode, consecutiveDays, difficulty, topic, startDate, endDate, points)
   * to evaluate qualifying submissions within timeframe.
   */
  public async evaluateUserProgress(
    userId: mongoose.Types.ObjectId | string,
    challengeId: mongoose.Types.ObjectId | string
  ): Promise<void> {
    await connectToDatabase();

    const challenge = await Challenge.findById(challengeId);
    const participant = await ChallengeParticipant.findOne({
      challengeId,
      userId,
    });

    if (!challenge || !participant) return;

    const startMs = challenge.startDate.getTime();
    const endMs = challenge.endDate.getTime();
    const reqDifficulty = challenge.difficulty?.trim();
    const reqTopic = challenge.topic?.trim().toLowerCase();

    const isDayBased =
      challenge.targetMode === "DAYS" ||
      (!challenge.targetMode && challenge.type === "STREAK");

    const isConsecutive =
      challenge.consecutiveDays ?? (challenge.type === "STREAK");

    let progress = 0;

    if (challenge.type === "UNDERSTANDING") {
      const Verification = (await import("@/lib/db/models/Verification")).default;
      const verifications = await Verification.find({
        userId,
        verificationStatus: "COMPLETED",
        createdAt: { $gte: challenge.startDate, $lte: challenge.endDate },
      });

      const qualifyingSlugs = new Set<string>();
      for (const v of verifications) {
        if (reqDifficulty && v.difficulty?.toLowerCase() !== reqDifficulty.toLowerCase()) {
          continue;
        }
        if (reqTopic && !v.topics?.some((t) => t.toLowerCase() === reqTopic)) {
          continue;
        }
        qualifyingSlugs.add(v.problemSlug || v.problemTitle);
      }
      progress = Math.min(challenge.target, qualifyingSlugs.size);
    } else if (challenge.type === "TEAM" && challenge.teamId) {
      const teamMemberships = await TeamMember.find({ teamId: challenge.teamId });
      const memberUserIds = teamMemberships.map((m) => m.userId);
      const teamProfiles = await LeetCodeProfile.find({
        userId: { $in: memberUserIds },
      });

      const uniqueTeamQualifyingSlugs = new Set<string>();
      for (const profile of teamProfiles) {
        for (const sub of profile.recentSubmissions || []) {
          if (sub.statusDisplay?.toLowerCase() !== "accepted") continue;
          const subTimeMs = sub.timestamp * 1000;
          if (subTimeMs < startMs || subTimeMs > endMs) continue;

          const slug = sub.titleSlug || sub.title;
          const details = await getProblemDetails(slug);

          if (reqDifficulty && details.difficulty.toLowerCase() !== reqDifficulty.toLowerCase()) {
            continue;
          }
          if (reqTopic && !details.topics.some((t) => t.toLowerCase() === reqTopic)) {
            continue;
          }

          uniqueTeamQualifyingSlugs.add(slug);
        }
      }
      progress = Math.min(challenge.target, uniqueTeamQualifyingSlugs.size);
    } else {
      // Handles STREAK, PROBLEM_SOLVING, TOPIC, DIFFICULTY for single user
      const lcProfile = await LeetCodeProfile.findOne({ userId });
      const submissions = lcProfile?.recentSubmissions || [];

      // Filter accepted submissions within challenge timeframe [startDate, endDate]
      const qualifyingSubmissions: Array<{
        slug: string;
        timestamp: number;
        dateStr: string;
      }> = [];

      for (const sub of submissions) {
        if (sub.statusDisplay?.toLowerCase() !== "accepted") continue;

        const subTimeMs = sub.timestamp * 1000;
        if (subTimeMs < startMs || subTimeMs > endMs) continue;

        const slug = sub.titleSlug || sub.title;
        const details = await getProblemDetails(slug);

        // 1. Difficulty Filter
        if (reqDifficulty && details.difficulty.toLowerCase() !== reqDifficulty.toLowerCase()) {
          continue;
        }

        // 2. Topic Filter
        if (reqTopic && !details.topics.some((t) => t.toLowerCase() === reqTopic)) {
          continue;
        }

        const dateStr = new Date(subTimeMs).toISOString().split("T")[0];
        qualifyingSubmissions.push({
          slug,
          timestamp: sub.timestamp,
          dateStr,
        });
      }

      if (isDayBased) {
        // DAY-BASED CALCULATION
        // Multiple qualifying problems on the same date count as 1 qualifying day.
        const uniqueDatesSet = new Set<string>(qualifyingSubmissions.map((s) => s.dateStr));
        const sortedUniqueDates = Array.from(uniqueDatesSet).sort();

        if (isConsecutive) {
          let maxConsecutiveDays = 0;
          let currentStreak = 0;
          let lastDate: Date | null = null;

          for (const dateStr of sortedUniqueDates) {
            const currDate = new Date(dateStr);
            if (!lastDate) {
              currentStreak = 1;
            } else {
              const diffDays = Math.round(
                (currDate.getTime() - lastDate.getTime()) / (1000 * 3600 * 24)
              );
              if (diffDays === 1) {
                currentStreak += 1;
              } else if (diffDays > 1) {
                currentStreak = 1;
              }
            }
            lastDate = currDate;
            if (currentStreak > maxConsecutiveDays) {
              maxConsecutiveDays = currentStreak;
            }
          }
          progress = Math.min(challenge.target, maxConsecutiveDays);
        } else {
          // Non-consecutive days requirement
          progress = Math.min(challenge.target, sortedUniqueDates.length);
        }
      } else {
        // PROBLEM-BASED CALCULATION (PROBLEM_SOLVING, DIFFICULTY, TOPIC)
        // Unique qualifying problems count individually; duplicates do not double-count.
        const uniqueQualifyingSlugs = new Set<string>(qualifyingSubmissions.map((s) => s.slug));
        progress = Math.min(challenge.target, uniqueQualifyingSlugs.size);
      }
    }

    participant.progress = progress;

    // Calculate proportional points
    const pct = Math.min(1, progress / Math.max(1, challenge.target));
    participant.points = Math.round(pct * challenge.points);

    // Check completion condition
    if (progress >= challenge.target) {
      if (!participant.completed) {
        participant.completed = true;
        participant.completedAt = new Date();
        participant.points = challenge.points;

        // Log completion Activity & Notification
        await activityService.createActivity(
          userId,
          "CHALLENGE_COMPLETED",
          {
            challengeId: challenge._id.toString(),
            challengeTitle: challenge.title,
            pointsEarned: challenge.points,
          },
          challenge.teamId
        );

        await notificationService.createNotification(
          userId,
          "CHALLENGE_COMPLETED",
          `🏆 Challenge Completed! You finished "${challenge.title}" and earned ${challenge.points} points.`,
          { challengeId: challenge._id.toString() }
        );

        // Trigger Badge Evaluation
        await badgeService.evaluateUserBadges(userId);
      } else {
        participant.points = challenge.points;
      }
    } else {
      // If target was increased on edit, un-complete participant
      participant.completed = false;
      participant.completedAt = undefined;
    }

    await participant.save();
  }
}

export const challengeService = new ChallengeService();
