import mongoose, { Schema, Document, Model } from "mongoose";

export interface IBadgeDocument extends Document {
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
  createdAt: Date;
  updatedAt: Date;
}

const BadgeSchema: Schema<IBadgeDocument> = new Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        "PROBLEMS",
        "DIFFICULTY",
        "STREAK",
        "UNDERSTANDING",
        "CHALLENGES",
        "TOPICS",
        "CONSISTENCY",
      ],
      required: true,
    },
    requirementType: {
      type: String,
      enum: [
        "PROBLEMS_SOLVED",
        "EASY_SOLVED",
        "MEDIUM_SOLVED",
        "HARD_SOLVED",
        "DIFFICULTY_MIX",
        "STREAK_DAYS",
        "UNDERSTANDING_CHECKS",
        "UNDERSTANDING_AVERAGE",
        "CHALLENGES_JOINED",
        "CHALLENGES_COMPLETED",
        "PERFECT_RUN",
        "TOPIC_PROBLEMS",
      ],
      required: true,
    },
    requirementKey: {
      type: String,
      default: "",
    },
    requirementValue: {
      type: Number,
      required: true,
    },
    secondaryValue: {
      type: Number,
      default: 0,
    },
    icon: {
      type: String,
      default: "Award",
    },
  },
  {
    timestamps: true,
  }
);

const Badge: Model<IBadgeDocument> =
  mongoose.models.Badge || mongoose.model<IBadgeDocument>("Badge", BadgeSchema);

export default Badge;
