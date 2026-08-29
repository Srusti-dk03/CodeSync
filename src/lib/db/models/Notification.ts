import mongoose, { Schema, Document, Model } from "mongoose";

export interface INotificationDocument extends Document {
  userId: mongoose.Types.ObjectId;
  type:
    | "CHALLENGE_JOINED"
    | "CHALLENGE_COMPLETED"
    | "CHALLENGE_ENDING"
    | "CHALLENGE_MODERATED"
    | "BADGE_EARNED"
    | "TEAM_JOINED"
    | "TEAM_UPDATE";
  message: string;
  read: boolean;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema: Schema<INotificationDocument> = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "CHALLENGE_JOINED",
        "CHALLENGE_COMPLETED",
        "CHALLENGE_ENDING",
        "CHALLENGE_MODERATED",
        "BADGE_EARNED",
        "TEAM_JOINED",
        "TEAM_UPDATE",
      ],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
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

NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

const Notification: Model<INotificationDocument> =
  mongoose.models.Notification ||
  mongoose.model<INotificationDocument>("Notification", NotificationSchema);

export default Notification;
