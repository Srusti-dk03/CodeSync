import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import Challenge, { IChallengeDocument } from "@/lib/db/models/Challenge";
import ChallengeParticipant, {
  IChallengeParticipantDocument,
} from "@/lib/db/models/ChallengeParticipant";
import LeetCodeProfile from "@/lib/db/models/LeetCodeProfile";
import TeamMember from "@/lib/db/models/TeamMember";
import { badgeService } from "./badge.service";
import { activityService } from "./activity.service";
import { notificationService } from "./notification.service";
import { AppError } from "../middleware/error.middleware";

export interface ChallengeParticipantDto {
  userId: string;
  name: string;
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
  isOwner?: boolean;
  title: string;
  description: string;
  type: string;
  target: number;
  topic?: string;
  difficulty?: string;
  teamId?: string;
  startDate: Date | string;
  endDate: Date | string;
  points: number;
  status: string;
  visibility: string;
  targetMode?: "PROBLEMS" | "DAYS";
  consecutiveDays?: boolean;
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
   * Create a new Challenge.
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
      visibility?: "PUBLIC" | "PRIVATE" | "TEAM";
    }
  ): Promise<ChallengeDto> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) throw new AppError("User not found", 404);

    if (!data.title || !data.title.trim()) {
      throw new AppError("Challenge title is required", 400);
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

    // Verify team membership if it's a team challenge
    if (data.type === "TEAM" || data.teamId) {
      if (!data.teamId) throw new AppError("Team ID is required for team challenges", 400);
      const membership = await TeamMember.findOne({
        teamId: data.teamId,
        userId: user._id,
      });
      if (!membership) {
        throw new AppError("You must be a member of the team to create a team challenge", 403);
      }
    }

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
      teamId: data.teamId ? new mongoose.Types.ObjectId(data.teamId) : undefined,
      startDate: start,
      endDate: end,
      points: Number(data.points) || 100,
      status: start > new Date() ? "UPCOMING" : "ACTIVE",
      visibility: data.teamId ? "TEAM" : data.visibility || "PUBLIC",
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
      startDate?: string;
      endDate?: string;
      points?: number;
      visibility?: "PUBLIC" | "PRIVATE" | "TEAM";
    }
  ): Promise<ChallengeDto> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) throw new AppError("User not found", 404);

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) throw new AppError("Challenge not found", 404);

    // Server-side authorization: verify ownership!
    if (challenge.creatorId.toString() !== user._id.toString()) {
      throw new AppError("Forbidden: Only the challenge creator can edit this challenge", 403);
    }

    if (data.title !== undefined) {
      if (!data.title.trim()) throw new AppError("Challenge title is required", 400);
      challenge.title = data.title.trim();
    }
    if (data.description !== undefined) challenge.description = data.description.trim();
    if (data.type !== undefined) challenge.type = data.type;
    if (data.targetMode !== undefined) challenge.targetMode = data.targetMode;
    if (data.consecutiveDays !== undefined) challenge.consecutiveDays = data.consecutiveDays;

    if (data.target !== undefined) {
      if (Number(data.target) < 1) throw new AppError("Target must be at least 1", 400);
      challenge.target = Number(data.target);
    }
    if (data.points !== undefined) {
      if (Number(data.points) < 10) throw new AppError("Points must be at least 10", 400);
      challenge.points = Number(data.points);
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

    const user = await User.findOne({ clerkId: clerkUserId });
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
   * List challenges with current user's participation status and status filter.
   */
  public async getChallenges(
    clerkUserId: string,
    filterStatus?: string
  ): Promise<ChallengeDto[]> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) return [];

    const allChallenges = await Challenge.find({}).sort({ startDate: -1 });
    const challengeIds = allChallenges.map((c) => c._id);

    // Auto-evaluate current user's progress for active challenges
    for (const c of allChallenges) {
      const p = await ChallengeParticipant.findOne({ challengeId: c._id, userId: user._id });
      if (p) {
        await this.evaluateUserProgress(user._id, c._id);
      }
    }

    const participants = await ChallengeParticipant.find({
      challengeId: { $in: challengeIds },
    });

    const result: ChallengeDto[] = [];

    for (const c of allChallenges) {
      const cParticipants = participants.filter(
        (p) => p.challengeId.toString() === c._id.toString()
      );
      const userP = cParticipants.find(
        (p) => p.userId.toString() === user._id.toString()
      );

      const isCompletedByUser = userP?.completed === true;
      const isOwner = c.creatorId.toString() === user._id.toString();
      const computedStatus = isCompletedByUser ? "COMPLETED" : c.status;

      // Filter logic:
      // ACTIVE: computedStatus === "ACTIVE"
      // COMPLETED: computedStatus === "COMPLETED"
      // UPCOMING: computedStatus === "UPCOMING"
      if (filterStatus === "ACTIVE") {
        if (computedStatus !== "ACTIVE") continue;
      } else if (filterStatus === "COMPLETED") {
        if (computedStatus !== "COMPLETED") continue;
      } else if (filterStatus === "UPCOMING") {
        if (computedStatus !== "UPCOMING") continue;
      }

      result.push({
        id: c._id.toString(),
        creatorId: c.creatorId.toString(),
        isOwner,
        title: c.title,
        description: c.description,
        type: c.type,
        target: c.target,
        topic: c.topic,
        difficulty: c.difficulty,
        teamId: c.teamId ? c.teamId.toString() : undefined,
        startDate: c.startDate,
        endDate: c.endDate,
        points: c.points,
        status: computedStatus,
        visibility: c.visibility,
        targetMode: c.targetMode,
        consecutiveDays: c.consecutiveDays,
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
   * Get detailed challenge info + participant leaderboard.
   */
  public async getChallengeById(
    clerkUserId: string,
    challengeId: string
  ): Promise<ChallengeDto> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) throw new AppError("User not found", 404);

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) throw new AppError("Challenge not found", 404);

    // If TEAM challenge, verify membership
    if (challenge.teamId) {
      const membership = await TeamMember.findOne({
        teamId: challenge.teamId,
        userId: user._id,
      });
      if (!membership) {
        throw new AppError("Access denied: You must be a member of this team to view this challenge", 403);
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
    const isOwner = challenge.creatorId.toString() === user._id.toString();
    const computedStatus = isCompletedByUser ? "COMPLETED" : challenge.status;

    // Format participant leaderboard
    const formattedParticipants: ChallengeParticipantDto[] = participants
      .filter((p) => p.userId)
      .map((p) => ({
        userId: p.userId._id.toString(),
        name: p.userId.name,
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

    return {
      id: challenge._id.toString(),
      creatorId: challenge.creatorId.toString(),
      isOwner,
      title: challenge.title,
      description: challenge.description,
      type: challenge.type,
      target: challenge.target,
      topic: challenge.topic,
      difficulty: challenge.difficulty,
      teamId: challenge.teamId ? challenge.teamId.toString() : undefined,
      startDate: challenge.startDate,
      endDate: challenge.endDate,
      points: challenge.points,
      status: computedStatus,
      visibility: challenge.visibility,
      targetMode: challenge.targetMode,
      consecutiveDays: challenge.consecutiveDays,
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
   * Join an active challenge.
   */
  public async joinChallenge(
    clerkUserId: string,
    challengeId: string
  ): Promise<ChallengeDto> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) throw new AppError("User not found", 404);

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) throw new AppError("Challenge not found", 404);

    if (challenge.teamId) {
      const membership = await TeamMember.findOne({
        teamId: challenge.teamId,
        userId: user._id,
      });
      if (!membership) {
        throw new AppError("You must be a member of the team to join this team challenge", 403);
      }
    }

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
   * Leave an uncompleted challenge.
   */
  public async leaveChallenge(
    clerkUserId: string,
    challengeId: string
  ): Promise<boolean> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) throw new AppError("User not found", 404);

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
