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
import Notification from "../src/lib/db/models/Notification";
import { challengeService } from "../src/server/services/challenge.service";
import { moderationService } from "../src/server/services/moderation.service";

async function runTests() {
  console.log("=== PHASE 3 MODERATION & SAFETY INTEGRATION TESTS ===");
  await connectToDatabase();

  const timestamp = Date.now();
  const creatorAuthId = `test_creator_${timestamp}`;
  const reporter1AuthId = `test_reporter1_${timestamp}`;
  const reporter2AuthId = `test_reporter2_${timestamp}`;
  const reporter3AuthId = `test_reporter3_${timestamp}`;
  const adminAuthId = `test_admin_${timestamp}`;
  const normalUserAuthId = `test_normal_${timestamp}`;

  try {
    // Setup test users
    const creator = await User.create({
      supabaseUserId: creatorAuthId,
      clerkId: creatorAuthId,
      email: `creator_${timestamp}@test.codesync`,
      name: "Challenge Creator",
      role: "USER",
    });

    const reporter1 = await User.create({
      supabaseUserId: reporter1AuthId,
      clerkId: reporter1AuthId,
      email: `reporter1_${timestamp}@test.codesync`,
      name: "Reporter One",
      role: "USER",
    });

    const reporter2 = await User.create({
      supabaseUserId: reporter2AuthId,
      clerkId: reporter2AuthId,
      email: `reporter2_${timestamp}@test.codesync`,
      name: "Reporter Two",
      role: "USER",
    });

    const reporter3 = await User.create({
      supabaseUserId: reporter3AuthId,
      clerkId: reporter3AuthId,
      email: `reporter3_${timestamp}@test.codesync`,
      name: "Reporter Three",
      role: "USER",
    });

    const admin = await User.create({
      supabaseUserId: adminAuthId,
      clerkId: adminAuthId,
      email: `admin_${timestamp}@test.codesync`,
      name: "Platform Admin",
      role: "ADMIN",
    });

    const normalUser = await User.create({
      supabaseUserId: normalUserAuthId,
      clerkId: normalUserAuthId,
      email: `normal_${timestamp}@test.codesync`,
      name: "Normal User",
      role: "USER",
    });

    console.log("✅ Test users created successfully.");

    // Test 1: User creates public challenge
    const createdChallenge = await challengeService.createChallenge(creatorAuthId, {
      title: `7-Day Algorithms Sprint ${timestamp}`,
      description: "Solve algorithms daily to build consistency.",
      type: "PROBLEM_SOLVING",
      target: 7,
      targetMode: "PROBLEMS",
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      points: 150,
      visibility: "PUBLIC",
    });
    console.log("✅ Test 1: Public challenge created with ID:", createdChallenge.id);

    // Test 2: Challenge appears in Discover (community scope)
    const communityChallenges = await challengeService.getChallenges(
      normalUserAuthId,
      undefined,
      "community"
    );
    const inCommunity = communityChallenges.some((c) => c.id === createdChallenge.id);
    if (!inCommunity) throw new Error("Test 2 Failed: Challenge not found in community discover.");
    console.log("✅ Test 2: Challenge appears in Discover.");

    // Test 3: Another user reports it
    const reportRes1 = await moderationService.reportChallenge(reporter1AuthId, createdChallenge.id, {
      reason: "SPAM",
      description: "Testing report flow.",
    });
    if (!reportRes1.success) throw new Error("Test 3 Failed: Report submission failed.");
    console.log("✅ Test 3: Report submitted successfully by Reporter 1.");

    // Test 4: Duplicate report from same user is prevented
    let duplicatePrevented = false;
    try {
      await moderationService.reportChallenge(reporter1AuthId, createdChallenge.id, {
        reason: "SPAM",
        description: "Duplicate attempt",
      });
    } catch (err: any) {
      if (err.message.includes("already reported")) {
        duplicatePrevented = true;
      }
    }
    if (!duplicatePrevented) throw new Error("Test 4 Failed: Duplicate report was not prevented.");
    console.log("✅ Test 4: Duplicate report properly prevented.");

    // Test 5: Report is visible in admin dashboard
    const adminReports = await moderationService.getReports(adminAuthId, "OPEN");
    const foundReport = adminReports.reports.find((r) => r.challengeId === createdChallenge.id);
    if (!foundReport) throw new Error("Test 5 Failed: Report not found in admin reports.");
    console.log("✅ Test 5: Report visible in admin dashboard.");

    // Test 6: Non-admin cannot access moderation API
    let forbiddenCaught = false;
    try {
      await moderationService.getReports(normalUserAuthId, "OPEN");
    } catch (err: any) {
      if (err.statusCode === 403 || err.message.includes("Forbidden") || err.message.includes("privileges")) {
        forbiddenCaught = true;
      }
    }
    if (!forbiddenCaught) throw new Error("Test 6 Failed: Non-admin was able to access moderation service.");
    console.log("✅ Test 6: Non-admin access rejected with 403 Forbidden.");

    // Test 7: Admin can open report details
    const reportDetail = await moderationService.getReportById(adminAuthId, foundReport.id);
    if (!reportDetail || reportDetail.challengeTitle !== createdChallenge.title) {
      throw new Error("Test 7 Failed: Could not inspect report details.");
    }
    console.log("✅ Test 7: Admin inspected report details successfully.");

    // Test 8: Multiple reports trigger automatic FLAGGED state (threshold = 3)
    await moderationService.reportChallenge(reporter2AuthId, createdChallenge.id, {
      reason: "MISLEADING",
      description: "Second report",
    });
    await moderationService.reportChallenge(reporter3AuthId, createdChallenge.id, {
      reason: "SPAM",
      description: "Third report triggering flag",
    });

    const flaggedDoc = await Challenge.findById(createdChallenge.id);
    if (flaggedDoc?.moderationStatus !== "FLAGGED") {
      throw new Error(`Test 8 Failed: Expected FLAGGED, got ${flaggedDoc?.moderationStatus}`);
    }
    console.log("✅ Test 8: 3 Reports triggered automatic FLAGGED moderation status.");

    // Verify creator received notification
    const creatorNotifs = await Notification.find({ userId: creator._id });
    const flagNotif = creatorNotifs.find((n) => n.message.includes("flagged for moderator review"));
    if (!flagNotif) throw new Error("Test 8 Failed: Creator did not receive notification on flag.");
    console.log("✅ Test 8b: Creator received notification on automatic flagging.");

    // Test 9: Admin can hide challenge
    await moderationService.moderateChallenge(adminAuthId, createdChallenge.id, {
      action: "HIDE",
      moderatorNote: "Temporarily hidden for review",
    });
    const hiddenDoc = await Challenge.findById(createdChallenge.id);
    if (hiddenDoc?.moderationStatus !== "HIDDEN") {
      throw new Error("Test 9 Failed: Challenge not hidden.");
    }
    console.log("✅ Test 9: Admin successfully hid the challenge.");

    // Test 10: Hidden challenge disappears from public discovery
    const communityAfterHide = await challengeService.getChallenges(
      normalUserAuthId,
      undefined,
      "community"
    );
    const inCommunityAfterHide = communityAfterHide.some((c) => c.id === createdChallenge.id);
    if (inCommunityAfterHide) throw new Error("Test 10 Failed: Hidden challenge still in public discover.");
    console.log("✅ Test 10: Hidden challenge disappears from public discovery.");

    // Test 11: Admin can restore hidden challenge
    await moderationService.moderateChallenge(adminAuthId, createdChallenge.id, {
      action: "RESTORE",
      moderatorNote: "Verified and restored",
    });
    const restoredDoc = await Challenge.findById(createdChallenge.id);
    if (restoredDoc?.moderationStatus !== "ACTIVE") {
      throw new Error("Test 11 Failed: Challenge not restored to ACTIVE.");
    }
    console.log("✅ Test 11: Admin successfully restored hidden challenge.");

    // Test 12: Restored challenge reappears in public discovery
    const communityAfterRestore = await challengeService.getChallenges(
      normalUserAuthId,
      undefined,
      "community"
    );
    const inCommunityAfterRestore = communityAfterRestore.some((c) => c.id === createdChallenge.id);
    if (!inCommunityAfterRestore) throw new Error("Test 12 Failed: Restored challenge not in community discover.");
    console.log("✅ Test 12: Restored challenge reappears in public discovery.");

    // Test 13: Admin can remove challenge
    await moderationService.moderateChallenge(adminAuthId, createdChallenge.id, {
      action: "REMOVE",
      moderatorNote: "Violation confirmed - removed",
    });
    const removedDoc = await Challenge.findById(createdChallenge.id);
    if (removedDoc?.moderationStatus !== "REMOVED") {
      throw new Error("Test 13 Failed: Challenge not marked REMOVED.");
    }
    console.log("✅ Test 13: Admin successfully removed challenge.");

    // Test 14: Removed challenge cannot be joined
    let joinPrevented = false;
    try {
      await challengeService.joinChallenge(normalUserAuthId, createdChallenge.id);
    } catch (err: any) {
      if (err.statusCode === 403 || err.message.includes("no longer available to join")) {
        joinPrevented = true;
      }
    }
    if (!joinPrevented) throw new Error("Test 14 Failed: User was able to join a REMOVED challenge.");
    console.log("✅ Test 14: Removed challenge cannot be joined.");

    // Test 15: Removed challenge cannot be edited by creator
    let editPrevented = false;
    try {
      await challengeService.updateChallenge(creatorAuthId, createdChallenge.id, {
        title: "Trying to edit removed",
      });
    } catch (err: any) {
      if (err.statusCode === 403 || err.message.includes("removed by platform moderation")) {
        editPrevented = true;
      }
    }
    if (!editPrevented) throw new Error("Test 15 Failed: Creator was able to edit a REMOVED challenge.");
    console.log("✅ Test 15: Creator cannot edit a REMOVED challenge.");

    // Test 16: Existing participant history is preserved
    const creatorParticipations = await ChallengeParticipant.find({ challengeId: createdChallenge.id });
    if (creatorParticipations.length === 0) {
      throw new Error("Test 16 Failed: Participant data was deleted on challenge removal.");
    }
    console.log("✅ Test 16: Participant history preserved on challenge removal.");

    // Test 17: Personal challenge cannot be reported as public
    const personalChallenge = await challengeService.createChallenge(creatorAuthId, {
      title: "Private Goal",
      type: "PROBLEM_SOLVING",
      target: 5,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      visibility: "PERSONAL",
    });

    let personalReportPrevented = false;
    try {
      await moderationService.reportChallenge(reporter1AuthId, personalChallenge.id, {
        reason: "SPAM",
      });
    } catch (err: any) {
      if (err.message.includes("Only public")) {
        personalReportPrevented = true;
      }
    }
    if (!personalReportPrevented) throw new Error("Test 17 Failed: Personal challenge was reportable.");
    console.log("✅ Test 17: Personal challenge reporting properly rejected.");

    // Test 18: Admin stats reflect current system status
    const stats = await moderationService.getModerationStats(adminAuthId);
    console.log("✅ Test 18: Moderation stats returned:", stats);

    console.log("\n==========================================");
    console.log("🎉 ALL INTEGRATION TESTS PASSED 100%! 🎉");
    console.log("==========================================");
  } finally {
    // Cleanup test data
    await User.deleteMany({
      supabaseUserId: {
        $in: [creatorAuthId, reporter1AuthId, reporter2AuthId, reporter3AuthId, adminAuthId, normalUserAuthId],
      },
    });
    const testChallenges = await Challenge.find({ creatorId: { $exists: true } });
    const challengeIds = testChallenges.filter(c => c.title.includes(String(timestamp))).map(c => c._id);
    await Challenge.deleteMany({ _id: { $in: challengeIds } });
    await ChallengeParticipant.deleteMany({ challengeId: { $in: challengeIds } });
    await ChallengeReport.deleteMany({ challengeId: { $in: challengeIds } });
    await Notification.deleteMany({ metadata: { challengeId: { $in: challengeIds.map(String) } } });
    await mongoose.disconnect();
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
