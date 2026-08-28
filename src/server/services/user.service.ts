import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import { AppError } from "../middleware/error.middleware";
import { UpdateUserProfileInput } from "../validation/user.validation";

export interface UserResponseDto {
  id: string;
  supabaseUserId: string;
  clerkUserId: string; // Retained as an alias to avoid breaking frontend/leaderboard callers
  name: string;
  email: string;
  profileImage: string;
  leetcodeUsername?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export function formatUserResponse(user: IUserDocument): UserResponseDto {
  const authId = user.supabaseUserId || user.clerkId || user._id.toString();
  return {
    id: user._id.toString(),
    supabaseUserId: user.supabaseUserId || authId,
    clerkUserId: authId,
    name: user.name,
    email: user.email,
    profileImage: user.profileImage || "",
    leetcodeUsername: user.leetcodeUsername || "",
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export class UserService {
  /**
   * Find existing user by Supabase Auth ID, legacy Clerk ID, or email;
   * or create initial user record if first access.
   */
  public async getOrCreateUserByAuthId(
    authId: string,
    fallbackEmail: string = "",
    fallbackName: string = "Developer",
    profileImage: string = ""
  ): Promise<UserResponseDto> {
    try {
      await connectToDatabase();

      const normalizedEmail = (fallbackEmail || "").toLowerCase().trim();

      // 1. Try finding by Supabase User ID, legacy Clerk ID, or matching email
      let user = await User.findOne({
        $or: [
          { supabaseUserId: authId },
          { clerkId: authId },
          ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
        ],
      });

      if (!user) {
        user = await User.create({
          supabaseUserId: authId,
          email: normalizedEmail || `${authId}@placeholder.codesync`,
          name: fallbackName,
          profileImage: profileImage || "",
        });
      } else {
        // Link supabaseUserId and update profile info if needed
        let modified = false;
        if (!user.supabaseUserId) {
          user.supabaseUserId = authId;
          modified = true;
        }
        if (profileImage && !user.profileImage) {
          user.profileImage = profileImage;
          modified = true;
        }
        if (fallbackName && (!user.name || user.name === "Developer")) {
          user.name = fallbackName;
          modified = true;
        }
        if (modified) {
          await user.save();
        }
      }

      return formatUserResponse(user);
    } catch (err) {
      console.warn(
        "MongoDB connection unavailable in getOrCreateUserByAuthId, using fallback user object:",
        err instanceof Error ? err.message : err
      );
      return {
        id: `temp_${authId}`,
        supabaseUserId: authId,
        clerkUserId: authId,
        name: fallbackName,
        email: fallbackEmail || `${authId}@placeholder.codesync`,
        profileImage: profileImage || "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
  }

  /**
   * Fetch user profile by Supabase or legacy Auth ID.
   */
  public async getUserByAuthId(authId: string): Promise<UserResponseDto> {
    await connectToDatabase();

    const user = await User.findOne({
      $or: [{ supabaseUserId: authId }, { clerkId: authId }],
    });

    if (!user) {
      throw new AppError("User profile not found", 404);
    }

    return formatUserResponse(user);
  }

  /**
   * Update authenticated user profile fields.
   */
  public async updateUserProfile(
    authId: string,
    updateData: UpdateUserProfileInput
  ): Promise<UserResponseDto> {
    await connectToDatabase();

    const updateFields: Record<string, unknown> = {};
    if (updateData.name !== undefined) updateFields.name = updateData.name;
    if (updateData.profileImage !== undefined)
      updateFields.profileImage = updateData.profileImage;

    if (Object.keys(updateFields).length === 0) {
      throw new AppError("No valid profile fields provided for update", 400);
    }

    const updatedUser = await User.findOneAndUpdate(
      { $or: [{ supabaseUserId: authId }, { clerkId: authId }] },
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      throw new AppError("User profile not found", 404);
    }

    return formatUserResponse(updatedUser);
  }

  // Backwards compatibility delegates
  public async getOrCreateUserByClerkId(
    clerkUserId: string,
    fallbackEmail: string = "",
    fallbackName: string = "Developer"
  ): Promise<UserResponseDto> {
    return this.getOrCreateUserByAuthId(clerkUserId, fallbackEmail, fallbackName);
  }

  public async getUserByClerkId(clerkUserId: string): Promise<UserResponseDto> {
    return this.getUserByAuthId(clerkUserId);
  }
}

export const userService = new UserService();
