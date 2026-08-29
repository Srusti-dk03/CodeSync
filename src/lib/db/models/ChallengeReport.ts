import mongoose, { Schema, Document, Model } from "mongoose";

export type ChallengeReportReason =
  | "SPAM"
  | "INAPPROPRIATE"
  | "MISLEADING"
  | "ABUSIVE"
  | "DUPLICATE"
  | "OTHER";

export type ChallengeReportStatus =
  | "OPEN"
  | "REVIEWED"
  | "DISMISSED"
  | "ACTION_TAKEN";

export type ChallengeReportAction =
  | "NONE"
  | "DISMISSED"
  | "HIDDEN"
  | "REMOVED"
  | "RESTORED";

export interface IChallengeReportDocument extends Document {
  challengeId: mongoose.Types.ObjectId;
  reporterId: mongoose.Types.ObjectId;
  reason: ChallengeReportReason;
  description?: string;
  status: ChallengeReportStatus;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  moderatorNote?: string;
  actionTaken?: ChallengeReportAction;
  createdAt: Date;
  updatedAt: Date;
}

const ChallengeReportSchema: Schema<IChallengeReportDocument> = new Schema(
  {
    challengeId: {
      type: Schema.Types.ObjectId,
      ref: "Challenge",
      required: true,
      index: true,
    },
    reporterId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reason: {
      type: String,
      enum: [
        "SPAM",
        "INAPPROPRIATE",
        "MISLEADING",
        "ABUSIVE",
        "DUPLICATE",
        "OTHER",
      ],
      required: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    status: {
      type: String,
      enum: ["OPEN", "REVIEWED", "DISMISSED", "ACTION_TAKEN"],
      default: "OPEN",
      index: true,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: {
      type: Date,
    },
    moderatorNote: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Moderator note cannot exceed 500 characters"],
    },
    actionTaken: {
      type: String,
      enum: ["NONE", "DISMISSED", "HIDDEN", "REMOVED", "RESTORED"],
      default: "NONE",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate reports on the same challenge by the same user
ChallengeReportSchema.index({ challengeId: 1, reporterId: 1 }, { unique: true });

// Efficient compound indexing for moderator queues and status filtering
ChallengeReportSchema.index({ status: 1, createdAt: -1 });
ChallengeReportSchema.index({ challengeId: 1, status: 1 });

const ChallengeReport: Model<IChallengeReportDocument> =
  mongoose.models.ChallengeReport ||
  mongoose.model<IChallengeReportDocument>("ChallengeReport", ChallengeReportSchema);

export default ChallengeReport;
