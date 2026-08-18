import mongoose, { Schema, Document, Model } from "mongoose";

export interface IMasterySnapshotDocument extends Document {
  userId: mongoose.Types.ObjectId;
  score: number;
  understandingScore: number;
  verificationScore: number;
  difficultyScore: number;
  consistencyScore: number;
  challengeScore: number;
  createdAt: Date;
  updatedAt: Date;
}

const MasterySnapshotSchema: Schema<IMasterySnapshotDocument> = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    score: {
      type: Number,
      required: true,
    },
    understandingScore: {
      type: Number,
      default: 0,
    },
    verificationScore: {
      type: Number,
      default: 0,
    },
    difficultyScore: {
      type: Number,
      default: 0,
    },
    consistencyScore: {
      type: Number,
      default: 0,
    },
    challengeScore: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

MasterySnapshotSchema.index({ userId: 1, createdAt: -1 });

const MasterySnapshot: Model<IMasterySnapshotDocument> =
  mongoose.models.MasterySnapshot ||
  mongoose.model<IMasterySnapshotDocument>("MasterySnapshot", MasterySnapshotSchema);

export default MasterySnapshot;
