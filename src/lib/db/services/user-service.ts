import { connectToDatabase } from "../mongodb";
import User, { IUserDocument } from "../models/User";

export interface CreateOrUpdateUserData {
  supabaseUserId?: string;
  clerkId?: string;
  email: string;
  name: string;
  profileImage?: string;
}

export async function syncUserWithDatabase(
  userData: CreateOrUpdateUserData
): Promise<IUserDocument> {
  await connectToDatabase();

  const authId = userData.supabaseUserId || userData.clerkId;
  const email = (userData.email || "").toLowerCase().trim();

  // 1. Check if user already exists by supabaseUserId, clerkId, or matching email
  let existingUser = await User.findOne({
    $or: [
      ...(userData.supabaseUserId ? [{ supabaseUserId: userData.supabaseUserId }] : []),
      ...(userData.clerkId ? [{ clerkId: userData.clerkId }] : []),
      ...(email ? [{ email }] : []),
    ],
  });

  if (existingUser) {
    if (userData.supabaseUserId && !existingUser.supabaseUserId) {
      existingUser.supabaseUserId = userData.supabaseUserId;
    }
    if (userData.name && (!existingUser.name || existingUser.name === "Developer")) {
      existingUser.name = userData.name;
    }
    if (userData.profileImage && !existingUser.profileImage) {
      existingUser.profileImage = userData.profileImage;
    }
    if (email) {
      existingUser.email = email;
    }
    await existingUser.save();
    return existingUser;
  }

  // 2. Create new user record
  const newUser = await User.create({
    supabaseUserId: userData.supabaseUserId || authId,
    clerkId: userData.clerkId,
    email: email || `${authId}@placeholder.codesync`,
    name: userData.name || "Developer",
    profileImage: userData.profileImage || "",
  });

  return newUser;
}

export async function getUserByAuthId(
  authId: string
): Promise<IUserDocument | null> {
  await connectToDatabase();
  return User.findOne({
    $or: [{ supabaseUserId: authId }, { clerkId: authId }],
  });
}

export async function getUserByClerkId(
  clerkId: string
): Promise<IUserDocument | null> {
  return getUserByAuthId(clerkId);
}
