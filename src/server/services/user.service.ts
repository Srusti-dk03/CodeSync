import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import { AppError } from "../middleware/error.middleware";
import { UpdateUserProfileInput } from "../validation/user.validation";

export interface UserResponseDto {
  id: string;
  clerkUserId: string;
  name: string;
  email: string;
  profileImage: string;
  leetcodeUsername?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export function formatUserResponse(user: IUserDocument): UserResponseDto {
  return {
    id: user._id.toString(),
    clerkUserId: user.clerkId,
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
   * Find existing user by Clerk User ID or create initial user record if first access.
   */
  public async getOrCreateUserByClerkId(
    clerkUserId: string,
    fallbackEmail: string = "",
    fallbackName: string = "Developer"
  ): Promise<UserResponseDto> {
    try {
      await connectToDatabase();

      let user = await User.findOne({ clerkId: clerkUserId });

      if (!user) {
        user = await User.create({
          clerkId: clerkUserId,
          email: fallbackEmail || `${clerkUserId}@placeholder.codesync`,
          name: fallbackName,
          profileImage: "",
        });
      }

      return formatUserResponse(user);
    } catch (err) {
      console.warn(
        "MongoDB connection unavailable in getOrCreateUserByClerkId, using fallback user object:",
        err instanceof Error ? err.message : err
      );
      return {
        id: `temp_${clerkUserId}`,
        clerkUserId,
        name: fallbackName,
        email: fallbackEmail || `${clerkUserId}@placeholder.codesync`,
        profileImage: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
  }

  /**
   * Fetch user profile by Clerk User ID.
   */
  public async getUserByClerkId(clerkUserId: string): Promise<UserResponseDto> {
    await connectToDatabase();

    const user = await User.findOne({ clerkId: clerkUserId });
    if (!user) {
      throw new AppError("User profile not found", 404);
    }

    return formatUserResponse(user);
  }

  /**
   * Update authenticated user profile fields.
   */
  public async updateUserProfile(
    clerkUserId: string,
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
      { clerkId: clerkUserId },
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      throw new AppError("User profile not found", 404);
    }

    return formatUserResponse(updatedUser);
  }
}

export const userService = new UserService();
