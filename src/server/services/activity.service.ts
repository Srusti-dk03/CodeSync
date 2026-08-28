import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import Activity, { IActivityDocument } from "@/lib/db/models/Activity";
import TeamMember from "@/lib/db/models/TeamMember";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";

export interface ActivityDto {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  type: string;
  metadata: Record<string, unknown>;
  createdAt: Date | string;
}

export class ActivityService {
  /**
   * Log a new activity event.
   */
  public async createActivity(
    userId: mongoose.Types.ObjectId | string,
    type: IActivityDocument["type"],
    metadata: Record<string, unknown> = {},
    teamId?: mongoose.Types.ObjectId | string
  ): Promise<IActivityDocument> {
    await connectToDatabase();

    return Activity.create({
      userId,
      teamId: teamId || undefined,
      type,
      metadata,
    });
  }

  /**
   * Get activity feed for current user.
   */
  public async getUserActivity(
    clerkUserId: string,
    limit: number = 20
  ): Promise<ActivityDto[]> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) return [];

    const activities = await Activity.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate<{ userId: IUserDocument }>("userId");

    return activities.map((a) => ({
      id: a._id.toString(),
      userId: a.userId ? a.userId._id.toString() : "",
      userName: a.userId ? a.userId.name : "Developer",
      userAvatar: a.userId ? a.userId.profileImage || "" : "",
      type: a.type,
      metadata: a.metadata || {},
      createdAt: a.createdAt,
    }));
  }

  /**
   * Get activity feed for a private team (verifies membership).
   */
  public async getTeamActivity(
    clerkUserId: string,
    teamId: string,
    limit: number = 20
  ): Promise<ActivityDto[]> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const membership = await TeamMember.findOne({
      teamId,
      userId: user._id,
    });
    if (!membership) {
      throw new AppError("Access denied: You are not a member of this team", 403);
    }

    const activities = await Activity.find({ teamId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate<{ userId: IUserDocument }>("userId");

    return activities.map((a) => ({
      id: a._id.toString(),
      userId: a.userId ? a.userId._id.toString() : "",
      userName: a.userId ? a.userId.name : "Developer",
      userAvatar: a.userId ? a.userId.profileImage || "" : "",
      type: a.type,
      metadata: a.metadata || {},
      createdAt: a.createdAt,
    }));
  }
}

export const activityService = new ActivityService();
