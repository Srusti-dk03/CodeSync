import mongoose, { Schema, Document, Model } from "mongoose";

export interface IChallengeDocument extends Document {
  creatorId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  type: "STREAK" | "PROBLEM_SOLVING" | "TOPIC" | "DIFFICULTY" | "TEAM" | "UNDERSTANDING";
  target: number;
  topic?: string;
  difficulty?: "Easy" | "Medium" | "Hard";
  teamId?: mongoose.Types.ObjectId;
  startDate: Date;
  endDate: Date;
  points: number;
  status: "UPCOMING" | "ACTIVE" | "COMPLETED" | "EXPIRED";
  visibility: "PERSONAL" | "TEAM" | "PUBLIC" | "PRIVATE";
  targetMode?: "PROBLEMS" | "DAYS";
  consecutiveDays?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ChallengeSchema: Schema<IChallengeDocument> = new Schema(
  {
    creatorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Challenge title is required"],
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    type: {
      type: String,
      enum: ["STREAK", "PROBLEM_SOLVING", "TOPIC", "DIFFICULTY", "TEAM", "UNDERSTANDING"],
      required: true,
    },
    target: {
      type: Number,
      required: true,
      min: [1, "Target must be at least 1"],
    },
    topic: {
      type: String,
      default: "",
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard", ""],
      default: "",
    },
    teamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    points: {
      type: Number,
      default: 100,
      min: [10, "Points must be at least 10"],
      max: [1000, "Points cannot exceed 1000"],
    },
    status: {
      type: String,
      enum: ["UPCOMING", "ACTIVE", "COMPLETED", "EXPIRED"],
      default: "ACTIVE",
    },
    visibility: {
      type: String,
      enum: ["PERSONAL", "TEAM", "PUBLIC", "PRIVATE"],
      default: "PUBLIC",
      index: true,
    },
    targetMode: {
      type: String,
      enum: ["PROBLEMS", "DAYS"],
    },
    consecutiveDays: {
      type: Boolean,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient discovery and status querying
ChallengeSchema.index({ visibility: 1, status: 1, startDate: -1 });

const Challenge: Model<IChallengeDocument> =
  mongoose.models.Challenge ||
  mongoose.model<IChallengeDocument>("Challenge", ChallengeSchema);

export default Challenge;
