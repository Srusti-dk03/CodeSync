import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import AIInsight from "@/lib/db/models/AIInsight";
import { analyticsService, AnalyticsSummaryDto } from "./analytics.service";
import { geminiAdapter } from "../adapters/gemini.adapter";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";

export interface AIInsightDto {
  hasEnoughData: boolean;
  summary: string;
  strengths: string[];
  weakAreas: string[];
  recommendations: string[];
  difficultyRecommendation: string;
  updatedAt: Date | string;
}

export class AIInsightsService {
  /**
   * Get cached AI insights or generate if empty/stale (> 24 hours).
   */
  public async getUserInsights(clerkUserId: string): Promise<AIInsightDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const cached = await AIInsight.findOne({ userId: user._id });

    // Check if cache exists and is fresh (< 24 hours old)
    if (cached) {
      const ageHours = (Date.now() - new Date(cached.updatedAt).getTime()) / (1000 * 60 * 60);
      if (ageHours < 24) {
        const hasEnoughData = cached.summary !== "Keep solving and completing Understanding Checks to unlock personalized insights.";
        return {
          hasEnoughData,
          summary: cached.summary,
          strengths: cached.strengths || [],
          weakAreas: cached.weakAreas || [],
          recommendations: cached.recommendations || [],
          difficultyRecommendation: cached.difficultyRecommendation || "",
          updatedAt: cached.updatedAt,
        };
      }
    }

    // Refresh if cache empty or stale
    return this.refreshInsights(clerkUserId);
  }

  /**
   * Force refresh AI insights by sending backend pre-aggregated metrics to Gemini.
   */
  public async refreshInsights(clerkUserId: string): Promise<AIInsightDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const analytics = await analyticsService.getUserAnalytics(clerkUserId);

    // COLD START / INSUFFICIENT DATA CHECK
    if (analytics.totalSolved < 3 || analytics.completedChecks < 1) {
      const defaultMessage = "Keep solving and completing Understanding Checks to unlock personalized insights.";
      const updated = await AIInsight.findOneAndUpdate(
        { userId: user._id },
        {
          summary: defaultMessage,
          strengths: [],
          weakAreas: [],
          recommendations: [],
          difficultyRecommendation: "Start by solving Easy problems on LeetCode and completing Understanding Checks.",
        },
        { upsert: true, new: true }
      );

      return {
        hasEnoughData: false,
        summary: updated!.summary,
        strengths: [],
        weakAreas: [],
        recommendations: [],
        difficultyRecommendation: updated!.difficultyRecommendation,
        updatedAt: updated!.updatedAt,
      };
    }

    // Filter topics that meet minimum sample size threshold (>= 3 problems solved)
    const evaluatedTopics = analytics.topTopics.filter((t) => t.isEvaluated);
    const evaluatedTopicSummary = evaluatedTopics.map(
      (t) =>
        `${t.topic}: ${t.solvedCount} solved${
          t.avgUnderstandingScore !== undefined ? `, Avg Understanding: ${t.avgUnderstandingScore}%` : ""
        }`
    );

    const metricsSummary = {
      problemsSolved: {
        total: analytics.totalSolved,
        easy: analytics.easySolved,
        medium: analytics.mediumSolved,
        hard: analytics.hardSolved,
        currentStreak: analytics.currentStreak,
        codingDays: analytics.codingDays,
      },
      evaluatedTopics: evaluatedTopicSummary.length ? evaluatedTopicSummary : ["General Practice"],
      understandingChecks: {
        completed: analytics.completedChecks,
        averageUnderstandingScore: `${analytics.averageUnderstandingScore}%`,
        successRate: `${analytics.verificationSuccessRate}%`,
      },
    };

    const prompt = `You are an expert technical interviewer reviewing a developer's practice metrics.
CRITICAL INSTRUCTION: Base your analysis STRICTLY on the supplied pre-aggregated backend metrics below. Do NOT invent statistics, solve counts, streaks, or scores.

Developer Analytics Metrics:
${JSON.stringify(metricsSummary, null, 2)}

Provide concise qualitative feedback:
- summary: 1-2 sentence overall analytical summary of their practice.
- strengths: Array of 1-3 bullet points identifying real strengths (e.g. "Strong understanding in arrays and hash tables").
- weakAreas: Array of 1-3 bullet points identifying gaps or low practice areas (e.g. "Limited practice in graph topics").
- recommendations: Array of 1-3 actionable recommendations (e.g. "Solve 3 Medium graph problems next").
- difficultyRecommendation: 1 sentence recommendation on difficulty focus.

Return ONLY valid JSON matching this schema:
{
  "summary": "Solid practice volume with strong understanding scores across hash maps.",
  "strengths": ["Consistent practice streak", "High average understanding score in linear data structures"],
  "weakAreas": ["Limited recent practice in graph algorithms"],
  "recommendations": ["Solve 3 Medium graph problems next", "Complete an Understanding Check for tree problems"],
  "difficultyRecommendation": "Transition from Easy to Medium problems."
}`;

    try {
      const rawOutput = await (geminiAdapter as any).callGemini(prompt);
      const parsed = (geminiAdapter as any).extractJson(rawOutput);

      const updated = await AIInsight.findOneAndUpdate(
        { userId: user._id },
        {
          summary: parsed.summary || "Analytics evaluation complete.",
          strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
          weakAreas: Array.isArray(parsed.weakAreas) ? parsed.weakAreas : [],
          recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
          difficultyRecommendation:
            parsed.difficultyRecommendation || "Continue practicing Medium problems.",
        },
        { upsert: true, new: true }
      );

      return {
        hasEnoughData: true,
        summary: updated!.summary,
        strengths: updated!.strengths || [],
        weakAreas: updated!.weakAreas || [],
        recommendations: updated!.recommendations || [],
        difficultyRecommendation: updated!.difficultyRecommendation,
        updatedAt: updated!.updatedAt,
      };
    } catch (err) {
      // Fallback on Gemini API error without breaking analytics
      const updated = await AIInsight.findOneAndUpdate(
        { userId: user._id },
        {
          summary: "Practice metrics evaluated successfully from backend data.",
          strengths: [`Solved ${analytics.totalSolved} total problems`, `Maintained ${analytics.currentStreak}-day practice streak`],
          weakAreas: ["Complete more Understanding Checks for deep topic evaluation"],
          recommendations: ["Continue solving LeetCode problems and verifying understanding"],
          difficultyRecommendation: "Focus on Medium difficulty problems.",
        },
        { upsert: true, new: true }
      );

      return {
        hasEnoughData: true,
        summary: updated!.summary,
        strengths: updated!.strengths || [],
        weakAreas: updated!.weakAreas || [],
        recommendations: updated!.recommendations || [],
        difficultyRecommendation: updated!.difficultyRecommendation,
        updatedAt: updated!.updatedAt,
      };
    }
  }
}

export const aiInsightsService = new AIInsightsService();
