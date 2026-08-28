import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";

/**
 * Resolves a MongoDB User document by either Supabase Auth ID or legacy Clerk ID.
 */
export async function findUserByAuthId(authId: string): Promise<IUserDocument | null> {
  if (!authId) return null;
  await connectToDatabase();
  return User.findOne({
    $or: [{ supabaseUserId: authId }, { clerkId: authId }],
  });
}
