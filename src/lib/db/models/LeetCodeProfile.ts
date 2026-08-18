import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILeetCodeProfileDocument extends Document {
  clerkUserId: string;
  userId: mongoose.Types.ObjectId;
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
  verificationCodeCreatedAt?: Date;
  verificationCodeExpiresAt?: Date;
  verifiedAt?: Date;
  streak: number;
  knownSubmissionKeys: string[];
  lastSynced: Date;
  syncStatus: "NOT_CONNECTED" | "PENDING_VERIFICATION" | "CONNECTED" | "SYNCING" | "SYNCED" | "SYNC_FAILED";
  syncError?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LeetCodeProfileSchema: Schema<ILeetCodeProfileDocument> = new Schema(
  {
    clerkUserId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    ranking: {
      type: Number,
      default: 0,
    },
    problemsSolved: {
      total: { type: Number, default: 0 },
      easy: { type: Number, default: 0 },
      medium: { type: Number, default: 0 },
      hard: { type: Number, default: 0 },
    },
    recentSubmissions: [
      {
        title: { type: String, required: true },
        titleSlug: { type: String, default: "" },
        statusDisplay: { type: String, default: "Submitted" },
        lang: { type: String, default: "unknown" },
        timestamp: { type: Number, required: true },
      },
    ],
    topics: [
      {
        name: { type: String, required: true },
        solvedCount: { type: Number, default: 0 },
      },
    ],
    languages: [
      {
        name: { type: String, required: true },
        solvedCount: { type: Number, default: 0 },
      },
    ],
    badges: [
      {
        name: { type: String, required: true },
        icon: { type: String, default: "" },
      },
    ],
    isVerified: {
      type: Boolean,
      default: false,
    },
    isConnected: {
      type: Boolean,
      default: false,
    },
    verificationCode: {
      type: String,
      default: "",
    },
    verificationCodeCreatedAt: {
      type: Date,
    },
    verificationCodeExpiresAt: {
      type: Date,
    },
    verifiedAt: {
      type: Date,
    },
    streak: {
      type: Number,
      default: 0,
    },
    knownSubmissionKeys: {
      type: [String],
      default: [],
    },
    lastSynced: {
      type: Date,
      default: Date.now,
    },
    syncStatus: {
      type: String,
      enum: ["NOT_CONNECTED", "PENDING_VERIFICATION", "CONNECTED", "SYNCING", "SYNCED", "SYNC_FAILED"],
      default: "NOT_CONNECTED",
    },
    syncError: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const LeetCodeProfile: Model<ILeetCodeProfileDocument> =
  mongoose.models.LeetCodeProfile ||
  mongoose.model<ILeetCodeProfileDocument>(
    "LeetCodeProfile",
    LeetCodeProfileSchema
  );

export default LeetCodeProfile;
