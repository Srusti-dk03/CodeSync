import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILeetCodeVerificationSession {
  sessionId: string;
  assignedProblem: {
    questionId: string;
    frontendQuestionId: string;
    title: string;
    titleSlug: string;
    difficulty: string;
    url: string;
  };
  startedAt: Date;
  expiresAt: Date;
  attemptNumber: number;
  status: "PENDING" | "VERIFIED" | "EXPIRED" | "FAILED" | "LOCKED";
  detectedSubmission?: {
    id?: string;
    titleSlug: string;
    timestamp: number;
    statusDisplay: string;
    lang: string;
  };
  failureReason?: string;
}

export interface ILeetCodeProfileDocument extends Document {
  supabaseUserId?: string;
  clerkUserId?: string;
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
  verificationSession?: ILeetCodeVerificationSession;
  verificationFailureCount: number;
  verificationLockedUntil?: Date;
  lastAssignedProblemSlug?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LeetCodeProfileSchema: Schema<ILeetCodeProfileDocument> = new Schema(
  {
    supabaseUserId: {
      type: String,
      sparse: true,
      index: true,
    },
    clerkUserId: {
      type: String,
      sparse: true,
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
    verificationSession: {
      sessionId: { type: String },
      assignedProblem: {
        questionId: { type: String },
        frontendQuestionId: { type: String },
        title: { type: String },
        titleSlug: { type: String },
        difficulty: { type: String },
        url: { type: String },
      },
      startedAt: { type: Date },
      expiresAt: { type: Date },
      attemptNumber: { type: Number, default: 1 },
      status: {
        type: String,
        enum: ["PENDING", "VERIFIED", "EXPIRED", "FAILED", "LOCKED"],
        default: "PENDING",
      },
      detectedSubmission: {
        id: { type: String },
        titleSlug: { type: String },
        timestamp: { type: Number },
        statusDisplay: { type: String },
        lang: { type: String },
      },
      failureReason: { type: String, default: "" },
    },
    verificationFailureCount: {
      type: Number,
      default: 0,
    },
    verificationLockedUntil: {
      type: Date,
    },
    lastAssignedProblemSlug: {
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
