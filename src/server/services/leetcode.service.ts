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
import { findUserByAuthId } from "../utils/auth-helpers";

async function findProfileByAuthId(authId: string, userId?: any) {
  const query: any[] = [{ supabaseUserId: authId }, { clerkUserId: authId }];
  if (userId) {
    query.push({ userId });
  }
  return LeetCodeProfile.findOne({ $or: query });
}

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
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.NEXT_PUBLIC_VERCEL_URL
      ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`
      : "") ||
    process.env.CLIENT_URL ||
    "http://localhost:3000";
  return `${baseUrl.replace(/\/+$/, "")}/leetcode/verify/${token}`;
}

export function formatLeetCodeProfileResponse(
  profile: ILeetCodeProfileDocument
): LeetCodeProfileResponseDto {
  const token = profile.verificationCode || "";
  const authId = profile.supabaseUserId || profile.clerkUserId || "";
  return {
    id: profile._id.toString(),
    clerkUserId: authId,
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

export interface VerificationSessionStatusDto {
  sessionId?: string;
  status: "NOT_STARTED" | "PENDING" | "VERIFIED" | "EXPIRED" | "FAILED" | "LOCKED";
  username: string;
  assignedProblem?: {
    questionId: string;
    frontendQuestionId: string;
    title: string;
    titleSlug: string;
    difficulty: string;
    url: string;
  };
  startedAt?: Date | string;
  expiresAt?: Date | string;
  timeRemainingSeconds?: number;
  attemptNumber: number;
  failureCount: number;
  lockedUntil?: Date | string;
  detectedSubmission?: {
    id?: string;
    titleSlug: string;
    timestamp: number;
    statusDisplay: string;
    lang: string;
  };
  profile?: LeetCodeProfileResponseDto;
  message?: string;
}

interface ProblemCandidate {
  slug: string;
  number: string;
  title: string;
  difficulty: "Easy" | "Medium";
}

const VERIFICATION_PROBLEM_POOL: ProblemCandidate[] = [
  { slug: "two-sum", number: "1", title: "Two Sum", difficulty: "Easy" },
  { slug: "palindrome-number", number: "9", title: "Palindrome Number", difficulty: "Easy" },
  { slug: "roman-to-integer", number: "13", title: "Roman to Integer", difficulty: "Easy" },
  { slug: "longest-common-prefix", number: "14", title: "Longest Common Prefix", difficulty: "Easy" },
  { slug: "valid-parentheses", number: "20", title: "Valid Parentheses", difficulty: "Easy" },
  { slug: "merge-two-sorted-lists", number: "21", title: "Merge Two Sorted Lists", difficulty: "Easy" },
  { slug: "remove-duplicates-from-sorted-array", number: "26", title: "Remove Duplicates from Sorted Array", difficulty: "Easy" },
  { slug: "search-insert-position", number: "35", title: "Search Insert Position", difficulty: "Easy" },
  { slug: "length-of-last-word", number: "58", title: "Length of Last Word", difficulty: "Easy" },
  { slug: "plus-one", number: "66", title: "Plus One", difficulty: "Easy" },
  { slug: "add-binary", number: "67", title: "Add Binary", difficulty: "Easy" },
  { slug: "sqrtx", number: "69", title: "Sqrt(x)", difficulty: "Easy" },
  { slug: "climbing-stairs", number: "70", title: "Climbing Stairs", difficulty: "Easy" },
  { slug: "merge-sorted-array", number: "88", title: "Merge Sorted Array", difficulty: "Easy" },
  { slug: "same-tree", number: "100", title: "Same Tree", difficulty: "Easy" },
  { slug: "symmetric-tree", number: "101", title: "Symmetric Tree", difficulty: "Easy" },
  { slug: "maximum-depth-of-binary-tree", number: "104", title: "Maximum Depth of Binary Tree", difficulty: "Easy" },
  { slug: "best-time-to-buy-and-sell-stock", number: "121", title: "Best Time to Buy and Sell Stock", difficulty: "Easy" },
  { slug: "valid-palindrome", number: "125", title: "Valid Palindrome", difficulty: "Easy" },
  { slug: "single-number", number: "136", title: "Single Number", difficulty: "Easy" },
  { slug: "majority-element", number: "169", title: "Majority Element", difficulty: "Easy" },
  { slug: "reverse-linked-list", number: "206", title: "Reverse Linked List", difficulty: "Easy" },
  { slug: "contains-duplicate", number: "217", title: "Contains Duplicate", difficulty: "Easy" },
  { slug: "invert-binary-tree", number: "226", title: "Invert Binary Tree", difficulty: "Easy" },
  { slug: "power-of-two", number: "231", title: "Power of Two", difficulty: "Easy" },
  { slug: "valid-anagram", number: "242", title: "Valid Anagram", difficulty: "Easy" },
  { slug: "reverse-string", number: "344", title: "Reverse String", difficulty: "Easy" },
  { slug: "fizz-buzz", number: "412", title: "Fizz Buzz", difficulty: "Easy" },
  { slug: "binary-search", number: "704", title: "Binary Search", difficulty: "Easy" },
  { slug: "middle-of-the-linked-list", number: "876", title: "Middle of the Linked List", difficulty: "Easy" },
  { slug: "defanging-an-ip-address", number: "1108", title: "Defanging an IP Address", difficulty: "Easy" },
  { slug: "subtract-the-product-and-sum-of-digits-of-an-integer", number: "1281", title: "Subtract the Product and Sum of Digits of an Integer", difficulty: "Easy" },
  { slug: "number-of-good-pairs", number: "1512", title: "Number of Good Pairs", difficulty: "Easy" },
  { slug: "richest-customer-wealth", number: "1672", title: "Richest Customer Wealth", difficulty: "Easy" },
  { slug: "running-sum-of-1d-array", number: "1480", title: "Running Sum of 1d Array", difficulty: "Easy" },
  { slug: "final-value-of-variable-after-performing-operations", number: "2011", title: "Final Value of Variable After Performing Operations", difficulty: "Easy" },
];

/**
 * Safely select a random, publicly accessible, non-premium LeetCode problem.
 */
async function selectRandomOpenProblem(excludeSlug?: string): Promise<{
  questionId: string;
  frontendQuestionId: string;
  title: string;
  titleSlug: string;
  difficulty: string;
  url: string;
}> {
  const filtered = VERIFICATION_PROBLEM_POOL.filter(
    (p) => !excludeSlug || p.slug.toLowerCase() !== excludeSlug.toLowerCase()
  );
  const pool = filtered.length > 0 ? filtered : VERIFICATION_PROBLEM_POOL;
  const shuffled = [...pool].sort(() => Math.random() - 0.5);

  for (const candidate of shuffled) {
    try {
      const details = await leetCodeAdapter.fetchQuestionDetailsForVerification(candidate.slug);
      if (!details.isPaidOnly && details.titleSlug) {
        return {
          questionId: details.questionId || candidate.number,
          frontendQuestionId: details.questionFrontendId || candidate.number,
          title: details.title || candidate.title,
          titleSlug: details.titleSlug || candidate.slug,
          difficulty: details.difficulty || candidate.difficulty,
          url: details.url || `https://leetcode.com/problems/${candidate.slug}/`,
        };
      }
    } catch {
      // Silently try next candidate on error without consuming attempt
      continue;
    }
  }

  // Safe fallback to first candidate
  const fallback = pool[0];
  return {
    questionId: fallback.number,
    frontendQuestionId: fallback.number,
    title: fallback.title,
    titleSlug: fallback.slug,
    difficulty: fallback.difficulty,
    url: `https://leetcode.com/problems/${fallback.slug}/`,
  };
}

export class LeetCodeService {
  /**
   * Start or resume a 3-minute assigned-problem verification session.
   */
  public async startVerificationSession(
    clerkUserId: string,
    username: string
  ): Promise<VerificationSessionStatusDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) {
      throw new AppError("CodeSync user profile not found", 404);
    }

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      throw new AppError("Please enter a valid LeetCode username", 400);
    }

    // 1. Duplicate Claim Protection: Verify no other user has verified this LeetCode account
    const existingVerified = await LeetCodeProfile.findOne({
      username: new RegExp(`^${trimmedUsername}$`, "i"),
      isVerified: true,
      userId: { $ne: user._id },
    });

    if (existingVerified) {
      throw new AppError(
        "This LeetCode profile is already connected to another CodeSync account.",
        409
      );
    }

    let profile = await findProfileByAuthId(clerkUserId, user._id);
    const now = new Date();

    // 2. Cooldown Enforcement: Check 24-hour lockout
    if (profile?.verificationLockedUntil) {
      if (now < profile.verificationLockedUntil) {
        const remainingMs = profile.verificationLockedUntil.getTime() - now.getTime();
        const remainingHours = Math.ceil(remainingMs / (1000 * 60 * 60));
        return {
          status: "LOCKED",
          username: profile.username || trimmedUsername,
          attemptNumber: 3,
          failureCount: 3,
          lockedUntil: profile.verificationLockedUntil,
          message: `Verification temporarily locked. You've reached the maximum number of verification attempts. Please try again after 24 hours (approx ${remainingHours}h remaining).`,
        };
      } else {
        // Cooldown has expired -> reset failure counter
        profile.verificationFailureCount = 0;
        profile.verificationLockedUntil = undefined;
      }
    }

    // 3. Confirm public profile existence on LeetCode
    const normalizedData = await leetCodeAdapter.fetchUserProfile(trimmedUsername);

    // 4. Resume existing active session if valid, unexpired, and for the same username
    if (
      profile?.verificationSession &&
      profile.verificationSession.status === "PENDING" &&
      profile.username.toLowerCase() === normalizedData.username.toLowerCase() &&
      profile.verificationSession.expiresAt &&
      now < new Date(profile.verificationSession.expiresAt)
    ) {
      const expiresAt = new Date(profile.verificationSession.expiresAt);
      const remainingSeconds = Math.max(
        0,
        Math.floor((expiresAt.getTime() - now.getTime()) / 1000)
      );

      return {
        sessionId: profile.verificationSession.sessionId,
        status: "PENDING",
        username: profile.username,
        assignedProblem: profile.verificationSession.assignedProblem,
        startedAt: profile.verificationSession.startedAt,
        expiresAt: profile.verificationSession.expiresAt,
        timeRemainingSeconds: remainingSeconds,
        attemptNumber: profile.verificationSession.attemptNumber || 1,
        failureCount: profile.verificationFailureCount || 0,
      };
    }

    // 5. Select a random open problem with safety check
    const problem = await selectRandomOpenProblem(profile?.lastAssignedProblemSlug);
    const sessionDurationMs = 3 * 60 * 1000; // 3 minutes
    const expiresAt = new Date(now.getTime() + sessionDurationMs);
    const failureCount = profile?.verificationFailureCount || 0;
    const attemptNumber = Math.min(failureCount + 1, 3);
    const sessionId = crypto.randomUUID ? crypto.randomUUID() : `vsec_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    if (!profile) {
      profile = new LeetCodeProfile({
        supabaseUserId: clerkUserId,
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
        syncStatus: "PENDING_VERIFICATION",
        syncError: "",
        verificationFailureCount: failureCount,
        lastAssignedProblemSlug: problem.titleSlug,
        verificationSession: {
          sessionId,
          assignedProblem: problem,
          startedAt: now,
          expiresAt,
          attemptNumber,
          status: "PENDING",
          failureReason: "",
        },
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
      profile.syncStatus = "PENDING_VERIFICATION";
      profile.syncError = "";
      profile.lastAssignedProblemSlug = problem.titleSlug;
      profile.verificationSession = {
        sessionId,
        assignedProblem: problem,
        startedAt: now,
        expiresAt,
        attemptNumber,
        status: "PENDING",
        failureReason: "",
      };
    }

    await profile.save();

    return {
      sessionId,
      status: "PENDING",
      username: profile.username,
      assignedProblem: problem,
      startedAt: now,
      expiresAt,
      timeRemainingSeconds: 180,
      attemptNumber,
      failureCount,
    };
  }

  /**
   * Check verification session status via 3-second polling.
   * Performs server-side timeline comparison (timestamp >= session.startedAt) and accepted submission check.
   */
  public async checkVerificationStatus(
    clerkUserId: string
  ): Promise<VerificationSessionStatusDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) {
      throw new AppError("CodeSync user profile not found", 404);
    }

    const profile = await findProfileByAuthId(clerkUserId, user._id);
    if (!profile || !profile.verificationSession) {
      return {
        status: "NOT_STARTED",
        username: profile?.username || "",
        attemptNumber: 1,
        failureCount: profile?.verificationFailureCount || 0,
      };
    }

    // If already verified, return idempotent success
    if (profile.isVerified) {
      return {
        sessionId: profile.verificationSession.sessionId,
        status: "VERIFIED",
        username: profile.username,
        attemptNumber: profile.verificationSession.attemptNumber || 1,
        failureCount: 0,
        profile: formatLeetCodeProfileResponse(profile),
      };
    }

    const now = new Date();

    // Check 24-hour lockout
    if (profile.verificationLockedUntil) {
      if (now < profile.verificationLockedUntil) {
        return {
          status: "LOCKED",
          username: profile.username,
          attemptNumber: 3,
          failureCount: 3,
          lockedUntil: profile.verificationLockedUntil,
          message:
            "Verification temporarily locked. You've reached the maximum number of verification attempts. Please try again after 24 hours.",
        };
      } else {
        profile.verificationFailureCount = 0;
        profile.verificationLockedUntil = undefined;
      }
    }

    const session = profile.verificationSession;

    // Check if terminal non-pending status already recorded
    if (session.status !== "PENDING") {
      return {
        sessionId: session.sessionId,
        status: session.status,
        username: profile.username,
        assignedProblem: session.assignedProblem,
        startedAt: session.startedAt,
        expiresAt: session.expiresAt,
        attemptNumber: session.attemptNumber || 1,
        failureCount: profile.verificationFailureCount || 0,
        lockedUntil: profile.verificationLockedUntil,
        detectedSubmission: session.detectedSubmission,
        message: session.failureReason,
      };
    }

    // 1. Timeline Expiration Check: session duration has elapsed (3 minutes)
    const sessionExpiresAt = new Date(session.expiresAt);
    if (now > sessionExpiresAt) {
      session.status = "EXPIRED";
      session.failureReason = "Verification attempt expired. You didn't submit the assigned problem within 3 minutes.";
      
      const newFailureCount = (profile.verificationFailureCount || 0) + 1;
      profile.verificationFailureCount = newFailureCount;

      if (newFailureCount >= 3) {
        profile.verificationLockedUntil = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24h lockout
        session.status = "LOCKED";
      }

      await profile.save();

      return {
        sessionId: session.sessionId,
        status: session.status,
        username: profile.username,
        assignedProblem: session.assignedProblem,
        startedAt: session.startedAt,
        expiresAt: session.expiresAt,
        timeRemainingSeconds: 0,
        attemptNumber: session.attemptNumber || 1,
        failureCount: newFailureCount,
        lockedUntil: profile.verificationLockedUntil,
        message:
          session.status === "LOCKED"
            ? "Verification temporarily locked. You've reached the maximum number of verification attempts. Please try again after 24 hours."
            : "Verification attempt expired. You didn't submit the assigned problem within 3 minutes.",
      };
    }

    // 2. Query recent submissions from LeetCode to detect qualifying new submission
    try {
      const submissions = await leetCodeAdapter.fetchRecentSubmissions(profile.username, 20);

      // Timeline boundaries: in epoch seconds
      const sessionStartSec = Math.floor(new Date(session.startedAt).getTime() / 1000);
      const sessionExpiresSec = Math.ceil(sessionExpiresAt.getTime() / 1000);
      const targetSlug = session.assignedProblem.titleSlug.toLowerCase();

      // VALID SUBMISSION CONDITION:
      // - matches assigned problem slug
      // - timestamp is AFTER or AT session start (strictly excludes historical submissions)
      // - timestamp is BEFORE or AT session expiration
      // - status is "Accepted"
      const qualifyingSubmission = submissions.find((sub) => {
        const slugMatches = (sub.titleSlug || "").toLowerCase() === targetSlug;
        const isAfterSessionStart = sub.timestamp >= sessionStartSec;
        const isBeforeSessionExpiry = sub.timestamp <= sessionExpiresSec;
        const isAccepted = sub.statusDisplay?.toLowerCase() === "accepted";
        return slugMatches && isAfterSessionStart && isBeforeSessionExpiry && isAccepted;
      });

      if (qualifyingSubmission) {
        // Double check duplicate claim before finalizing
        const duplicateCheck = await LeetCodeProfile.findOne({
          username: new RegExp(`^${profile.username}$`, "i"),
          isVerified: true,
          userId: { $ne: user._id },
        });

        if (duplicateCheck) {
          session.status = "FAILED";
          session.failureReason = "This LeetCode profile is already connected to another CodeSync account.";
          await profile.save();
          throw new AppError("This LeetCode profile is already connected to another CodeSync account.", 409);
        }

        // Successfully Verified!
        session.status = "VERIFIED";
        session.detectedSubmission = {
          titleSlug: qualifyingSubmission.titleSlug,
          timestamp: qualifyingSubmission.timestamp,
          statusDisplay: qualifyingSubmission.statusDisplay,
          lang: qualifyingSubmission.lang,
        };

        profile.isVerified = true;
        profile.isConnected = true;
        profile.verifiedAt = new Date();
        profile.syncStatus = "CONNECTED";
        profile.verificationFailureCount = 0;
        profile.verificationLockedUntil = undefined;
        profile.streak = calculateStreak(submissions);
        profile.knownSubmissionKeys = submissions.map((s) => `${s.titleSlug || s.title}_${s.timestamp}`);
        profile.lastSynced = new Date();

        await profile.save();

        // Update User document
        await User.findByIdAndUpdate(user._id, {
          leetcodeUsername: profile.username,
        });

        // Trigger initial profile sync asynchronously
        this.syncProfile(clerkUserId).catch((err) => {
          console.warn("Initial sync after verification warning:", err?.message || err);
        });

        const updatedProfile = await findProfileByAuthId(clerkUserId, user._id);

        return {
          sessionId: session.sessionId,
          status: "VERIFIED",
          username: profile.username,
          assignedProblem: session.assignedProblem,
          startedAt: session.startedAt,
          expiresAt: session.expiresAt,
          attemptNumber: session.attemptNumber || 1,
          failureCount: 0,
          detectedSubmission: session.detectedSubmission,
          profile: formatLeetCodeProfileResponse(updatedProfile || profile),
          message: "LeetCode profile verified successfully!",
        };
      }

      // Still waiting for qualifying submission within active 3-minute window
      const remainingSeconds = Math.max(
        0,
        Math.floor((sessionExpiresAt.getTime() - now.getTime()) / 1000)
      );

      return {
        sessionId: session.sessionId,
        status: "PENDING",
        username: profile.username,
        assignedProblem: session.assignedProblem,
        startedAt: session.startedAt,
        expiresAt: session.expiresAt,
        timeRemainingSeconds: remainingSeconds,
        attemptNumber: session.attemptNumber || 1,
        failureCount: profile.verificationFailureCount || 0,
      };
    } catch (err: unknown) {
      if (err instanceof AppError && err.statusCode === 409) {
        throw err;
      }
      // System/Network failure to reach LeetCode: DO NOT increment user failure attempts!
      console.warn("LeetCode submission check temporary error:", err instanceof Error ? err.message : err);
      const remainingSeconds = Math.max(
        0,
        Math.floor((sessionExpiresAt.getTime() - now.getTime()) / 1000)
      );
      return {
        sessionId: session.sessionId,
        status: "PENDING",
        username: profile.username,
        assignedProblem: session.assignedProblem,
        startedAt: session.startedAt,
        expiresAt: session.expiresAt,
        timeRemainingSeconds: remainingSeconds,
        attemptNumber: session.attemptNumber || 1,
        failureCount: profile.verificationFailureCount || 0,
        message: "Checking submission...",
      };
    }
  }

  /**
   * Regenerate problem assignment on request (e.g. user reports issue or candidate unavailable).
   * Does NOT consume an attempt.
   */
  public async regenerateAssignedProblem(
    clerkUserId: string
  ): Promise<VerificationSessionStatusDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    const profile = await findProfileByAuthId(clerkUserId, user?._id);
    if (!profile || !profile.verificationSession) {
      throw new AppError("No active verification session found", 404);
    }

    const now = new Date();
    const problem = await selectRandomOpenProblem(profile.lastAssignedProblemSlug);
    const expiresAt = new Date(now.getTime() + 3 * 60 * 1000);

    profile.lastAssignedProblemSlug = problem.titleSlug;
    profile.verificationSession.assignedProblem = problem;
    profile.verificationSession.startedAt = now;
    profile.verificationSession.expiresAt = expiresAt;
    profile.verificationSession.status = "PENDING";
    profile.verificationSession.failureReason = "";
    profile.verificationSession.detectedSubmission = undefined;

    await profile.save();

    return {
      sessionId: profile.verificationSession.sessionId,
      status: "PENDING",
      username: profile.username,
      assignedProblem: problem,
      startedAt: now,
      expiresAt,
      timeRemainingSeconds: 180,
      attemptNumber: profile.verificationSession.attemptNumber || 1,
      failureCount: profile.verificationFailureCount || 0,
      message: "Generated a new verification problem.",
    };
  }

  /**
   * Cancel an active verification session.
   */
  public async cancelVerificationSession(
    clerkUserId: string
  ): Promise<{ success: boolean }> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    const profile = await findProfileByAuthId(clerkUserId, user?._id);
    if (profile && profile.verificationSession && profile.verificationSession.status === "PENDING") {
      profile.verificationSession.status = "FAILED";
      profile.verificationSession.failureReason = "Verification cancelled by user.";
      await profile.save();
    }

    return { success: true };
  }

  /**
   * Initiate connection (backwards compatible alias for startVerificationSession).
   */
  public async connectProfile(
    clerkUserId: string,
    username: string
  ): Promise<LeetCodeProfileResponseDto> {
    await this.startVerificationSession(clerkUserId, username);
    const user = await findUserByAuthId(clerkUserId);
    const profile = await findProfileByAuthId(clerkUserId, user?._id);
    if (!profile) throw new AppError("Failed to initiate profile connection", 500);
    return formatLeetCodeProfileResponse(profile);
  }

  /**
   * Verify profile (backwards compatible alias for checkVerificationStatus).
   */
  public async verifyProfile(
    clerkUserId: string
  ): Promise<LeetCodeProfileResponseDto> {
    const status = await this.checkVerificationStatus(clerkUserId);
    if (status.status === "VERIFIED" && status.profile) {
      return status.profile;
    }
    const user = await findUserByAuthId(clerkUserId);
    const profile = await findProfileByAuthId(clerkUserId, user?._id);
    if (!profile) throw new AppError("No LeetCode profile found", 404);
    return formatLeetCodeProfileResponse(profile);
  }

  /**
   * Fetch connected LeetCode profile for authenticated user.
   */
  public async getProfile(
    clerkUserId: string
  ): Promise<LeetCodeProfileResponseDto | { syncStatus: "NOT_CONNECTED" }> {
    try {
      await connectToDatabase();

      const user = await findUserByAuthId(clerkUserId);
      const profile = await findProfileByAuthId(clerkUserId, user?._id);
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

    const user = await findUserByAuthId(clerkUserId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const profile = await findProfileByAuthId(clerkUserId, user._id);
    if (!profile) {
      throw new AppError("No LeetCode profile connection found", 404);
    }

    if (!profile.isVerified) {
      throw new AppError("Please verify your LeetCode profile before syncing", 400);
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

    const user = await findUserByAuthId(clerkUserId);
    await LeetCodeProfile.deleteMany({
      $or: [
        { supabaseUserId: clerkUserId },
        { clerkUserId },
        ...(user ? [{ userId: user._id }] : []),
      ],
    });

    if (user) {
      user.leetcodeUsername = "";
      await user.save();
    }

    return true;
  }
}

export const leetCodeService = new LeetCodeService();
