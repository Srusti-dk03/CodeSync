import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAIInsightDocument extends Document {
  userId: mongoose.Types.ObjectId;
  summary: string;
  strengths: string[];
  weakAreas: string[];
  recommendations: string[];
  difficultyRecommendation: string;
  createdAt: Date;
  updatedAt: Date;
}

const AIInsightSchema: Schema<IAIInsightDocument> = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    summary: {
      type: String,
      default: "",
    },
    strengths: [{ type: String }],
    weakAreas: [{ type: String }],
    recommendations: [{ type: String }],
    difficultyRecommendation: {
      type: String,
      default: "Continue practicing Medium problems.",
    },
  },
  {
    timestamps: true,
  }
);

const AIInsight: Model<IAIInsightDocument> =
  mongoose.models.AIInsight ||
  mongoose.model<IAIInsightDocument>("AIInsight", AIInsightSchema);

export default AIInsight;
