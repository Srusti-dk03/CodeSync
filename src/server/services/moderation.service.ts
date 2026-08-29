import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import Challenge, { IChallengeDocument } from "@/lib/db/models/Challenge";
import ChallengeParticipant from "@/lib/db/models/ChallengeParticipant";
import ChallengeReport, {
  IChallengeReportDocument,
  ChallengeReportReason,
  ChallengeReportStatus,
  ChallengeReportAction,
} from "@/lib/db/models/ChallengeReport";
import { notificationService } from "./notification.service";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";
import { isUserAdminByEmail } from "./user.service";

export type {
  ChallengeReportReason,
  ChallengeReportStatus,
  ChallengeReportAction,
};

export interface ChallengeReportDto {
  id: string;
  challengeId: string;
  challengeTitle: string;
  challengeVisibility: string;
  challengeStatus: string;
  challengeModerationStatus: string;
  challengeCreatorId: string;
  challengeCreatorName: string;
  challengeCreatorEmail?: string;
  challengeParticipantCount: number;
  challengeTarget: number;
  challengeTargetMode?: string;
  challengePoints: number;
  challengeDifficulty?: string;
  challengeTopic?: string;
  challengeStartDate: Date | string;
  challengeEndDate: Date | string;
  challengeDescription: string;
  reporterId: string;
  reporterName: string;
  reporterEmail?: string;
  reason: ChallengeReportReason;
  description: string;
  status: ChallengeReportStatus;
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedAt?: Date | string;
  moderatorNote?: string;
  actionTaken?: ChallengeReportAction;
  createdAt: Date | string;
}

export interface ModerationStatsDto {
  totalReports: number;
  openReports: number;
  flaggedChallenges: number;
  hiddenChallenges: number;
  removedChallenges: number;
  activePublicChallenges: number;
}

export class ModerationService {
  /**
   * Helper to verify admin or moderator role.
   */
  private async verifyAdminUser(clerkUserId: string): Promise<IUserDocument> {
    const user = await findUserByAuthId(clerkUserId);
    if (!user) {
      throw new AppError("Unauthorized: User not found", 401);
    }
    const isAdmin =
      user.role === "ADMIN" ||
      user.role === "MODERATOR" ||
      isUserAdminByEmail(user.email);

    if (!isAdmin) {
      throw new AppError("Forbidden: Administrator privileges required", 403);
    }
    return user;
  }

  /**
   * Submit a report against a public community challenge.
   */
  public async reportChallenge(
    clerkUserId: string,
    challengeId: string,
    data: {
      reason: ChallengeReportReason;
      description?: string;
    }
  ): Promise<{ success: boolean; message: string }> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) {
      throw new AppError("Unauthorized: Authentication required", 401);
    }

    if (!mongoose.Types.ObjectId.isValid(challengeId)) {
      throw new AppError("Invalid challenge ID", 400);
    }

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) {
      throw new AppError("Challenge not found", 404);
    }

    // Reports are only permitted on PUBLIC challenges
    if (challenge.visibility !== "PUBLIC") {
      throw new AppError("Only public community challenges can be reported", 400);
    }

    // User cannot report their own challenge
    if (challenge.creatorId.toString() === user._id.toString()) {
      throw new AppError("You cannot report your own challenge", 400);
    }

    // Validate reason enum
    const validReasons: ChallengeReportReason[] = [
      "SPAM",
      "INAPPROPRIATE",
      "MISLEADING",
      "ABUSIVE",
      "DUPLICATE",
      "OTHER",
    ];
    if (!data.reason || !validReasons.includes(data.reason)) {
      throw new AppError(
        `Invalid report reason. Allowed reasons: ${validReasons.join(", ")}`,
        400
      );
    }

    // Validate description length
    if (data.description && data.description.trim().length > 500) {
      throw new AppError("Report description cannot exceed 500 characters", 400);
    }

    // Duplicate report prevention per (challengeId + reporterId)
    const existingReport = await ChallengeReport.findOne({
      challengeId: challenge._id,
      reporterId: user._id,
    });
    if (existingReport) {
      throw new AppError("You already reported this challenge.", 400);
    }

    // Anti-spam report rate check (max 5 reports per 10 minutes per user)
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentReportsCount = await ChallengeReport.countDocuments({
      reporterId: user._id,
      createdAt: { $gte: tenMinutesAgo },
    });
    if (recentReportsCount >= 5) {
      throw new AppError(
        "You have submitted multiple reports recently. Please wait before submitting another report.",
        429
      );
    }

    // Create the report
    await ChallengeReport.create({
      challengeId: challenge._id,
      reporterId: user._id,
      reason: data.reason,
      description: data.description?.trim() || "",
      status: "OPEN",
    });

    // Update challenge report count & check deterministic auto-flagging signal
    const openReportsCount = await ChallengeReport.countDocuments({
      challengeId: challenge._id,
      status: "OPEN",
    });
    challenge.reportCount = openReportsCount;

    // Automatic Flagging Rule: Threshold of 3+ open reports on an ACTIVE challenge
    if (openReportsCount >= 3 && challenge.moderationStatus === "ACTIVE") {
      challenge.moderationStatus = "FLAGGED";
      challenge.flaggedReason =
        "Automated flag: Received multiple community reports.";

      // Notify creator without exposing reporter identity or private notes
      await notificationService.createNotification(
        challenge.creatorId,
        "CHALLENGE_MODERATED",
        `⚠️ Your public challenge "${challenge.title}" has been flagged for moderator review due to community reports.`,
        {
          challengeId: challenge._id.toString(),
          moderationStatus: "FLAGGED",
        }
      );
    }

    await challenge.save();

    return {
      success: true,
      message:
        "Thank you for your report. Our moderation team will review this challenge.",
    };
  }

  /**
   * Get paginated reports for moderation dashboard (Admin only).
   */
  public async getReports(
    clerkUserId: string,
    filterStatus?: string,
    page: number = 1,
    limit: number = 50
  ): Promise<{
    reports: ChallengeReportDto[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    await connectToDatabase();
    await this.verifyAdminUser(clerkUserId);

    const query: Record<string, unknown> = {};
    if (filterStatus && filterStatus !== "ALL") {
      query.status = filterStatus;
    }

    const total = await ChallengeReport.countDocuments(query);
    const skip = (Math.max(1, page) - 1) * limit;

    const reports = await ChallengeReport.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate<{ challengeId: IChallengeDocument }>("challengeId")
      .populate<{ reporterId: IUserDocument }>("reporterId")
      .populate<{ reviewedBy: IUserDocument }>("reviewedBy");

    // Fetch participant counts & creators for challenges
    const challengeIds = reports
      .map((r) => r.challengeId?._id)
      .filter(Boolean);

    const participants = await ChallengeParticipant.find({
      challengeId: { $in: challengeIds },
    });

    const creatorIds = reports
      .map((r) => r.challengeId?.creatorId)
      .filter(Boolean);
    const creators = await User.find({ _id: { $in: creatorIds } });

    const formatted: ChallengeReportDto[] = reports.map((r) => {
      const ch = r.challengeId as any;
      const reporter = r.reporterId as any;
      const reviewer = r.reviewedBy as any;
      const creator = creators.find(
        (c) => c._id.toString() === ch?.creatorId?.toString()
      );
      const participantCount = participants.filter(
        (p) => p.challengeId.toString() === ch?._id?.toString()
      ).length;

      return {
        id: r._id.toString(),
        challengeId: ch?._id ? ch._id.toString() : r.challengeId?.toString() || "",
        challengeTitle: ch?.title || "Unknown Challenge",
        challengeVisibility: ch?.visibility || "PUBLIC",
        challengeStatus: ch?.status || "ACTIVE",
        challengeModerationStatus: ch?.moderationStatus || "ACTIVE",
        challengeCreatorId: ch?.creatorId?.toString() || "",
        challengeCreatorName: creator?.name || "Developer",
        challengeCreatorEmail: creator?.email,
        challengeParticipantCount: participantCount,
        challengeTarget: ch?.target || 0,
        challengeTargetMode: ch?.targetMode,
        challengePoints: ch?.points || 0,
        challengeDifficulty: ch?.difficulty,
        challengeTopic: ch?.topic,
        challengeStartDate: ch?.startDate || new Date(),
        challengeEndDate: ch?.endDate || new Date(),
        challengeDescription: ch?.description || "",
        reporterId: reporter?._id ? reporter._id.toString() : r.reporterId?.toString() || "",
        reporterName: reporter?.name || "Anonymous",
        reporterEmail: reporter?.email,
        reason: r.reason,
        description: r.description || "",
        status: r.status,
        reviewedBy: reviewer?._id ? reviewer._id.toString() : undefined,
        reviewedByName: reviewer?.name,
        reviewedAt: r.reviewedAt,
        moderatorNote: r.moderatorNote || "",
        actionTaken: r.actionTaken || "NONE",
        createdAt: r.createdAt,
      };
    });

    return {
      reports: formatted,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Get single report details (Admin only).
   */
  public async getReportById(
    clerkUserId: string,
    reportId: string
  ): Promise<ChallengeReportDto> {
    await connectToDatabase();
    await this.verifyAdminUser(clerkUserId);

    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      throw new AppError("Invalid report ID", 400);
    }

    const report = await ChallengeReport.findById(reportId)
      .populate<{ challengeId: IChallengeDocument }>("challengeId")
      .populate<{ reporterId: IUserDocument }>("reporterId")
      .populate<{ reviewedBy: IUserDocument }>("reviewedBy");

    if (!report) {
      throw new AppError("Report not found", 404);
    }

    const ch = report.challengeId as any;
    const reporter = report.reporterId as any;
    const reviewer = report.reviewedBy as any;
    const creator = ch?.creatorId ? await User.findById(ch.creatorId) : null;
    const participantCount = ch?._id
      ? await ChallengeParticipant.countDocuments({ challengeId: ch._id })
      : 0;

    return {
      id: report._id.toString(),
      challengeId: ch?._id ? ch._id.toString() : report.challengeId?.toString() || "",
      challengeTitle: ch?.title || "Unknown Challenge",
      challengeVisibility: ch?.visibility || "PUBLIC",
      challengeStatus: ch?.status || "ACTIVE",
      challengeModerationStatus: ch?.moderationStatus || "ACTIVE",
      challengeCreatorId: ch?.creatorId?.toString() || "",
      challengeCreatorName: creator?.name || "Developer",
      challengeCreatorEmail: creator?.email,
      challengeParticipantCount: participantCount,
      challengeTarget: ch?.target || 0,
      challengeTargetMode: ch?.targetMode,
      challengePoints: ch?.points || 0,
      challengeDifficulty: ch?.difficulty,
      challengeTopic: ch?.topic,
      challengeStartDate: ch?.startDate || new Date(),
      challengeEndDate: ch?.endDate || new Date(),
      challengeDescription: ch?.description || "",
      reporterId: reporter?._id ? reporter._id.toString() : report.reporterId?.toString() || "",
      reporterName: reporter?.name || "Anonymous",
      reporterEmail: reporter?.email,
      reason: report.reason,
      description: report.description || "",
      status: report.status,
      reviewedBy: reviewer?._id ? reviewer._id.toString() : undefined,
      reviewedByName: reviewer?.name,
      reviewedAt: report.reviewedAt,
      moderatorNote: report.moderatorNote || "",
      actionTaken: report.actionTaken || "NONE",
      createdAt: report.createdAt,
    };
  }

  /**
   * Apply moderation action to a challenge & update reports (Admin only).
   */
  public async moderateChallenge(
    clerkUserId: string,
    challengeId: string,
    data: {
      action: "DISMISS" | "HIDE" | "REMOVE" | "RESTORE";
      moderatorNote?: string;
      reportId?: string;
    }
  ): Promise<{ success: boolean; challengeModerationStatus: string }> {
    await connectToDatabase();
    const admin = await this.verifyAdminUser(clerkUserId);

    if (!mongoose.Types.ObjectId.isValid(challengeId)) {
      throw new AppError("Invalid challenge ID", 400);
    }

    const challenge = await Challenge.findById(challengeId);
    if (!challenge) {
      throw new AppError("Challenge not found", 404);
    }

    const note = (data.moderatorNote || "").trim();
    if (note.length > 500) {
      throw new AppError("Moderator note cannot exceed 500 characters", 400);
    }

    const now = new Date();

    switch (data.action) {
      case "DISMISS": {
        // Dismiss single report if specified, or all open reports for this challenge
        if (data.reportId) {
          await ChallengeReport.updateOne(
            { _id: data.reportId },
            {
              $set: {
                status: "DISMISSED",
                actionTaken: "DISMISSED",
                reviewedBy: admin._id,
                reviewedAt: now,
                moderatorNote: note,
              },
            }
          );
        } else {
          await ChallengeReport.updateMany(
            { challengeId: challenge._id, status: "OPEN" },
            {
              $set: {
                status: "DISMISSED",
                actionTaken: "DISMISSED",
                reviewedBy: admin._id,
                reviewedAt: now,
                moderatorNote: note,
              },
            }
          );
        }

        // Check if remaining open reports exist
        const remainingOpen = await ChallengeReport.countDocuments({
          challengeId: challenge._id,
          status: "OPEN",
        });
        challenge.reportCount = remainingOpen;

        // If no more open reports and was FLAGGED, restore to ACTIVE
        if (remainingOpen === 0 && challenge.moderationStatus === "FLAGGED") {
          challenge.moderationStatus = "ACTIVE";
          challenge.flaggedReason = "";
          challenge.moderatedBy = admin._id;
          challenge.moderatedAt = now;
          challenge.moderatorNote = note;

          await notificationService.createNotification(
            challenge.creatorId,
            "CHALLENGE_MODERATED",
            `✅ Your public challenge "${challenge.title}" has been reviewed and cleared by moderators.`,
            {
              challengeId: challenge._id.toString(),
              moderationStatus: "ACTIVE",
            }
          );
        }
        break;
      }

      case "HIDE": {
        challenge.moderationStatus = "HIDDEN";
        challenge.moderatedBy = admin._id;
        challenge.moderatedAt = now;
        challenge.moderatorNote = note;

        // Update open reports to ACTION_TAKEN
        await ChallengeReport.updateMany(
          { challengeId: challenge._id, status: "OPEN" },
          {
            $set: {
              status: "ACTION_TAKEN",
              actionTaken: "HIDDEN",
              reviewedBy: admin._id,
              reviewedAt: now,
              moderatorNote: note,
            },
          }
        );

        // Notify creator
        await notificationService.createNotification(
          challenge.creatorId,
          "CHALLENGE_MODERATED",
          `⚠️ Your public challenge "${challenge.title}" was hidden while it is being reviewed by moderators.`,
          {
            challengeId: challenge._id.toString(),
            moderationStatus: "HIDDEN",
          }
        );
        break;
      }

      case "REMOVE": {
        challenge.moderationStatus = "REMOVED";
        challenge.moderatedBy = admin._id;
        challenge.moderatedAt = now;
        challenge.moderatorNote = note;

        // Update open reports to ACTION_TAKEN
        await ChallengeReport.updateMany(
          { challengeId: challenge._id, status: "OPEN" },
          {
            $set: {
              status: "ACTION_TAKEN",
              actionTaken: "REMOVED",
              reviewedBy: admin._id,
              reviewedAt: now,
              moderatorNote: note,
            },
          }
        );

        // Notify creator
        await notificationService.createNotification(
          challenge.creatorId,
          "CHALLENGE_MODERATED",
          `🚫 Your public challenge "${challenge.title}" has been removed by platform moderators for violating community guidelines.`,
          {
            challengeId: challenge._id.toString(),
            moderationStatus: "REMOVED",
          }
        );
        break;
      }

      case "RESTORE": {
        challenge.moderationStatus = "ACTIVE";
        challenge.flaggedReason = "";
        challenge.moderatedBy = admin._id;
        challenge.moderatedAt = now;
        challenge.moderatorNote = note;

        // Mark open or actioned reports as REVIEWED
        await ChallengeReport.updateMany(
          { challengeId: challenge._id, status: { $in: ["OPEN", "ACTION_TAKEN"] } },
          {
            $set: {
              status: "REVIEWED",
              actionTaken: "RESTORED",
              reviewedBy: admin._id,
              reviewedAt: now,
              moderatorNote: note,
            },
          }
        );

        // Notify creator
        await notificationService.createNotification(
          challenge.creatorId,
          "CHALLENGE_MODERATED",
          `✅ Your public challenge "${challenge.title}" has been reviewed and restored to the community.`,
          {
            challengeId: challenge._id.toString(),
            moderationStatus: "ACTIVE",
          }
        );
        break;
      }

      default:
        throw new AppError("Invalid moderation action", 400);
    }

    await challenge.save();

    return {
      success: true,
      challengeModerationStatus: challenge.moderationStatus,
    };
  }

  /**
   * Get aggregate moderation statistics (Admin only).
   */
  public async getModerationStats(
    clerkUserId: string
  ): Promise<ModerationStatsDto> {
    await connectToDatabase();
    await this.verifyAdminUser(clerkUserId);

    const [
      totalReports,
      openReports,
      flaggedChallenges,
      hiddenChallenges,
      removedChallenges,
      activePublicChallenges,
    ] = await Promise.all([
      ChallengeReport.countDocuments(),
      ChallengeReport.countDocuments({ status: "OPEN" }),
      Challenge.countDocuments({ visibility: "PUBLIC", moderationStatus: "FLAGGED" }),
      Challenge.countDocuments({ visibility: "PUBLIC", moderationStatus: "HIDDEN" }),
      Challenge.countDocuments({ visibility: "PUBLIC", moderationStatus: "REMOVED" }),
      Challenge.countDocuments({ visibility: "PUBLIC", moderationStatus: "ACTIVE" }),
    ]);

    return {
      totalReports,
      openReports,
      flaggedChallenges,
      hiddenChallenges,
      removedChallenges,
      activePublicChallenges,
    };
  }
}

export const moderationService = new ModerationService();
