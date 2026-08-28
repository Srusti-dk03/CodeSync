import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import LeetCodeProfile from "@/lib/db/models/LeetCodeProfile";
import Verification from "@/lib/db/models/Verification";
import MasterySnapshot from "@/lib/db/models/MasterySnapshot";
import ChallengeParticipant from "@/lib/db/models/ChallengeParticipant";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";

export interface TopicDistributionDto {
  topic: string;
  solvedCount: number;
  avgUnderstandingScore?: number;
  isEvaluated?: boolean; // True if solvedCount >= 3 (meets minimum sample size)
}

export interface DatePointDto {
  date: string;
  count?: number;
  score?: number;
  label?: string;
}

export interface AnalyticsSummaryDto {
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  currentStreak: number;
  codingDays: number;
  leetcodeRanking?: number;
  topTopics: TopicDistributionDto[];
  totalVerifications: number;
  completedChecks: number;
  verifiedSolutions: number;
  needsImprovementCount: number;
  averageUnderstandingScore: number;
  verificationSuccessRate: number;
  challengesJoined: number;
  challengesCompleted: number;
  problemsOverTime: DatePointDto[];
  understandingScoreTrend: DatePointDto[];
  masteryTrend: DatePointDto[];
}

export class AnalyticsService {
  /**
   * Aggregate complete user analytics summary from MongoDB Atlas models.
   */
  public async getUserAnalytics(clerkUserId: string): Promise<AnalyticsSummaryDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    // LeetCode Profile
    const lcProfile = await LeetCodeProfile.findOne({ userId: user._id });

    const totalSolved = lcProfile?.problemsSolved?.total || 0;
    const easySolved = lcProfile?.problemsSolved?.easy || 0;
    const mediumSolved = lcProfile?.problemsSolved?.medium || 0;
    const hardSolved = lcProfile?.problemsSolved?.hard || 0;
    const currentStreak = lcProfile?.streak || 0;
    const leetcodeRanking = lcProfile?.ranking;

    // Calculate unique coding days from recent submissions
    const recentSubs = lcProfile?.recentSubmissions || [];
    const uniqueCodingDates = new Set<string>();
    const dateCountsMap = new Map<string, number>();

    recentSubs.forEach((s) => {
      if (s.timestamp) {
        const dateStr = new Date(s.timestamp * 1000).toISOString().split("T")[0];
        uniqueCodingDates.add(dateStr);
        dateCountsMap.set(dateStr, (dateCountsMap.get(dateStr) || 0) + 1);
      }
    });

    const codingDays = uniqueCodingDates.size;

    // Problems over time trend
    const problemsOverTime: DatePointDto[] = Array.from(dateCountsMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Verification Analytics
    const verifications = await Verification.find({ userId: user._id }).sort({ createdAt: 1 });
    const totalVerifications = verifications.length;

    const completedChecksList = verifications.filter(
      (v) => v.verificationStatus === "COMPLETED" && v.understandingScore !== undefined
    );
    const completedChecks = completedChecksList.length;

    // Success rate: checks scoring >= 70%
    const verifiedSolutions = completedChecksList.filter(
      (v) => (v.understandingScore || 0) >= 70
    ).length;

    const needsImprovementCount = completedChecksList.filter(
      (v) => (v.understandingScore || 0) < 70
    ).length;

    const averageUnderstandingScore =
      completedChecks > 0
        ? Math.round(
            completedChecksList.reduce((acc, v) => acc + (v.understandingScore || 0), 0) /
              completedChecks
          )
        : 0;

    const verificationSuccessRate =
      completedChecks > 0
        ? Math.round((verifiedSolutions / completedChecks) * 100)
        : 0;

    // Understanding Score Trend
    const understandingScoreTrend: DatePointDto[] = completedChecksList.map((v) => ({
      date: new Date(v.createdAt).toISOString().split("T")[0],
      score: v.understandingScore || 0,
      label: v.problemTitle,
    }));

    // Topic Analysis with Topic Understanding averages
    const MINIMUM_TOPIC_SAMPLE_SIZE = 3;
    const topTopics: TopicDistributionDto[] = (lcProfile?.topics || [])
      .map((t) => {
        // Find completed checks matching this topic
        const topicChecks = completedChecksList.filter((v) =>
          v.topics?.some((tp) => tp.toLowerCase() === t.name.toLowerCase())
        );
        const avgUnderstandingScore =
          topicChecks.length > 0
            ? Math.round(
                topicChecks.reduce((acc, v) => acc + (v.understandingScore || 0), 0) /
                  topicChecks.length
              )
            : undefined;

        return {
          topic: t.name,
          solvedCount: t.solvedCount,
          avgUnderstandingScore,
          isEvaluated: t.solvedCount >= MINIMUM_TOPIC_SAMPLE_SIZE,
        };
      })
      .sort((a, b) => b.solvedCount - a.solvedCount)
      .slice(0, 10);

    // Mastery Trend
    const snapshots = await MasterySnapshot.find({ userId: user._id }).sort({ createdAt: 1 });
    const masteryTrend: DatePointDto[] = snapshots.map((s) => ({
      date: new Date(s.createdAt).toISOString().split("T")[0],
      score: s.score,
    }));

    // Challenge Analytics
    const challengesJoined = await ChallengeParticipant.countDocuments({ userId: user._id });
    const challengesCompleted = await ChallengeParticipant.countDocuments({
      userId: user._id,
      completed: true,
    });

    return {
      totalSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      currentStreak,
      codingDays,
      leetcodeRanking,
      topTopics,
      totalVerifications,
      completedChecks,
      verifiedSolutions,
      needsImprovementCount,
      averageUnderstandingScore,
      verificationSuccessRate,
      challengesJoined,
      challengesCompleted,
      problemsOverTime,
      understandingScoreTrend,
      masteryTrend,
    };
  }
}

export const analyticsService = new AnalyticsService();
