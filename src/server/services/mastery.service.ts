import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import Verification from "@/lib/db/models/Verification";
import LeetCodeProfile from "@/lib/db/models/LeetCodeProfile";
import MasterySnapshot from "@/lib/db/models/MasterySnapshot";
import { analyticsService } from "./analytics.service";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";

export interface MasteryScoreDto {
  hasEnoughData: boolean;
  score: number;
  understandingScore: number;
  verificationScore: number;
  difficultyScore: number;
  consistencyScore: number;
  challengeScore: number;
  interpretation: "Strong" | "Developing" | "Early" | "Insufficient Data";
  interpretationText: string;
}

export interface MasterySnapshotDto {
  id: string;
  score: number;
  understandingScore: number;
  verificationScore: number;
  createdAt: Date | string;
}

export class MasteryService {
  /**
   * Minimum completed verifications required for Mastery Score calculation.
   */
  private readonly COLD_START_THRESHOLD = 2;

  /**
   * Calculate deterministic Mastery Score from stored backend user data.
   */
  public async getMasteryScore(clerkUserId: string): Promise<MasteryScoreDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const analytics = await analyticsService.getUserAnalytics(clerkUserId);
    const verifications = await Verification.find({
      userId: user._id,
      verificationStatus: "COMPLETED",
    });

    const lcProfile = await LeetCodeProfile.findOne({ userId: user._id });
    const streak = lcProfile?.streak || 0;

    // Cold-start threshold check
    if (verifications.length < this.COLD_START_THRESHOLD) {
      return {
        hasEnoughData: false,
        score: 0,
        understandingScore: 0,
        verificationScore: 0,
        difficultyScore: 0,
        consistencyScore: 0,
        challengeScore: 0,
        interpretation: "Insufficient Data",
        interpretationText: `Not enough data yet. Complete at least ${this.COLD_START_THRESHOLD} Understanding Checks to unlock your Mastery Profile.`,
      };
    }

    // 1. Understanding Score (40%)
    const understandingScore = analytics.averageUnderstandingScore;

    // 2. Difficulty Score (25%)
    // Easy = 40, Medium = 70, Hard = 100
    const totalSolved = Math.max(1, analytics.totalSolved);
    const difficultyWeighted =
      (analytics.easySolved * 40 +
        analytics.mediumSolved * 70 +
        analytics.hardSolved * 100) /
      totalSolved;
    const difficultyScore = Math.min(100, Math.round(difficultyWeighted));

    // 3. Consistency & Real Practice Streak (20%)
    const streakBonus = Math.min(50, streak * 10);
    const volumeBonus = Math.min(50, Math.round((analytics.totalSolved / 50) * 50));
    const consistencyScore = Math.min(100, Math.round(streakBonus + volumeBonus));

    // 4. Challenge Performance Score (15%)
    const challengeScore =
      analytics.challengesJoined > 0
        ? Math.min(
            100,
            Math.round(
              (analytics.challengesCompleted / Math.max(1, analytics.challengesJoined)) * 100
            )
          )
        : 50;

    // Weighted Overall Score (40% + 25% + 20% + 15%)
    const rawMastery =
      understandingScore * 0.40 +
      difficultyScore * 0.25 +
      consistencyScore * 0.20 +
      challengeScore * 0.15;

    const finalMastery = Math.min(100, Math.max(0, Math.round(rawMastery)));

    let interpretation: "Strong" | "Developing" | "Early" = "Developing";
    let interpretationText =
      "You're building strong understanding, but some areas still need work.";

    if (finalMastery >= 80) {
      interpretation = "Strong";
      interpretationText = "Strong overall understanding across your verified solutions.";
    } else if (finalMastery < 60) {
      interpretation = "Early";
      interpretationText =
        "Your mastery profile is still developing. Focus on understanding and verifying more solutions.";
    }

    // Save snapshot idempotently if score changed or no recent snapshot
    const latestSnapshot = await MasterySnapshot.findOne({ userId: user._id }).sort({
      createdAt: -1,
    });
    if (!latestSnapshot || latestSnapshot.score !== finalMastery) {
      await MasterySnapshot.create({
        userId: user._id,
        score: finalMastery,
        understandingScore,
        verificationScore: understandingScore,
        difficultyScore,
        consistencyScore,
        challengeScore,
      });
    }

    return {
      hasEnoughData: true,
      score: finalMastery,
      understandingScore,
      verificationScore: understandingScore,
      difficultyScore,
      consistencyScore,
      challengeScore,
      interpretation,
      interpretationText,
    };
  }

  /**
   * Get historical mastery snapshots for trend line chart.
   */
  public async getMasteryHistory(clerkUserId: string): Promise<MasterySnapshotDto[]> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) return [];

    const snapshots = await MasterySnapshot.find({ userId: user._id })
      .sort({ createdAt: 1 })
      .limit(30);

    return snapshots.map((s) => ({
      id: s._id.toString(),
      score: s.score,
      understandingScore: s.understandingScore,
      verificationScore: s.verificationScore,
      createdAt: s.createdAt,
    }));
  }
}

export const masteryService = new MasteryService();
