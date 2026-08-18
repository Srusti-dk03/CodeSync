import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUserBadgeDocument extends Document {
  userId: mongoose.Types.ObjectId;
  badgeId: mongoose.Types.ObjectId;
  earnedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserBadgeSchema: Schema<IUserBadgeDocument> = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    badgeId: {
      type: Schema.Types.ObjectId,
      ref: "Badge",
      required: true,
      index: true,
    },
    earnedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate badge records for the same user
UserBadgeSchema.index({ userId: 1, badgeId: 1 }, { unique: true });

const UserBadge: Model<IUserBadgeDocument> =
  mongoose.models.UserBadge ||
  mongoose.model<IUserBadgeDocument>("UserBadge", UserBadgeSchema);

export default UserBadge;
