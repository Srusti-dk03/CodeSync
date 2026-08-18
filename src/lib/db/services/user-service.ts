import { connectToDatabase } from "../mongodb";
import User, { IUserDocument } from "../models/User";

export interface CreateOrUpdateUserData {
  clerkId: string;
  email: string;
  name: string;
  profileImage?: string;
}

export async function syncUserWithDatabase(
  userData: CreateOrUpdateUserData
): Promise<IUserDocument> {
  await connectToDatabase();

  const user = await User.findOneAndUpdate(
    { clerkId: userData.clerkId },
    {
      $set: {
        email: userData.email,
        name: userData.name,
        profileImage: userData.profileImage || "",
      },
    },
    { new: true, upsert: true, runValidators: true }
  );

  return user;
}

export async function getUserByClerkId(
  clerkId: string
): Promise<IUserDocument | null> {
  await connectToDatabase();
  return User.findOne({ clerkId });
}
