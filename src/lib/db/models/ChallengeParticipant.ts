import mongoose, { Schema, Document, Model } from "mongoose";

export interface IChallengeParticipantDocument extends Document {
  challengeId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  teamId?: mongoose.Types.ObjectId;
  progress: number;
  points: number;
  completed: boolean;
  completedAt?: Date;
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ChallengeParticipantSchema: Schema<IChallengeParticipantDocument> =
  new Schema(
    {
      challengeId: {
        type: Schema.Types.ObjectId,
        ref: "Challenge",
        required: true,
        index: true,
      },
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
      progress: {
        type: Number,
        default: 0,
      },
      points: {
        type: Number,
        default: 0,
      },
      completed: {
        type: Boolean,
        default: false,
        index: true,
      },
      completedAt: {
        type: Date,
      },
      joinedAt: {
        type: Date,
        default: Date.now,
      },
    },
    {
      timestamps: true,
    }
  );

// Prevent duplicate participation in the same challenge
ChallengeParticipantSchema.index(
  { challengeId: 1, userId: 1 },
  { unique: true }
);

const ChallengeParticipant: Model<IChallengeParticipantDocument> =
  mongoose.models.ChallengeParticipant ||
  mongoose.model<IChallengeParticipantDocument>(
    "ChallengeParticipant",
    ChallengeParticipantSchema
  );

export default ChallengeParticipant;
