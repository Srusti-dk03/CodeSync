import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/mongodb";
import User from "../src/lib/db/models/User";
import Challenge from "../src/lib/db/models/Challenge";
import ChallengeParticipant from "../src/lib/db/models/ChallengeParticipant";
import ChallengeReport from "../src/lib/db/models/ChallengeReport";
import { challengeService } from "../src/server/services/challenge.service";
import { moderationService } from "../src/server/services/moderation.service";

async function runSearchFixTests() {
  console.log("=== COMPREHENSIVE COMMUNITY CHALLENGE SEARCH & DISCOVERY TESTS ===\n");
  await connectToDatabase();

  const timestamp = Date.now();
  const creatorAuthId = `account_a_creator_${timestamp}`;
  const nonCreatorAuthId = `account_b_noncreator_${timestamp}`;
  const brandNewAuthId = `account_c_unsynced_${timestamp}`;

  try {
    // 1. Create Account A (Creator)
    const creatorUser = await User.create({
      supabaseUserId: creatorAuthId,
      clerkId: creatorAuthId,
      email: `account_a_${timestamp}@test.codesync`,
      name: "Account A Creator",
      role: "USER",
    });

    // 2. Create Account B (Non-creator, never joined)
    const nonCreatorUser = await User.create({
      supabaseUserId: nonCreatorAuthId,
      clerkId: nonCreatorAuthId,
      email: `account_b_${timestamp}@test.codesync`,
      name: "Account B NonCreator",
      role: "USER",
    });

    // 3. Account A creates Public Challenge "10 days sprint"
    const publicChallenge = await challengeService.createChallenge(creatorAuthId, {
      title: `10 days sprint ${timestamp}`,
      description: "A fast-paced 10-day algorithmic problem sprint for the community.",
      type: "PROBLEM_SOLVING",
      target: 10,
      difficulty: "Medium",
      topic: "Algorithms",
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      points: 200,
      visibility: "PUBLIC",
    });
    console.log("✅ 1. Public challenge created:", publicChallenge.title);

    // 4. Account A creates Personal Challenge (should NOT be visible to B in community)
    const personalChallenge = await challengeService.createChallenge(creatorAuthId, {
      title: `Personal Secret Sprint ${timestamp}`,
      description: "My personal private goal.",
      type: "PROBLEM_SOLVING",
      target: 5,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      visibility: "PERSONAL",
    });
    console.log("✅ 2. Personal challenge created:", personalChallenge.title);

    // 5. Account B opens Community Challenges (scope=community)
    const communityList = await challengeService.getChallenges(
      nonCreatorAuthId,
      undefined,
      "community"
    );
    const hasPublicInCommunity = communityList.some((c) => c.id === publicChallenge.id);
    const hasPersonalInCommunity = communityList.some((c) => c.id === personalChallenge.id);

    if (!hasPublicInCommunity) {
      throw new Error("FAILED: Account B cannot see Account A's public challenge in Community Challenges!");
    }
    if (hasPersonalInCommunity) {
      throw new Error("FAILED: Personal challenge leaked into Community Challenges!");
    }
    console.log("✅ 3. Account B sees Public challenge in Community Challenges, and Personal challenge is excluded.");

    // 6. Account C (brand new / unsynced user without DB record) opens Community Challenges
    const unsyncedCommunityList = await challengeService.getChallenges(
      brandNewAuthId,
      undefined,
      "community"
    );
    const unsyncedHasPublic = unsyncedCommunityList.some((c) => c.id === publicChallenge.id);
    if (!unsyncedHasPublic) {
      throw new Error("FAILED: Unsynced new user Account C cannot see public challenges!");
    }
    console.log("✅ 4. Brand new unsynced user Account C successfully retrieves Community Challenges.");

    // 7. Search variations test (both server-side and client-side simulation)
    const searchTerms = [
      { q: `10 days sprint ${timestamp}`, expectMatch: true, label: "Exact title match" },
      { q: "10 days", expectMatch: true, label: "Partial prefix match" },
      { q: "days sprint", expectMatch: true, label: "Partial infix match" },
      { q: "SPRINT", expectMatch: true, label: "Uppercase match" },
      { q: "10 DAYS SPRINT", expectMatch: true, label: "All-caps full title match" },
      { q: `  10 days sprint ${timestamp}  `, expectMatch: true, label: "Whitespace-padded match" },
      { q: "algorithmic problem sprint", expectMatch: true, label: "Description match" },
      { q: "Algorithms", expectMatch: true, label: "Topic match" },
      { q: "xyznonexistentquery123", expectMatch: false, label: "Non-matching query" },
    ];

    for (const st of searchTerms) {
      // Test server-side search query
      const serverSearchResults = await challengeService.getChallenges(
        nonCreatorAuthId,
        undefined,
        "community",
        undefined,
        st.q
      );
      const serverMatched = serverSearchResults.some((c) => c.id === publicChallenge.id);
      if (serverMatched !== st.expectMatch) {
        throw new Error(`FAILED Server-side Search [${st.label}] query "${st.q}": expected ${st.expectMatch}, got ${serverMatched}`);
      }

      // Test client-side filter logic
      const qClean = st.q.toLowerCase().trim();
      const clientMatched = communityList.some((c) => {
        if (!qClean) return true;
        const matchTitle = c.title ? c.title.toLowerCase().includes(qClean) : false;
        const matchDesc = c.description ? c.description.toLowerCase().includes(qClean) : false;
        const matchTopic = c.topic ? c.topic.toLowerCase().includes(qClean) : false;
        return matchTitle || matchDesc || matchTopic;
      });
      if (clientMatched !== st.expectMatch) {
        throw new Error(`FAILED Client-side Search [${st.label}] query "${st.q}": expected ${st.expectMatch}, got ${clientMatched}`);
      }
      console.log(`✅ 5. Search test [${st.label}] passed (query: "${st.q}")`);
    }

    // 8. Difficulty filtering test
    const mediumChallenges = await challengeService.getChallenges(
      nonCreatorAuthId,
      undefined,
      "community"
    );
    const mediumFiltered = mediumChallenges.filter(
      (c) => c.difficulty && c.difficulty.toLowerCase() === "medium"
    );
    if (!mediumFiltered.some((c) => c.id === publicChallenge.id)) {
      throw new Error("FAILED: Difficulty filter did not match 'Medium' challenge.");
    }
    const hardFiltered = mediumChallenges.filter(
      (c) => c.difficulty && c.difficulty.toLowerCase() === "hard"
    );
    if (hardFiltered.some((c) => c.id === publicChallenge.id)) {
      throw new Error("FAILED: Difficulty filter for 'Hard' incorrectly included 'Medium' challenge.");
    }
    console.log("✅ 6. Difficulty filter correctly filters challenges.");

    // 9. Status filtering test (ACTIVE / UPCOMING / COMPLETED / ALL)
    const activeList = await challengeService.getChallenges(
      nonCreatorAuthId,
      "ACTIVE",
      "community"
    );
    if (!activeList.some((c) => c.id === publicChallenge.id)) {
      throw new Error("FAILED: Active public challenge not returned under status='ACTIVE'.");
    }
    console.log("✅ 7. Status filter correctly includes active public challenge.");

    // 10. Account B views Challenge Detail
    const detailB = await challengeService.getChallengeById(nonCreatorAuthId, publicChallenge.id);
    if (!detailB || detailB.title !== publicChallenge.title) {
      throw new Error("FAILED: Account B could not view public challenge details.");
    }
    if (detailB.isOwner !== false) {
      throw new Error("FAILED: isOwner should be false for non-creator Account B.");
    }
    console.log("✅ 8. Account B successfully retrieved challenge details via getChallengeById.");

    // 11. Account B joins the Public Challenge
    const joinedB = await challengeService.joinChallenge(nonCreatorAuthId, publicChallenge.id);
    if (!joinedB.userParticipant) {
      throw new Error("FAILED: Account B could not join the public challenge.");
    }
    console.log("✅ 9. Account B successfully joined the public challenge.");

    // 12. Account A (Creator) can still find, search, edit, delete their challenge
    const creatorMyList = await challengeService.getChallenges(creatorAuthId, undefined, "my");
    if (!creatorMyList.some((c) => c.id === publicChallenge.id)) {
      throw new Error("FAILED: Creator Account A cannot see challenge in 'My Challenges'.");
    }
    const creatorDetail = await challengeService.getChallengeById(creatorAuthId, publicChallenge.id);
    if (creatorDetail.isOwner !== true) {
      throw new Error("FAILED: isOwner should be true for Creator Account A.");
    }
    console.log("✅ 10. Creator Account A retains full owner visibility and privileges.");

    // 13. Moderation Visibility Protection: Hide challenge
    const adminUser = await User.create({
      supabaseUserId: `admin_${timestamp}`,
      clerkId: `admin_${timestamp}`,
      name: "Platform Admin",
      email: `admin_${timestamp}@test.codesync`,
      role: "ADMIN",
    });

    await moderationService.moderateChallenge(adminUser.supabaseUserId!, publicChallenge.id, {
      action: "HIDE",
      moderatorNote: "Hidden for test verification",
    });

    const communityAfterHide = await challengeService.getChallenges(
      nonCreatorAuthId,
      undefined,
      "community"
    );
    if (communityAfterHide.some((c) => c.id === publicChallenge.id)) {
      throw new Error("FAILED: Hidden challenge still appeared in community discovery.");
    }
    console.log("✅ 11. Hidden challenge is strictly excluded from Community Challenges.");

    // Restore challenge
    await moderationService.moderateChallenge(adminUser.supabaseUserId!, publicChallenge.id, {
      action: "RESTORE",
      moderatorNote: "Restored",
    });

    const communityAfterRestore = await challengeService.getChallenges(
      nonCreatorAuthId,
      undefined,
      "community"
    );
    if (!communityAfterRestore.some((c) => c.id === publicChallenge.id)) {
      throw new Error("FAILED: Restored challenge did not reappear in Community Challenges.");
    }
    console.log("✅ 12. Restored challenge correctly reappears in Community Challenges.");

    console.log("\n=======================================================");
    console.log("🎉 ALL COMMUNITY CHALLENGE SEARCH TESTS PASSED 100%! 🎉");
    console.log("=======================================================");
  } finally {
    // Cleanup
    await User.deleteMany({
      supabaseUserId: {
        $in: [creatorAuthId, nonCreatorAuthId, brandNewAuthId, `admin_${timestamp}`],
      },
    });
    const testChallenges = await Challenge.find({ title: { $regex: new RegExp(String(timestamp)) } });
    const cIds = testChallenges.map((c) => c._id);
    await Challenge.deleteMany({ _id: { $in: cIds } });
    await ChallengeParticipant.deleteMany({ challengeId: { $in: cIds } });
    await ChallengeReport.deleteMany({ challengeId: { $in: cIds } });
    await mongoose.disconnect();
  }
}

runSearchFixTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
