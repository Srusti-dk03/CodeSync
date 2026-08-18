import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User from "@/lib/db/models/User";
import Notification, { INotificationDocument } from "@/lib/db/models/Notification";
import { AppError } from "../middleware/error.middleware";

export interface NotificationDto {
  id: string;
  type: string;
  message: string;
  read: boolean;
  metadata?: Record<string, unknown>;
  createdAt: Date | string;
}

export class NotificationService {
  /**
   * Helper to create a user notification.
   */
  public async createNotification(
    userId: mongoose.Types.ObjectId | string,
    type: INotificationDocument["type"],
    message: string,
    metadata: Record<string, unknown> = {}
  ): Promise<INotificationDocument> {
    await connectToDatabase();
    return Notification.create({
      userId,
      type,
      message,
      read: false,
      metadata,
    });
  }

  /**
   * Fetch unread/recent notifications for user.
   */
  public async getUserNotifications(
    clerkUserId: string,
    limit: number = 30
  ): Promise<{ unreadCount: number; notifications: NotificationDto[] }> {
    try {
      await connectToDatabase();

      const user = await User.findOne({ clerkId: clerkUserId });
      if (!user) return { unreadCount: 0, notifications: [] };

      const unreadCount = await Notification.countDocuments({
        userId: user._id,
        read: false,
      });

      const notifications = await Notification.find({ userId: user._id })
        .sort({ createdAt: -1 })
        .limit(limit);

      return {
        unreadCount,
        notifications: notifications.map((n) => ({
          id: n._id.toString(),
          type: n.type,
          message: n.message,
          read: n.read,
          metadata: n.metadata || {},
          createdAt: n.createdAt,
        })),
      };
    } catch (err) {
      console.warn("MongoDB unavailable for notifications:", err instanceof Error ? err.message : err);
      return { unreadCount: 0, notifications: [] };
    }
  }

  /**
   * Mark single notification as read.
   */
  public async markAsRead(
    clerkUserId: string,
    notificationId: string
  ): Promise<boolean> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) throw new AppError("User not found", 404);

    await Notification.updateOne(
      { _id: notificationId, userId: user._id },
      { $set: { read: true } }
    );

    return true;
  }

  /**
   * Mark all notifications as read for current user.
   */
  public async markAllAsRead(clerkUserId: string): Promise<boolean> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) throw new AppError("User not found", 404);

    await Notification.updateMany(
      { userId: user._id, read: false },
      { $set: { read: true } }
    );

    return true;
  }
}

export const notificationService = new NotificationService();
