import mongoose, { Schema, Document, Model } from "mongoose";

export interface IActivityDocument extends Document {
  userId: mongoose.Types.ObjectId;
  teamId?: mongoose.Types.ObjectId;
  type:
    | "PROBLEM_SOLVED"
    | "STREAK_MILESTONE"
    | "CHALLENGE_JOINED"
    | "CHALLENGE_COMPLETED"
    | "BADGE_EARNED"
    | "TEAM_JOINED"
    | "TEAM_LEFT";
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const ActivitySchema: Schema<IActivityDocument> = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    teamId: {
      type: Schema.Types.ObjectId,
      ref: "Team",
      index: true,
    },
    type: {
      type: String,
      enum: [
        "PROBLEM_SOLVED",
        "STREAK_MILESTONE",
        "CHALLENGE_JOINED",
        "CHALLENGE_COMPLETED",
        "BADGE_EARNED",
        "TEAM_JOINED",
        "TEAM_LEFT",
      ],
      required: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

ActivitySchema.index({ userId: 1, createdAt: -1 });
ActivitySchema.index({ teamId: 1, createdAt: -1 });

const Activity: Model<IActivityDocument> =
  mongoose.models.Activity ||
  mongoose.model<IActivityDocument>("Activity", ActivitySchema);

export default Activity;
