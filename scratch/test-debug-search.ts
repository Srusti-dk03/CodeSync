import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/mongodb";
import { challengeService } from "../src/server/services/challenge.service";
import Challenge from "../src/lib/db/models/Challenge";
import User from "../src/lib/db/models/User";

async function testNonCreatorSearch() {
  await connectToDatabase();

  // Find the public challenge "10 days sprint"
  const challenge = await Challenge.findOne({ title: { $regex: /10 days sprint/i } });
  console.log("Target challenge in DB:", challenge ? {
    id: challenge._id.toString(),
    title: challenge.title,
    visibility: challenge.visibility,
    moderationStatus: challenge.moderationStatus,
    status: challenge.status,
    startDate: challenge.startDate,
    endDate: challenge.endDate,
    creatorId: challenge.creatorId.toString(),
  } : "NOT FOUND");

  if (!challenge) {
    console.log("No challenge matching '10 days sprint'");
    return;
  }

  // Pick or create Account B (non-creator)
  const creatorUser = await User.findById(challenge.creatorId);
  console.log("Creator User:", creatorUser ? {
    id: creatorUser._id.toString(),
    supabaseUserId: creatorUser.supabaseUserId,
    email: creatorUser.email,
  } : "NOT FOUND");

  const nonCreatorAuthId = "test_user_b_non_creator_uuid";
  let nonCreator = await User.findOne({ supabaseUserId: nonCreatorAuthId });
  if (!nonCreator) {
    nonCreator = await User.create({
      supabaseUserId: nonCreatorAuthId,
      clerkId: nonCreatorAuthId,
      email: "userb@example.com",
      name: "User B (Non-Creator)",
      role: "USER",
    });
  }
  console.log("Non-Creator User B:", {
    id: nonCreator._id.toString(),
    supabaseUserId: nonCreator.supabaseUserId,
    email: nonCreator.email,
  });

  // Call challengeService.getChallenges for User B with scope=community
  console.log("\n--- Testing getChallenges(User B, undefined, 'community') ---");
  const communityChallenges = await challengeService.getChallenges(
    nonCreatorAuthId,
    undefined,
    "community"
  );
  console.log(`Returned ${communityChallenges.length} challenges for scope='community':`);
  for (const c of communityChallenges) {
    console.log(`- [${c.id}] "${c.title}" (vis: ${c.visibility}, mod: ${c.moderationStatus}, status: ${c.status})`);
  }

  // Also test with scope='my'
  console.log("\n--- Testing getChallenges(User B, undefined, 'my') ---");
  const myChallenges = await challengeService.getChallenges(
    nonCreatorAuthId,
    undefined,
    "my"
  );
  console.log(`Returned ${myChallenges.length} challenges for scope='my':`);
  for (const c of myChallenges) {
    console.log(`- [${c.id}] "${c.title}"`);
  }

  // Also test status filter ACTIVE
  console.log("\n--- Testing getChallenges(User B, 'ACTIVE', 'community') ---");
  const activeCommunity = await challengeService.getChallenges(
    nonCreatorAuthId,
    "ACTIVE",
    "community"
  );
  console.log(`Returned ${activeCommunity.length} challenges for status='ACTIVE', scope='community':`);
  for (const c of activeCommunity) {
    console.log(`- [${c.id}] "${c.title}"`);
  }

  await mongoose.disconnect();
}

testNonCreatorSearch().catch(console.error);
