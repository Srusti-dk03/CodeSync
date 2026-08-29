import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import { AppError } from "../middleware/error.middleware";
import { UpdateUserProfileInput } from "../validation/user.validation";
import {
  publicProfileService,
  isUsernameReserved,
  slugifyUsername,
} from "./public-profile.service";

export interface UserResponseDto {
  id: string;
  supabaseUserId: string;
  clerkUserId: string; // Retained as an alias to avoid breaking frontend/leaderboard callers
  name: string;
  email: string;
  username: string;
  bio: string;
  profileVisibility: "PUBLIC" | "PRIVATE";
  githubUrl?: string;
  linkedinUrl?: string;
  websiteUrl?: string;
  profileImage: string;
  leetcodeUsername?: string;
  role: "USER" | "ADMIN" | "MODERATOR" | string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export function isUserAdminByEmail(email: string): boolean {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase());
}

export function formatUserResponse(user: IUserDocument): UserResponseDto {
  const authId = user.supabaseUserId || user.clerkId || user._id.toString();
  const isAdminByEmail = isUserAdminByEmail(user.email);
  const effectiveRole = isAdminByEmail ? "ADMIN" : user.role || "USER";

  return {
    id: user._id.toString(),
    supabaseUserId: user.supabaseUserId || authId,
    clerkUserId: authId,
    name: user.name,
    email: user.email,
    username: user.username || "",
    bio: user.bio || "",
    profileVisibility: user.profileVisibility || "PUBLIC",
    githubUrl: user.githubUrl || "",
    linkedinUrl: user.linkedinUrl || "",
    websiteUrl: user.websiteUrl || "",
    profileImage: user.profileImage || "",
    leetcodeUsername: user.leetcodeUsername || "",
    role: effectiveRole,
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
        const username = await publicProfileService.generateUniqueUsername(
          fallbackName,
          normalizedEmail
        );

        user = await User.create({
          supabaseUserId: authId,
          clerkId: authId,
          email: normalizedEmail || `${authId}@placeholder.codesync`,
          name: fallbackName,
          username,
          bio: "",
          profileVisibility: "PUBLIC",
          profileImage: profileImage || "",
        });
      } else {
        // Link supabaseUserId and update profile info if needed
        let modified = false;
        if (!user.supabaseUserId) {
          user.supabaseUserId = authId;
          modified = true;
        }
        if (!user.clerkId) {
          user.clerkId = authId;
          modified = true;
        }
        if (!user.username) {
          user.username = await publicProfileService.generateUniqueUsername(
            user.name || fallbackName,
            user.email,
            user._id.toString()
          );
          modified = true;
        }
        if (!user.profileVisibility) {
          user.profileVisibility = "PUBLIC";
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
        username: slugifyUsername(fallbackName) || "developer",
        bio: "",
        profileVisibility: "PUBLIC",
        profileImage: profileImage || "",
        role: isUserAdminByEmail(fallbackEmail) ? "ADMIN" : "USER",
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

    if (!user.username) {
      await publicProfileService.ensureUserHasUsername(user);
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

    const user = await User.findOne({
      $or: [{ supabaseUserId: authId }, { clerkId: authId }],
    });

    if (!user) {
      throw new AppError("User profile not found", 404);
    }

    const updateFields: Record<string, unknown> = {};

    if (updateData.name !== undefined) {
      const trimmedName = updateData.name.trim();
      if (!trimmedName) throw new AppError("Name cannot be empty", 400);
      updateFields.name = trimmedName;
    }

    if (updateData.username !== undefined) {
      const normalizedUsername = slugifyUsername(updateData.username);
      if (!normalizedUsername || normalizedUsername.length < 3) {
        throw new AppError("Username must be at least 3 alphanumeric characters", 400);
      }
      if (normalizedUsername.length > 30) {
        throw new AppError("Username cannot exceed 30 characters", 400);
      }
      if (isUsernameReserved(normalizedUsername)) {
        throw new AppError("This username is reserved and cannot be claimed", 400);
      }

      // Check for collision with another user
      const existing = await User.findOne({
        username: normalizedUsername,
        _id: { $ne: user._id },
      });

      if (existing) {
        throw new AppError("Username is already taken by another developer", 409);
      }

      updateFields.username = normalizedUsername;
    }

    if (updateData.bio !== undefined) {
      updateFields.bio = updateData.bio.trim();
    }

    if (updateData.profileVisibility !== undefined) {
      updateFields.profileVisibility = updateData.profileVisibility;
    }

    if (updateData.githubUrl !== undefined) {
      updateFields.githubUrl = updateData.githubUrl.trim();
    }

    if (updateData.linkedinUrl !== undefined) {
      updateFields.linkedinUrl = updateData.linkedinUrl.trim();
    }

    if (updateData.websiteUrl !== undefined) {
      updateFields.websiteUrl = updateData.websiteUrl.trim();
    }

    if (updateData.profileImage !== undefined) {
      updateFields.profileImage = updateData.profileImage;
    }

    if (Object.keys(updateFields).length === 0) {
      throw new AppError("No valid profile fields provided for update", 400);
    }

    const updatedUser = await User.findByIdAndUpdate(
      user._id,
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
