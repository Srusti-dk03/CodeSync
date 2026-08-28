import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import Verification, { IVerificationDocument } from "@/lib/db/models/Verification";
import LeetCodeProfile from "@/lib/db/models/LeetCodeProfile";
import { geminiAdapter, GeneratedQuestion, EvaluationResult } from "../adapters/gemini.adapter";
import { leetCodeAdapter } from "../adapters/leetcode.adapter";
import { activityService } from "./activity.service";
import { notificationService } from "./notification.service";
import { badgeService } from "./badge.service";
import { masteryService } from "./mastery.service";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";

export interface VerificationDto {
  id: string;
  userId: string;
  problemTitle: string;
  problemSlug: string;
  difficulty?: string;
  topics?: string[];
  aiDisclosure?: string;
  questions?: Array<{ id: string; text: string; category: string }>;
  answers?: Array<{ questionId: string; answer: string }>;
  evaluation?: {
    overallScore: number;
    concept: number;
    approach: number;
    complexity: number;
    edgeCases: number;
    feedback: string;
    strengths: string[];
    areasToImprove: string[];
  };
  understandingScore?: number;
  verificationStatus: string;
  createdAt: Date | string;
}

export interface AnswerSubmissionResultDto {
  isCompleted: boolean;
  currentStep?: number;
  totalQuestions?: number;
  nextQuestion?: GeneratedQuestion;
  evaluation?: VerificationDto["evaluation"];
  overallScore?: number;
  verification: VerificationDto;
}

export class VerificationService {
  /**
   * Helper to format Verification document into Dto.
   */
  public formatVerification(doc: IVerificationDocument): VerificationDto {
    return {
      id: doc._id.toString(),
      userId: doc.userId.toString(),
      problemTitle: doc.problemTitle,
      problemSlug: doc.problemSlug,
      difficulty: doc.difficulty || "Medium",
      topics: doc.topics || [],
      aiDisclosure: doc.aiDisclosure || "NO_AI",
      questions: doc.questions?.map((q) => ({
        id: q.id,
        text: q.text,
        category: q.category,
      })),
      answers: doc.answers?.map((a) => ({
        questionId: a.questionId,
        answer: a.answer,
      })),
      evaluation: doc.evaluation
        ? {
            overallScore: doc.evaluation.overallScore,
            concept: doc.evaluation.concept,
            approach: doc.evaluation.approach,
            complexity: doc.evaluation.complexity,
            edgeCases: doc.evaluation.edgeCases,
            feedback: doc.evaluation.feedback,
            strengths: doc.evaluation.strengths || [],
            areasToImprove: doc.evaluation.areasToImprove || [],
          }
        : undefined,
      understandingScore: doc.understandingScore,
      verificationStatus: doc.verificationStatus,
      createdAt: doc.createdAt,
    };
  }

  /**
   * Start a new Understanding Check session & generate initial Question 1.
   */
  public async createVerification(
    clerkUserId: string,
    data: {
      problemTitle: string;
      problemSlug?: string;
      difficulty?: string;
      topics?: string[];
      aiDisclosure?: string;
    }
  ): Promise<VerificationDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    if (!data.problemTitle || !data.problemTitle.trim()) {
      throw new AppError("Problem title is required", 400);
    }

    const slug =
      data.problemSlug ||
      data.problemTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    let problemTitle = data.problemTitle.trim();
    let difficulty = data.difficulty || "Medium";
    let topics = data.topics || [];

    // Attempt to resolve canonical problem details from LeetCode GraphQL
    try {
      const details = await leetCodeAdapter.fetchQuestionDetails(slug);
      if (details) {
        problemTitle = details.title;
        difficulty = details.difficulty;
        if (details.topics && details.topics.length > 0) {
          topics = details.topics;
        }
      }
    } catch (e) {
      // Fallback: check profile submissions if GraphQL detail fetch is restricted
      const lcProfile = await LeetCodeProfile.findOne({ userId: user._id });
      if (lcProfile) {
        const match = lcProfile.recentSubmissions.find(
          (s) => s.titleSlug === slug || s.title.toLowerCase() === problemTitle.toLowerCase()
        );
        if (match) {
          problemTitle = match.title;
        }
      }
    }

    // Reuse existing DRAFT or IN_PROGRESS session if created recently (< 10 minutes) for same problem
    const recentDraft = await Verification.findOne({
      userId: user._id,
      problemSlug: slug,
      verificationStatus: { $in: ["DRAFT", "IN_PROGRESS"] },
      createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
    }).sort({ createdAt: -1 });

    if (recentDraft && recentDraft.questions && recentDraft.questions.length > 0) {
      return this.formatVerification(recentDraft);
    }

    // Generate initial question from Gemini for the actual selected problem
    const initialQuestion = await geminiAdapter.generateInitialQuestion(
      problemTitle,
      difficulty,
      topics
    );

    const verification = await Verification.create({
      userId: user._id,
      problemTitle,
      problemSlug: slug,
      difficulty,
      topics,
      aiDisclosure: data.aiDisclosure || "NO_AI",
      questions: [initialQuestion],
      answers: [],
      verificationStatus: "IN_PROGRESS",
    });

    return this.formatVerification(verification);
  }

  /**
   * Submit an answer to a question and get the next adaptive question or complete evaluation.
   */
  public async submitAnswer(
    clerkUserId: string,
    verificationId: string,
    questionId: string,
    answerText: string
  ): Promise<AnswerSubmissionResultDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const verification = await Verification.findOne({
      _id: verificationId,
      userId: user._id,
    });
    if (!verification) {
      throw new AppError("Understanding Check session not found", 404);
    }

    if (verification.verificationStatus === "COMPLETED") {
      return {
        isCompleted: true,
        evaluation: verification.evaluation,
        overallScore: verification.understandingScore,
        verification: this.formatVerification(verification),
      };
    }

    if (!answerText || !answerText.trim()) {
      throw new AppError("Please provide an answer before continuing.", 400);
    }

    // Upsert or record answer for questionId
    const existingAnswers = verification.answers || [];
    const existingIndex = existingAnswers.findIndex((a) => a.questionId === questionId);

    if (existingIndex >= 0) {
      existingAnswers[existingIndex].answer = answerText.trim();
    } else {
      existingAnswers.push({ questionId, answer: answerText.trim() });
    }

    verification.answers = existingAnswers;
    const answeredCount = verification.answers.length;
    const TOTAL_QUESTIONS_TARGET = 4;

    // Check if we need more adaptive questions
    if (answeredCount < TOTAL_QUESTIONS_TARGET) {
      const nextIndex = answeredCount + 1;

      // Prepare previous Q&A transcript for adaptive generator
      const previousQA = (verification.questions || []).map((q) => {
        const ans = verification.answers?.find((a) => a.questionId === q.id)?.answer || "";
        return {
          questionText: q.text,
          answerText: ans,
          category: q.category,
        };
      });

      // Generate next adaptive question using Gemini
      const nextQuestion = await geminiAdapter.generateAdaptiveFollowUp(
        verification.problemTitle,
        verification.difficulty || "Medium",
        verification.topics || [],
        previousQA,
        nextIndex,
        TOTAL_QUESTIONS_TARGET
      );

      // Append to questions list
      if (!verification.questions) verification.questions = [];
      verification.questions.push(nextQuestion);
      await verification.save();

      return {
        isCompleted: false,
        currentStep: nextIndex,
        totalQuestions: TOTAL_QUESTIONS_TARGET,
        nextQuestion,
        verification: this.formatVerification(verification),
      };
    }

    // All questions answered! Perform complete evaluation with Gemini
    const questions = verification.questions || [];
    const evalResult = await geminiAdapter.evaluateSession(
      verification.problemTitle,
      verification.difficulty || "Medium",
      questions,
      verification.answers
    );

    // Calculate server-side weighted score (30% Concept + 30% Approach + 20% Complexity + 20% Edge Cases)
    const weightedScore = Math.round(
      evalResult.concept * 0.30 +
        evalResult.approach * 0.30 +
        evalResult.complexity * 0.20 +
        evalResult.edgeCases * 0.20
    );

    verification.evaluation = {
      overallScore: weightedScore,
      concept: evalResult.concept,
      approach: evalResult.approach,
      complexity: evalResult.complexity,
      edgeCases: evalResult.edgeCases,
      feedback: evalResult.feedback,
      strengths: evalResult.strengths,
      areasToImprove: evalResult.areasToImprove,
    };
    verification.understandingScore = weightedScore;
    verification.verificationStatus = "COMPLETED";
    await verification.save();

    // Log Activity & Notification
    await activityService.createActivity(user._id, "PROBLEM_SOLVED", {
      problemTitle: verification.problemTitle,
      understandingScore: weightedScore,
    });

    await notificationService.createNotification(
      user._id,
      "CHALLENGE_COMPLETED",
      `🧠 Completed Understanding Check for "${verification.problemTitle}" — ${weightedScore}%.`,
      { verificationId: verification._id.toString() }
    );

    // Update Mastery score & badges
    await masteryService.getMasteryScore(clerkUserId).catch(() => null);
    await badgeService.evaluateUserBadges(user._id).catch(() => null);

    return {
      isCompleted: true,
      evaluation: verification.evaluation,
      overallScore: weightedScore,
      verification: this.formatVerification(verification),
    };
  }

  /**
   * Fetch verification history for current user.
   */
  public async getUserVerifications(clerkUserId: string): Promise<VerificationDto[]> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) return [];

    const verifications = await Verification.find({ userId: user._id }).sort({ createdAt: -1 });
    return verifications.map((v) => this.formatVerification(v));
  }

  /**
   * Get single verification session by ID with user ownership check.
   */
  public async getVerificationById(
    clerkUserId: string,
    verificationId: string
  ): Promise<VerificationDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const verification = await Verification.findOne({
      _id: verificationId,
      userId: user._id,
    });
    if (!verification) {
      throw new AppError("Access denied or session record not found", 404);
    }

    return this.formatVerification(verification);
  }
}

export const verificationService = new VerificationService();
