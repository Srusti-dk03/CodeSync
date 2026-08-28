import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import Badge, { IBadgeDocument } from "@/lib/db/models/Badge";
import UserBadge, { IUserBadgeDocument } from "@/lib/db/models/UserBadge";
import LeetCodeProfile from "@/lib/db/models/LeetCodeProfile";
import ChallengeParticipant from "@/lib/db/models/ChallengeParticipant";
import Verification from "@/lib/db/models/Verification";
import { activityService } from "./activity.service";
import { notificationService } from "./notification.service";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";

export interface BadgeDto {
  id: string;
  name: string;
  description: string;
  category: string;
  requirementType: string;
  requirementKey?: string;
  requirementValue: number;
  secondaryValue?: number;
  icon: string;
  earned: boolean;
  earnedAt?: Date | string;
  progress?: {
    current: number;
    target: number;
    unit?: string;
  };
}

export interface UserMetrics {
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  streak: number;
  challengesJoined: number;
  challengesCompleted: number;
  perfectRuns: number;
  understandingCount: number;
  understandingAverage: number;
  topics: Map<string, number>;
}

const DEFAULT_BADGES: Array<{
  name: string;
  description: string;
  category:
    | "PROBLEMS"
    | "DIFFICULTY"
    | "STREAK"
    | "UNDERSTANDING"
    | "CHALLENGES"
    | "TOPICS"
    | "CONSISTENCY";
  requirementType:
    | "PROBLEMS_SOLVED"
    | "EASY_SOLVED"
    | "MEDIUM_SOLVED"
    | "HARD_SOLVED"
    | "DIFFICULTY_MIX"
    | "STREAK_DAYS"
    | "UNDERSTANDING_CHECKS"
    | "UNDERSTANDING_AVERAGE"
    | "CHALLENGES_JOINED"
    | "CHALLENGES_COMPLETED"
    | "PERFECT_RUN"
    | "TOPIC_PROBLEMS";
  requirementKey?: string;
  requirementValue: number;
  secondaryValue?: number;
  icon: string;
}> = [
  // 1. PROBLEMS
  {
    name: "First Blood",
    description: "Solve 1 LeetCode problem",
    category: "PROBLEMS",
    requirementType: "PROBLEMS_SOLVED",
    requirementValue: 1,
    icon: "CheckCircle2",
  },
  {
    name: "Double Digits",
    description: "Solve 10 LeetCode problems",
    category: "PROBLEMS",
    requirementType: "PROBLEMS_SOLVED",
    requirementValue: 10,
    icon: "Target",
  },
  {
    name: "Quarter Century",
    description: "Solve 25 LeetCode problems",
    category: "PROBLEMS",
    requirementType: "PROBLEMS_SOLVED",
    requirementValue: 25,
    icon: "Award",
  },
  {
    name: "Half Century",
    description: "Solve 50 LeetCode problems",
    category: "PROBLEMS",
    requirementType: "PROBLEMS_SOLVED",
    requirementValue: 50,
    icon: "Award",
  },
  {
    name: "Century Club",
    description: "Solve 100 LeetCode problems",
    category: "PROBLEMS",
    requirementType: "PROBLEMS_SOLVED",
    requirementValue: 100,
    icon: "Trophy",
  },
  {
    name: "250 Club",
    description: "Solve 250 LeetCode problems",
    category: "PROBLEMS",
    requirementType: "PROBLEMS_SOLVED",
    requirementValue: 250,
    icon: "Crown",
  },
  {
    name: "500 Club",
    description: "Solve 500 LeetCode problems",
    category: "PROBLEMS",
    requirementType: "PROBLEMS_SOLVED",
    requirementValue: 500,
    icon: "Sparkles",
  },

  // 2. DIFFICULTY
  {
    name: "Easy Rider",
    description: "Solve 25 Easy problems",
    category: "DIFFICULTY",
    requirementType: "EASY_SOLVED",
    requirementValue: 25,
    icon: "CheckCircle2",
  },
  {
    name: "Medium Grind",
    description: "Solve 25 Medium problems",
    category: "DIFFICULTY",
    requirementType: "MEDIUM_SOLVED",
    requirementValue: 25,
    icon: "Flame",
  },
  {
    name: "Hard Mode",
    description: "Solve 10 Hard problems",
    category: "DIFFICULTY",
    requirementType: "HARD_SOLVED",
    requirementValue: 10,
    icon: "Zap",
  },
  {
    name: "Balanced Coder",
    description: "Solve at least 1 Easy, 1 Medium, and 1 Hard problem",
    category: "DIFFICULTY",
    requirementType: "DIFFICULTY_MIX",
    requirementValue: 1,
    icon: "Layers",
  },

  // 3. STREAK
  {
    name: "3-Day Starter",
    description: "Maintain a 3-day practice streak",
    category: "STREAK",
    requirementType: "STREAK_DAYS",
    requirementValue: 3,
    icon: "Flame",
  },
  {
    name: "7-Day Warrior",
    description: "Maintain a 7-day practice streak",
    category: "STREAK",
    requirementType: "STREAK_DAYS",
    requirementValue: 7,
    icon: "Flame",
  },
  {
    name: "14-Day Grinder",
    description: "Maintain a 14-day practice streak",
    category: "STREAK",
    requirementType: "STREAK_DAYS",
    requirementValue: 14,
    icon: "Flame",
  },
  {
    name: "30-Day Machine",
    description: "Maintain a 30-day practice streak",
    category: "STREAK",
    requirementType: "STREAK_DAYS",
    requirementValue: 30,
    icon: "Zap",
  },
  {
    name: "60-Day Consistency",
    description: "Maintain a 60-day practice streak",
    category: "STREAK",
    requirementType: "STREAK_DAYS",
    requirementValue: 60,
    icon: "Crown",
  },

  // 4. UNDERSTANDING
  {
    name: "First Explanation",
    description: "Complete 1 Understanding Check",
    category: "UNDERSTANDING",
    requirementType: "UNDERSTANDING_CHECKS",
    requirementValue: 1,
    icon: "Brain",
  },
  {
    name: "Clear Thinker",
    description: "Complete 5 Understanding Checks",
    category: "UNDERSTANDING",
    requirementType: "UNDERSTANDING_CHECKS",
    requirementValue: 5,
    icon: "BrainCircuit",
  },
  {
    name: "Strong Fundamentals",
    description: "Achieve an average Understanding Score of 80% or higher",
    category: "UNDERSTANDING",
    requirementType: "UNDERSTANDING_AVERAGE",
    requirementValue: 80,
    secondaryValue: 1,
    icon: "GraduationCap",
  },
  {
    name: "Interview Ready",
    description: "Complete 10 Understanding Checks with an average score of 85% or higher",
    category: "UNDERSTANDING",
    requirementType: "UNDERSTANDING_AVERAGE",
    requirementValue: 85,
    secondaryValue: 10,
    icon: "ShieldCheck",
  },

  // 5. CHALLENGES
  {
    name: "Challenge Accepted",
    description: "Join 1 CodeSync challenge",
    category: "CHALLENGES",
    requirementType: "CHALLENGES_JOINED",
    requirementValue: 1,
    icon: "Target",
  },
  {
    name: "Challenge Champion",
    description: "Complete 1 CodeSync challenge",
    category: "CHALLENGES",
    requirementType: "CHALLENGES_COMPLETED",
    requirementValue: 1,
    icon: "Award",
  },
  {
    name: "Challenge Crusher",
    description: "Complete 5 CodeSync challenges",
    category: "CHALLENGES",
    requirementType: "CHALLENGES_COMPLETED",
    requirementValue: 5,
    icon: "Trophy",
  },
  {
    name: "Perfect Run",
    description: "Complete a challenge with 100% progress",
    category: "CHALLENGES",
    requirementType: "PERFECT_RUN",
    requirementValue: 1,
    icon: "Star",
  },

  // 6. TOPICS
  {
    name: "Array Apprentice",
    description: "Solve 10 Array problems",
    category: "TOPICS",
    requirementType: "TOPIC_PROBLEMS",
    requirementKey: "Array",
    requirementValue: 10,
    icon: "Code2",
  },
  {
    name: "Graph Explorer",
    description: "Solve 10 Graph problems",
    category: "TOPICS",
    requirementType: "TOPIC_PROBLEMS",
    requirementKey: "Graph",
    requirementValue: 10,
    icon: "Network",
  },
  {
    name: "DP Initiate",
    description: "Solve 10 Dynamic Programming problems",
    category: "TOPICS",
    requirementType: "TOPIC_PROBLEMS",
    requirementKey: "Dynamic Programming",
    requirementValue: 10,
    icon: "Cpu",
  },
  {
    name: "Tree Tactician",
    description: "Solve 10 Tree problems",
    category: "TOPICS",
    requirementType: "TOPIC_PROBLEMS",
    requirementKey: "Tree",
    requirementValue: 10,
    icon: "GitBranch",
  },
  {
    name: "String Specialist",
    description: "Solve 10 String problems",
    category: "TOPICS",
    requirementType: "TOPIC_PROBLEMS",
    requirementKey: "String",
    requirementValue: 10,
    icon: "FileText",
  },
];

export class BadgeService {
  /**
   * Seed default badges if not present (idempotent upsert by name).
   */
  public async ensureSeedBadges(): Promise<void> {
    await connectToDatabase();

    for (const b of DEFAULT_BADGES) {
      await Badge.updateOne(
        { name: b.name },
        { $setOnInsert: b },
        { upsert: true }
      );
    }
  }

  /**
   * Fetch current authoritative user metrics for badge evaluation.
   */
  private async getUserMetrics(userId: mongoose.Types.ObjectId | string): Promise<UserMetrics> {
    const lcProfile = await LeetCodeProfile.findOne({ userId });
    const totalSolved = lcProfile?.problemsSolved?.total || 0;
    const easySolved = lcProfile?.problemsSolved?.easy || 0;
    const mediumSolved = lcProfile?.problemsSolved?.medium || 0;
    const hardSolved = lcProfile?.problemsSolved?.hard || 0;
    const streak = lcProfile?.streak || 0;

    const challengesJoined = await ChallengeParticipant.countDocuments({ userId });
    const challengesCompleted = await ChallengeParticipant.countDocuments({ userId, completed: true });
    const perfectRuns = await ChallengeParticipant.countDocuments({
      userId,
      completed: true,
      progress: { $gte: 100 },
    });

    const verifications = await Verification.find({
      userId,
      verificationStatus: "COMPLETED",
    });

    const understandingCount = verifications.length;
    let scoreSum = 0;
    let scoredCount = 0;
    for (const v of verifications) {
      const s = v.understandingScore ?? v.evaluation?.overallScore;
      if (typeof s === "number" && !isNaN(s)) {
        scoreSum += s;
        scoredCount++;
      }
    }
    const understandingAverage = scoredCount > 0 ? scoreSum / scoredCount : 0;

    const topicsMap = new Map<string, number>();
    if (lcProfile?.topics && Array.isArray(lcProfile.topics)) {
      for (const t of lcProfile.topics) {
        if (t.name) {
          topicsMap.set(t.name.trim(), t.solvedCount || 0);
        }
      }
    }

    return {
      totalSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      streak,
      challengesJoined,
      challengesCompleted,
      perfectRuns,
      understandingCount,
      understandingAverage,
      topics: topicsMap,
    };
  }

  /**
   * Generic Data-Driven Badge Evaluator.
   * Evaluates eligibility and progress based solely on generic badge requirement fields.
   */
  private evaluateBadgeEligibility(
    badge: IBadgeDocument,
    m: UserMetrics
  ): { qualified: boolean; progress?: { current: number; target: number; unit?: string } } {
    const reqVal = badge.requirementValue;
    const secVal = badge.secondaryValue || 0;

    switch (badge.requirementType) {
      case "PROBLEMS_SOLVED": {
        const current = m.totalSolved;
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "problems" },
        };
      }
      case "EASY_SOLVED": {
        const current = m.easySolved;
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "Easy" },
        };
      }
      case "MEDIUM_SOLVED": {
        const current = m.mediumSolved;
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "Medium" },
        };
      }
      case "HARD_SOLVED": {
        const current = m.hardSolved;
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "Hard" },
        };
      }
      case "DIFFICULTY_MIX": {
        const easyOk = m.easySolved >= reqVal ? 1 : 0;
        const mediumOk = m.mediumSolved >= reqVal ? 1 : 0;
        const hardOk = m.hardSolved >= reqVal ? 1 : 0;
        const current = easyOk + mediumOk + hardOk;
        return {
          qualified: current >= 3,
          progress: { current, target: 3, unit: "difficulties" },
        };
      }
      case "STREAK_DAYS": {
        const current = m.streak;
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "days" },
        };
      }
      case "UNDERSTANDING_CHECKS": {
        const current = m.understandingCount;
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "checks" },
        };
      }
      case "UNDERSTANDING_AVERAGE": {
        const minChecks = secVal || 1;
        const countOk = m.understandingCount >= minChecks;
        const current = m.understandingAverage;
        return {
          qualified: countOk && current >= reqVal,
          progress: { current: Math.round(current), target: reqVal, unit: "%" },
        };
      }
      case "CHALLENGES_JOINED": {
        const current = m.challengesJoined;
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "joined" },
        };
      }
      case "CHALLENGES_COMPLETED": {
        const current = m.challengesCompleted;
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "completed" },
        };
      }
      case "PERFECT_RUN": {
        const current = m.perfectRuns;
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "perfect runs" },
        };
      }
      case "TOPIC_PROBLEMS": {
        const targetTopic = (badge.requirementKey || "").toLowerCase();
        let current = 0;
        for (const [topName, count] of m.topics.entries()) {
          if (
            topName.toLowerCase().includes(targetTopic) ||
            targetTopic.includes(topName.toLowerCase())
          ) {
            current = Math.max(current, count);
          }
        }
        return {
          qualified: current >= reqVal,
          progress: { current: Math.min(current, reqVal), target: reqVal, unit: "problems" },
        };
      }
      default:
        return { qualified: false };
    }
  }

  /**
   * Idempotently evaluate and award qualifying badges for user.
   */
  public async evaluateUserBadges(userId: mongoose.Types.ObjectId | string): Promise<void> {
    await connectToDatabase();

    const metrics = await this.getUserMetrics(userId);
    const allBadges = await Badge.find();
    const existingUserBadges = await UserBadge.find({ userId });
    const earnedBadgeIds = new Set(existingUserBadges.map((ub) => ub.badgeId.toString()));

    for (const badge of allBadges) {
      if (earnedBadgeIds.has(badge._id.toString())) continue;

      const { qualified } = this.evaluateBadgeEligibility(badge, metrics);

      if (qualified) {
        try {
          await UserBadge.create({
            userId,
            badgeId: badge._id,
            earnedAt: new Date(),
          });

          await activityService.createActivity(userId, "BADGE_EARNED", {
            badgeName: badge.name,
            badgeDescription: badge.description,
          });

          await notificationService.createNotification(
            userId,
            "BADGE_EARNED",
            `🏅 Congratulations! You earned the "${badge.name}" badge.`,
            { badgeName: badge.name }
          );
        } catch (err) {
          // Ignore duplicate insert errors safely
        }
      }
    }
  }

  /**
   * Get all badges for user (earned and locked) with progress calculation.
   */
  public async getUserBadges(clerkUserId: string): Promise<BadgeDto[]> {
    await connectToDatabase();
    await this.ensureSeedBadges();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) return [];

    // Trigger evaluation on view
    await this.evaluateUserBadges(user._id);

    const metrics = await this.getUserMetrics(user._id);
    const allBadges = await Badge.find().sort({ category: 1, requirementValue: 1 });
    const userBadges = await UserBadge.find({ userId: user._id });

    const userBadgeMap = new Map<string, Date>(
      userBadges.map((ub) => [ub.badgeId.toString(), ub.earnedAt])
    );

    return allBadges.map((b) => {
      const earnedAt = userBadgeMap.get(b._id.toString());
      const evaluation = this.evaluateBadgeEligibility(b, metrics);

      return {
        id: b._id.toString(),
        name: b.name,
        description: b.description,
        category: b.category,
        requirementType: b.requirementType,
        requirementKey: b.requirementKey,
        requirementValue: b.requirementValue,
        secondaryValue: b.secondaryValue,
        icon: b.icon || "Award",
        earned: !!earnedAt,
        earnedAt: earnedAt ? earnedAt : undefined,
        progress: evaluation.progress,
      };
    });
  }
}

export const badgeService = new BadgeService();
