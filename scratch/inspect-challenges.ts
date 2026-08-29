import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/mongodb";
import Challenge from "../src/lib/db/models/Challenge";
import User from "../src/lib/db/models/User";

async function inspect() {
  await connectToDatabase();
  const allChallenges = await Challenge.find({});
  console.log(`Total challenges in DB: ${allChallenges.length}`);
  for (const c of allChallenges) {
    console.log({
      id: c._id.toString(),
      title: c.title,
      visibility: c.visibility,
      status: c.status,
      moderationStatus: c.moderationStatus,
      creatorId: c.creatorId?.toString(),
    });
  }

  const users = await User.find({});
  console.log(`Total users in DB: ${users.length}`);
  for (const u of users) {
    console.log({
      id: u._id.toString(),
      supabaseUserId: u.supabaseUserId,
      clerkId: u.clerkId,
      name: u.name,
      email: u.email,
    });
  }

  await mongoose.disconnect();
}

inspect().catch(console.error);
