import crypto from "crypto";
import { connectToDatabase } from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import LeetCodeProfile, {
  ILeetCodeProfileDocument,
} from "@/lib/db/models/LeetCodeProfile";
import ChallengeParticipant from "@/lib/db/models/ChallengeParticipant";
import { leetCodeAdapter } from "../adapters/leetcode.adapter";
import { activityService } from "./activity.service";
import { challengeService } from "./challenge.service";
import { badgeService } from "./badge.service";
import { AppError } from "../middleware/error.middleware";

export interface LeetCodeProfileResponseDto {
  id: string;
  clerkUserId: string;
  username: string;
  ranking: number;
  problemsSolved: {
    total: number;
    easy: number;
    medium: number;
    hard: number;
  };
  recentSubmissions: Array<{
    title: string;
    titleSlug: string;
    statusDisplay: string;
    lang: string;
    timestamp: number;
  }>;
  topics: Array<{
    name: string;
    solvedCount: number;
  }>;
  languages: Array<{
    name: string;
    solvedCount: number;
  }>;
  badges: Array<{
    name: string;
    icon: string;
  }>;
  isVerified: boolean;
  isConnected: boolean;
  verificationCode?: string;
  verificationUrl?: string;
  verificationCodeExpiresAt?: Date | string;
  verifiedAt?: Date | string;
  streak: number;
  lastSynced: Date | string;
  syncStatus: "NOT_CONNECTED" | "PENDING_VERIFICATION" | "CONNECTED" | "SYNCING" | "SYNCED" | "SYNC_FAILED";
  syncError?: string;
}

export interface SyncSummaryDto {
  newProblems: number;
  updatedStats: boolean;
  streak: number;
  profile: LeetCodeProfileResponseDto;
}

export function getVerificationUrl(token: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${baseUrl.replace(/\/+$/, "")}/leetcode/verify/${token}`;
}

export function formatLeetCodeProfileResponse(
  profile: ILeetCodeProfileDocument
): LeetCodeProfileResponseDto {
  const token = profile.verificationCode || "";
  return {
    id: profile._id.toString(),
    clerkUserId: profile.clerkUserId,
    username: profile.username,
    ranking: profile.ranking || 0,
    problemsSolved: profile.problemsSolved || {
      total: 0,
      easy: 0,
      medium: 0,
      hard: 0,
    },
    recentSubmissions: profile.recentSubmissions || [],
    topics: profile.topics || [],
    languages: profile.languages || [],
    badges: profile.badges || [],
    isVerified: profile.isVerified || false,
    isConnected: profile.isConnected || false,
    verificationCode: token,
    verificationUrl: token ? getVerificationUrl(token) : undefined,
    verificationCodeExpiresAt: profile.verificationCodeExpiresAt || undefined,
    verifiedAt: profile.verifiedAt || undefined,
    streak: profile.streak || 0,
    lastSynced: profile.lastSynced,
    syncStatus: profile.syncStatus || "NOT_CONNECTED",
    syncError: profile.syncError || "",
  };
}

/**
 * Generate a cryptographically random temporary verification token e.g. CSYNC-A9F3C18E72D0
 */
function generateVerificationToken(): string {
  const randomHex = crypto.randomBytes(6).toString("hex").toUpperCase();
  return `CSYNC-${randomHex}`;
}

/**
 * Calculate practice streak based on actual submission timestamps.
 */
function calculateStreak(
  recentSubmissions: Array<{ statusDisplay: string; timestamp: number }>
): number {
  const acceptedTimestamps = (recentSubmissions || [])
    .filter((s) => s.statusDisplay?.toLowerCase() === "accepted" && s.timestamp > 0)
    .map((s) => s.timestamp);

  if (acceptedTimestamps.length === 0) return 0;

  const uniqueDates = new Set<string>();
  for (const ts of acceptedTimestamps) {
    const d = new Date(ts * 1000);
    uniqueDates.add(d.toISOString().split("T")[0]);
  }

  const sortedDates = Array.from(uniqueDates).sort().reverse();
  if (sortedDates.length === 0) return 0;

  const todayStr = new Date().toISOString().split("T")[0];
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  const mostRecent = sortedDates[0];
  if (mostRecent !== todayStr && mostRecent !== yesterdayStr) {
    return 0;
  }

  let streak = 1;
  let currDate = new Date(mostRecent);

  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(sortedDates[i]);
    const diffDays = Math.round(
      (currDate.getTime() - prevDate.getTime()) / (1000 * 3600 * 24)
    );
    if (diffDays === 1) {
      streak++;
      currDate = prevDate;
    } else if (diffDays === 0) {
      continue;
    } else {
      break;
    }
  }

  return streak;
}

export class LeetCodeService {
  /**
   * Initiate connection and generate temporary verification URL token.
   */
  public async connectProfile(
    clerkUserId: string,
    username: string
  ): Promise<LeetCodeProfileResponseDto> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      throw new AppError("CodeSync user profile not found", 404);
    }

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      throw new AppError("Please enter a valid LeetCode username", 400);
    }

    // 1. Duplicate Protection: Check if another user has already verified this username
    const existingVerified = await LeetCodeProfile.findOne({
      username: new RegExp(`^${trimmedUsername}$`, "i"),
      isVerified: true,
      clerkUserId: { $ne: clerkUserId },
    });

    if (existingVerified) {
      throw new AppError(
        "This LeetCode profile is already connected to another CodeSync account.",
        409
      );
    }

    // 2. Validate profile existence on LeetCode
    const normalizedData = await leetCodeAdapter.fetchUserProfile(trimmedUsername);

    // 3. Find or create LeetCodeProfile record for current user
    let profile = await LeetCodeProfile.findOne({ clerkUserId });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000); // 15 minutes expiration

    // Generate fresh cryptographically random verification token if expired, missing, or username changed
    let verificationToken = profile?.verificationCode;
    if (
      !verificationToken ||
      profile?.username.toLowerCase() !== normalizedData.username.toLowerCase() ||
      !profile?.verificationCodeExpiresAt ||
      profile.verificationCodeExpiresAt < now
    ) {
      verificationToken = generateVerificationToken();
    }

    if (!profile) {
      profile = new LeetCodeProfile({
        clerkUserId,
        userId: user._id,
        username: normalizedData.username,
        ranking: normalizedData.ranking,
        problemsSolved: normalizedData.problemsSolved,
        recentSubmissions: normalizedData.recentSubmissions,
        topics: normalizedData.topics,
        languages: normalizedData.languages,
        badges: normalizedData.badges,
        isVerified: false,
        isConnected: false,
        verificationCode: verificationToken,
        verificationCodeCreatedAt: now,
        verificationCodeExpiresAt: expiresAt,
        syncStatus: "PENDING_VERIFICATION",
        syncError: "",
      });
    } else {
      profile.username = normalizedData.username;
      profile.ranking = normalizedData.ranking;
      profile.problemsSolved = normalizedData.problemsSolved;
      profile.recentSubmissions = normalizedData.recentSubmissions;
      profile.topics = normalizedData.topics;
      profile.languages = normalizedData.languages;
      profile.badges = normalizedData.badges;
      profile.isVerified = false;
      profile.isConnected = false;
      profile.verificationCode = verificationToken;
      profile.verificationCodeCreatedAt = now;
      profile.verificationCodeExpiresAt = expiresAt;
      profile.syncStatus = "PENDING_VERIFICATION";
      profile.syncError = "";
    }

    await profile.save();
    return formatLeetCodeProfileResponse(profile);
  }

  /**
   * Check public Websites section of LeetCode profile for verification URL/token.
   */
  public async verifyProfile(
    clerkUserId: string
  ): Promise<LeetCodeProfileResponseDto> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      throw new AppError("CodeSync user profile not found", 404);
    }

    const profile = await LeetCodeProfile.findOne({ clerkUserId });
    if (!profile) {
      throw new AppError("No pending LeetCode connection found. Please enter your username first.", 404);
    }

    if (profile.isVerified) {
      return formatLeetCodeProfileResponse(profile);
    }

    if (!profile.verificationCode) {
      throw new AppError("No active verification code found. Please connect your LeetCode username first.", 400);
    }

    // Check expiration
    if (
      profile.verificationCodeExpiresAt &&
      new Date() > profile.verificationCodeExpiresAt
    ) {
      throw new AppError("Your verification link has expired.", 400);
    }

    const verificationUrl = getVerificationUrl(profile.verificationCode);

    // Check public Websites section on LeetCode
    const isUrlPresent = await leetCodeAdapter.checkVerificationCode(
      profile.username,
      profile.verificationCode,
      verificationUrl
    );

    if (!isUrlPresent) {
      throw new AppError(
        "The verification link was not found on your LeetCode profile. Make sure you added it to the Websites section and saved your profile, then try again.",
        400
      );
    }

    // Mark as verified & active
    profile.isVerified = true;
    profile.isConnected = true;
    profile.verifiedAt = new Date();
    profile.syncStatus = "CONNECTED";
    profile.lastSynced = new Date();

    // Invalidate verification token & expiration
    profile.verificationCode = "";
    profile.verificationCodeExpiresAt = undefined;

    // Calculate streak and set initial submission keys
    profile.streak = calculateStreak(profile.recentSubmissions);
    profile.knownSubmissionKeys = profile.recentSubmissions.map(
      (s) => `${s.titleSlug || s.title}_${s.timestamp}`
    );

    await profile.save();

    // Update user model with verified username
    await User.findByIdAndUpdate(user._id, {
      leetcodeUsername: profile.username,
    });

    // Run initial sync & badge evaluation
    await this.syncProfile(clerkUserId);

    const updatedProfile = await LeetCodeProfile.findOne({ clerkUserId });
    return formatLeetCodeProfileResponse(updatedProfile || profile);
  }

  /**
   * Fetch connected LeetCode profile for authenticated user.
   */
  public async getProfile(
    clerkUserId: string
  ): Promise<LeetCodeProfileResponseDto | { syncStatus: "NOT_CONNECTED" }> {
    try {
      await connectToDatabase();

      const profile = await LeetCodeProfile.findOne({ clerkUserId });
      if (!profile) {
        return { syncStatus: "NOT_CONNECTED" };
      }

      return formatLeetCodeProfileResponse(profile);
    } catch (err) {
      console.warn(
        "MongoDB connection unavailable in getProfile:",
        err instanceof Error ? err.message : err
      );
      return { syncStatus: "NOT_CONNECTED" };
    }
  }

  /**
   * Manually refresh/synchronize connected LeetCode data.
   */
  public async syncProfile(
    clerkUserId: string
  ): Promise<SyncSummaryDto> {
    await connectToDatabase();

    const profile = await LeetCodeProfile.findOne({ clerkUserId });
    if (!profile) {
      throw new AppError("No LeetCode profile connection found", 404);
    }

    if (!profile.isVerified) {
      throw new AppError("Please verify your LeetCode profile before syncing", 400);
    }

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      throw new AppError("User not found", 404);
    }

    try {
      const normalizedData = await leetCodeAdapter.fetchUserProfile(
        profile.username
      );

      // Deduplication: Detect newly observed accepted submissions
      const knownSet = new Set(profile.knownSubmissionKeys || []);
      let newProblemsCount = 0;

      for (const sub of normalizedData.recentSubmissions) {
        if (sub.statusDisplay?.toLowerCase() === "accepted") {
          const sig = `${sub.titleSlug || sub.title}_${sub.timestamp}`;
          if (!knownSet.has(sig)) {
            newProblemsCount++;
            knownSet.add(sig);

            // Log activity event for new accepted submission
            await activityService.createActivity(user._id, "PROBLEM_SOLVED", {
              problemTitle: sub.title,
              problemSlug: sub.titleSlug,
              lang: sub.lang,
              timestamp: sub.timestamp,
            });
          }
        }
      }

      // Calculate streak from updated submissions
      const newStreak = calculateStreak(normalizedData.recentSubmissions);

      // Preserve data and update profile fields
      profile.ranking = normalizedData.ranking;
      profile.problemsSolved = normalizedData.problemsSolved;
      profile.recentSubmissions = normalizedData.recentSubmissions;
      profile.topics = normalizedData.topics;
      profile.languages = normalizedData.languages;
      profile.badges = normalizedData.badges;
      profile.streak = newStreak;
      profile.knownSubmissionKeys = Array.from(knownSet);
      profile.lastSynced = new Date();
      profile.syncStatus = "SYNCED";
      profile.syncError = "";

      await profile.save();

      // Trigger challenge evaluations for active challenges user is participating in
      const userChallenges = await ChallengeParticipant.find({ userId: user._id });
      for (const cp of userChallenges) {
        await challengeService.evaluateUserProgress(user._id, cp.challengeId);
      }

      // Idempotently evaluate milestone badges
      await badgeService.evaluateUserBadges(user._id);

      return {
        newProblems: newProblemsCount,
        updatedStats: true,
        streak: newStreak,
        profile: formatLeetCodeProfileResponse(profile),
      };
    } catch (error: unknown) {
      const errorMsg =
        error instanceof Error ? error.message : "Sync failed";

      // PRESERVE EXISTING DATA safely on LeetCode API failures
      profile.syncStatus = "SYNC_FAILED";
      profile.syncError = errorMsg;
      await profile.save();

      return {
        newProblems: 0,
        updatedStats: false,
        streak: profile.streak || 0,
        profile: formatLeetCodeProfileResponse(profile),
      };
    }
  }

  /**
   * Disconnect LeetCode profile from CodeSync user.
   */
  public async disconnectProfile(clerkUserId: string): Promise<boolean> {
    await connectToDatabase();

    await LeetCodeProfile.deleteOne({ clerkUserId });
    await User.updateOne({ clerkId: clerkUserId }, { leetcodeUsername: "" });

    return true;
  }
}

export const leetCodeService = new LeetCodeService();
