import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import LeetCodeProfile from "@/lib/db/models/LeetCodeProfile";
import UserBadge from "@/lib/db/models/UserBadge";
import { IBadgeDocument } from "@/lib/db/models/Badge";
import ChallengeParticipant from "@/lib/db/models/ChallengeParticipant";
import { IChallengeDocument } from "@/lib/db/models/Challenge";
import { analyticsService } from "./analytics.service";
import { masteryService } from "./mastery.service";
import { AppError } from "../middleware/error.middleware";

export const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "app",
  "auth",
  "login",
  "signin",
  "sign-in",
  "signup",
  "sign-up",
  "settings",
  "profile",
  "discover",
  "challenges",
  "teams",
  "leaderboard",
  "analytics",
  "badges",
  "activity",
  "u",
  "user",
  "users",
  "explore",
  "verify",
  "verification",
  "leetcode",
  "help",
  "support",
  "root",
  "null",
  "undefined",
  "public",
  "private",
]);

export interface PublicBadgeDto {
  name: string;
  description: string;
  icon: string;
  category: string;
  earnedAt: string | Date;
}

export interface PublicTopicDto {
  name: string;
  solvedCount: number;
}

export interface PublicProfileDto {
  isPrivate: boolean;
  user: {
    displayName: string;
    username: string;
    profileImage: string;
    bio?: string;
    memberSince: string | Date;
    githubUrl?: string;
    linkedinUrl?: string;
    websiteUrl?: string;
  };
  stats?: {
    totalSolved: number;
    easySolved: number;
    mediumSolved: number;
    hardSolved: number;
    streak: number;
    masteryScore: number;
    masteryInterpretation: string;
    understandingScore: number;
    completedChecks: number;
  };
  leetcode?: {
    isConnected: boolean;
    isVerified: boolean;
    username: string;
    ranking?: number;
    profileUrl: string;
  };
  topics?: PublicTopicDto[];
  challenges?: {
    completedCount: number;
    activeCount: number;
  };
  badges?: PublicBadgeDto[];
}

export function isUsernameReserved(username: string): boolean {
  if (!username) return false;
  return RESERVED_USERNAMES.has(username.toLowerCase().trim());
}

export function slugifyUsername(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^_+|_+$/g, "")
    .substring(0, 30);
}

export class PublicProfileService {
  /**
   * Generates a unique, collision-resistant public username slug.
   */
  public async generateUniqueUsername(
    name: string,
    email: string = "",
    userId?: string
  ): Promise<string> {
    await connectToDatabase();

    const nameSlug = slugifyUsername(name);
    const emailPrefix = email ? slugifyUsername(email.split("@")[0]) : "";
    let candidate = nameSlug && nameSlug.length >= 3 ? nameSlug : emailPrefix || "developer";

    if (candidate.length < 3) {
      candidate = `${candidate}_dev`;
    }

    if (isUsernameReserved(candidate)) {
      candidate = `${candidate}_dev`;
    }

    // Check if candidate is available
    const existing = await User.findOne({
      username: candidate,
      ...(userId ? { _id: { $ne: userId } } : {}),
    });

    if (!existing) {
      return candidate;
    }

    // If collided, append a random numerical suffix
    for (let i = 1; i <= 50; i++) {
      const suffix = Math.floor(100 + Math.random() * 900);
      const testSlug = `${candidate.substring(0, 25)}_${suffix}`;
      const found = await User.findOne({
        username: testSlug,
        ...(userId ? { _id: { $ne: userId } } : {}),
      });
      if (!found) {
        return testSlug;
      }
    }

    return `dev_${Date.now().toString(36)}`;
  }

  /**
   * Ensures a user has a valid public username assigned.
   */
  public async ensureUserHasUsername(user: IUserDocument): Promise<string> {
    if (user.username && user.username.trim()) {
      return user.username;
    }

    const username = await this.generateUniqueUsername(
      user.name || "Developer",
      user.email,
      user._id.toString()
    );

    user.username = username;
    if (!user.profileVisibility) {
      user.profileVisibility = "PUBLIC";
    }
    await user.save();
    return username;
  }

  /**
   * Retrieve sanitized public developer profile by username.
   */
  public async getPublicProfileByUsername(
    rawUsername: string
  ): Promise<PublicProfileDto> {
    await connectToDatabase();

    if (!rawUsername || typeof rawUsername !== "string") {
      throw new AppError("Invalid username provided", 400);
    }

    const normalized = rawUsername.toLowerCase().trim();

    // 1. Find user by username or fallback identifiers
    let user = await User.findOne({
      $or: [
        { username: normalized },
        { supabaseUserId: rawUsername },
        { clerkId: rawUsername },
      ],
    });

    if (!user) {
      throw new AppError("Developer profile not found", 404);
    }

    // Ensure user has a persistent username
    if (!user.username) {
      await this.ensureUserHasUsername(user);
    }

    const username = user.username || normalized;
    const isPrivate = user.profileVisibility === "PRIVATE";

    // 2. If profile is PRIVATE: return minimal safe identity card
    if (isPrivate) {
      return {
        isPrivate: true,
        user: {
          displayName: user.name,
          username,
          profileImage: user.profileImage || "",
          bio: "",
          memberSince: user.createdAt,
        },
      };
    }

    // 3. If profile is PUBLIC: parallel query all public achievements & metrics
    const authId = user.supabaseUserId || user.clerkId || user._id.toString();

    const [lcProfile, userBadges, participations, analytics, mastery] =
      await Promise.all([
        LeetCodeProfile.findOne({ userId: user._id }),
        UserBadge.find({ userId: user._id }).populate<{ badgeId: IBadgeDocument }>("badgeId"),
        ChallengeParticipant.find({ userId: user._id }).populate<{ challengeId: IChallengeDocument }>("challengeId"),
        analyticsService.getUserAnalytics(authId).catch(() => null),
        masteryService.getMasteryScore(authId).catch(() => null),
      ]);

    // Format Solved Problems Breakdown & Streaks
    const totalSolved = lcProfile?.problemsSolved?.total ?? analytics?.totalSolved ?? 0;
    const easySolved = lcProfile?.problemsSolved?.easy ?? analytics?.easySolved ?? 0;
    const mediumSolved = lcProfile?.problemsSolved?.medium ?? analytics?.mediumSolved ?? 0;
    const hardSolved = lcProfile?.problemsSolved?.hard ?? analytics?.hardSolved ?? 0;
    const streak = lcProfile?.streak ?? analytics?.currentStreak ?? 0;

    // Format Mastery & Understanding
    const masteryScore = mastery?.hasEnoughData ? mastery.score : mastery?.score || 0;
    const masteryInterpretation = mastery?.interpretation || "Developing";
    const understandingScore =
      mastery?.understandingScore && mastery.understandingScore > 0
        ? mastery.understandingScore
        : analytics?.averageUnderstandingScore
        ? Math.round(analytics.averageUnderstandingScore)
        : 0;
    const completedChecks = analytics?.completedChecks ?? 0;

    // Format LeetCode Info
    const isConnected = Boolean(lcProfile && lcProfile.syncStatus !== "NOT_CONNECTED");
    const lcUsername = lcProfile?.username || user.leetcodeUsername || "";
    const isVerified = Boolean(lcProfile?.isVerified);
    const lcRanking = lcProfile?.ranking || analytics?.leetcodeRanking;
    const lcProfileUrl = lcUsername ? `https://leetcode.com/u/${lcUsername}` : "";

    // Format Top Topics (from LeetCode topics or analytics)
    const rawTopics =
      lcProfile?.topics && lcProfile.topics.length > 0
        ? lcProfile.topics
        : (analytics?.topTopics || []).map((t) => ({
            name: t.topic,
            solvedCount: t.solvedCount,
          }));

    const topics: PublicTopicDto[] = rawTopics
      .filter((t) => t.solvedCount > 0)
      .slice(0, 6)
      .map((t) => ({
        name: t.name,
        solvedCount: t.solvedCount,
      }));

    // Format Public Challenges (Only public or non-removed challenges)
    let completedChallengesCount = 0;
    let activeChallengesCount = 0;

    for (const p of participations) {
      const ch = p.challengeId as unknown as IChallengeDocument | null;
      if (!ch) continue;
      if (ch.moderationStatus === "REMOVED") continue;

      if (p.completed) {
        completedChallengesCount++;
      } else if (ch.status === "ACTIVE") {
        activeChallengesCount++;
      }
    }

    // Format Earned Badges
    const badges: PublicBadgeDto[] = userBadges
      .filter((ub) => ub.badgeId)
      .map((ub) => {
        const b = ub.badgeId;
        return {
          name: b.name,
          description: b.description,
          icon: b.icon,
          category: b.category,
          earnedAt: ub.earnedAt,
        };
      });

    return {
      isPrivate: false,
      user: {
        displayName: user.name,
        username,
        profileImage: user.profileImage || "",
        bio: user.bio || "",
        memberSince: user.createdAt,
        githubUrl: user.githubUrl || undefined,
        linkedinUrl: user.linkedinUrl || undefined,
        websiteUrl: user.websiteUrl || undefined,
      },
      stats: {
        totalSolved,
        easySolved,
        mediumSolved,
        hardSolved,
        streak,
        masteryScore,
        masteryInterpretation,
        understandingScore,
        completedChecks,
      },
      leetcode: lcUsername
        ? {
            isConnected,
            isVerified,
            username: lcUsername,
            ranking: lcRanking,
            profileUrl: lcProfileUrl,
          }
        : undefined,
      topics: topics.length > 0 ? topics : undefined,
      challenges: {
        completedCount: completedChallengesCount,
        activeCount: activeChallengesCount,
      },
      badges: badges.length > 0 ? badges : undefined,
    };
  }
}

export const publicProfileService = new PublicProfileService();
