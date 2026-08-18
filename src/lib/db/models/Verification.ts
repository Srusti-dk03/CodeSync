import mongoose, { Schema, Document, Model } from "mongoose";

export interface IQuestion {
  id: string;
  text: string;
  category: "APPROACH" | "CONCEPT" | "COMPLEXITY" | "EDGE_CASE" | "ALTERNATIVE" | "FOLLOW_UP";
}

export interface IAnswer {
  questionId: string;
  answer: string;
}

export interface IEvaluation {
  overallScore: number;
  concept: number;
  approach: number;
  complexity: number;
  edgeCases: number;
  feedback: string;
  strengths: string[];
  areasToImprove: string[];
}

export interface IVerificationDocument extends Document {
  userId: mongoose.Types.ObjectId;
  problemTitle: string;
  problemSlug: string;
  difficulty?: string;
  topics?: string[];
  aiDisclosure?: string;
  questions?: IQuestion[];
  answers?: IAnswer[];
  evaluation?: IEvaluation;
  understandingScore?: number;
  verificationStatus:
    | "DRAFT"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "EVALUATION_FAILED";
  createdAt: Date;
  updatedAt: Date;
}

const VerificationSchema: Schema<IVerificationDocument> = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    problemTitle: {
      type: String,
      required: true,
      trim: true,
    },
    problemSlug: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      default: "Medium",
    },
    topics: {
      type: [String],
      default: [],
    },
    aiDisclosure: {
      type: String,
      default: "NO_AI",
    },
    questions: [
      {
        id: { type: String, required: true },
        text: { type: String, required: true },
        category: { type: String, required: true },
      },
    ],
    answers: [
      {
        questionId: { type: String, required: true },
        answer: { type: String, required: true },
      },
    ],
    evaluation: {
      overallScore: { type: Number },
      concept: { type: Number },
      approach: { type: Number },
      complexity: { type: Number },
      edgeCases: { type: Number },
      feedback: { type: String },
      strengths: [{ type: String }],
      areasToImprove: [{ type: String }],
    },
    understandingScore: {
      type: Number,
    },
    verificationStatus: {
      type: String,
      enum: [
        "DRAFT",
        "IN_PROGRESS",
        "COMPLETED",
        "EVALUATION_FAILED",
      ],
      default: "DRAFT",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

VerificationSchema.index({ userId: 1, createdAt: -1 });

const Verification: Model<IVerificationDocument> =
  mongoose.models.Verification ||
  mongoose.model<IVerificationDocument>("Verification", VerificationSchema);

export default Verification;
