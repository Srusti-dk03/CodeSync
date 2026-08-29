import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import { connectToDatabase } from "../src/lib/db/mongodb";
import User from "../src/lib/db/models/User";
import LeetCodeProfile from "../src/lib/db/models/LeetCodeProfile";
import Challenge from "../src/lib/db/models/Challenge";
import ChallengeParticipant from "../src/lib/db/models/ChallengeParticipant";
import ChallengeReport from "../src/lib/db/models/ChallengeReport";
import MasterySnapshot from "../src/lib/db/models/MasterySnapshot";

import { userService } from "../src/server/services/user.service";
import { publicProfileService } from "../src/server/services/public-profile.service";
import { challengeService } from "../src/server/services/challenge.service";
import { moderationService } from "../src/server/services/moderation.service";
import { leaderboardService } from "../src/server/services/leaderboard.service";

async function runPhase5E2ETest() {
  console.log("=== STARTING PHASE 5 COMPREHENSIVE END-TO-END SYSTEM TEST ===");
  await connectToDatabase();

  const timestamp = Date.now();
  const authIdA = `auth_test_creator_${timestamp}`;
  const authIdB = `auth_test_member_${timestamp}`;
  const authIdAdmin = `auth_test_admin_${timestamp}`;

  const usernameA = `creator_${timestamp}`;
  const usernameB = `member_${timestamp}`;

  try {
    // -------------------------------------------------------------
    // STEP 1: Provision Account A (Creator) & Account B (Community User) & Admin
    // -------------------------------------------------------------
    console.log("\n[1] Provisioning test users...");
    const userA = await userService.getOrCreateUserByAuthId(
      authIdA,
      `creator_${timestamp}@example.com`,
      "Alice Creator"
    );
    await User.findByIdAndUpdate(userA.id, {
      username: usernameA,
      profileVisibility: "PUBLIC",
      bio: "Full-stack developer preparing for coding interviews.",
      githubUrl: "https://github.com/alice-creator",
      linkedinUrl: "https://linkedin.com/in/alice-creator",
    });

    const userB = await userService.getOrCreateUserByAuthId(
      authIdB,
      `member_${timestamp}@example.com`,
      "Bob Solver"
    );
    await User.findByIdAndUpdate(userB.id, {
      username: usernameB,
      profileVisibility: "PUBLIC",
      bio: "Algorithm enthusiast.",
    });

    const userAdmin = await userService.getOrCreateUserByAuthId(
      authIdAdmin,
      `admin_${timestamp}@codesync.internal`,
      "Admin Chief"
    );
    await User.findByIdAndUpdate(userAdmin.id, { role: "ADMIN" });

    console.log(`✓ User A created: ${userA.name} (@${usernameA}, ID: ${userA.id})`);
    console.log(`✓ User B created: ${userB.name} (@${usernameB}, ID: ${userB.id})`);
    console.log(`✓ Admin created: ${userAdmin.name} (Role: ADMIN)`);

    // -------------------------------------------------------------
    // STEP 2: LeetCode Profiles & Stats Provisioning
    // -------------------------------------------------------------
    console.log("\n[2] Setting up LeetCode Profiles & Activity...");
    await LeetCodeProfile.create({
      userId: userA.id,
      supabaseUserId: authIdA,
      clerkUserId: authIdA,
      username: `lc_alice_${timestamp}`,
      isVerified: true,
      problemsSolved: { total: 42, easy: 20, medium: 18, hard: 4 },
      ranking: 15400,
      streak: 7,
      lastSynced: new Date(),
    });

    await LeetCodeProfile.create({
      userId: userB.id,
      supabaseUserId: authIdB,
      clerkUserId: authIdB,
      username: `lc_bob_${timestamp}`,
      isVerified: true,
      problemsSolved: { total: 25, easy: 15, medium: 8, hard: 2 },
      ranking: 42000,
      streak: 3,
      lastSynced: new Date(),
    });

    // Add Mastery Snapshots
    await MasterySnapshot.create({
      userId: userA.id,
      score: 78,
      understandingScore: 80,
      verificationScore: 80,
      difficultyScore: 75,
      consistencyScore: 80,
      challengeScore: 75,
    });

    console.log("✓ LeetCode profiles and mastery snapshots created for both users.");

    // -------------------------------------------------------------
    // STEP 3: Challenge Creation & Visibility Isolation
    // -------------------------------------------------------------
    console.log("\n[3] Testing Challenge Creation & Audience Isolation...");

    // 3a. Personal Challenge (Creator A only)
    const personalChallenge = await challengeService.createChallenge(authIdA, {
      title: `Personal 5-Day Sprint ${timestamp}`,
      description: "My private daily habit sprint.",
      type: "STREAK",
      target: 5,
      startDate: new Date(Date.now() - 86400000).toISOString(),
      endDate: new Date(Date.now() + 86400000 * 7).toISOString(),
      visibility: "PERSONAL",
      points: 100,
    });
    console.log(`✓ Personal challenge created (ID: ${personalChallenge.id})`);

    // Verify Bob CANNOT view Alice's personal challenge
    let bobPersonalAccessBlocked = false;
    try {
      await challengeService.getChallengeById(authIdB, personalChallenge.id);
    } catch (err: any) {
      if (err.statusCode === 403 || err.statusCode === 404 || err.message?.includes("Access denied")) {
        bobPersonalAccessBlocked = true;
      }
    }
    if (!bobPersonalAccessBlocked) {
      throw new Error("SECURITY FAILURE: User B was able to access User A's personal challenge!");
    }
    console.log("✓ Security Check Passed: User B cannot access User A's private personal challenge.");

    // 3b. Public Challenge
    const publicChallenge = await challengeService.createChallenge(authIdA, {
      title: `100 Days Array Mastery ${timestamp}`,
      description: "A community challenge to conquer array manipulation questions.",
      type: "TOPIC",
      topic: "Array",
      target: 10,
      startDate: new Date(Date.now() - 86400000).toISOString(),
      endDate: new Date(Date.now() + 86400000 * 14).toISOString(),
      visibility: "PUBLIC",
      points: 250,
    });
    console.log(`✓ Public challenge created: "${publicChallenge.title}" (ID: ${publicChallenge.id})`);

    // -------------------------------------------------------------
    // STEP 4: Public Challenge Discovery & Search for Non-Creator
    // -------------------------------------------------------------
    console.log("\n[4] Testing Non-Creator Discovery & Search for Public Challenge...");
    const communityChallenges = await challengeService.getChallenges(
      authIdB,
      undefined,
      "community",
      undefined,
      `Array Mastery ${timestamp}`
    );

    const foundPublic = communityChallenges.find((c) => c.id === publicChallenge.id);
    if (!foundPublic) {
      throw new Error("DISCOVERY FAILURE: User B could not find User A's public challenge via search!");
    }
    console.log(`✓ User B successfully discovered public challenge: "${foundPublic.title}" (Creator: ${foundPublic.creatorName})`);

    // -------------------------------------------------------------
    // STEP 5: Join Challenge & Progress Evaluation
    // -------------------------------------------------------------
    console.log("\n[5] User B joining public challenge...");
    const joinResult = await challengeService.joinChallenge(authIdB, publicChallenge.id);
    if (!joinResult || joinResult.id !== publicChallenge.id) {
      throw new Error("JOIN FAILURE: User B failed to join the public challenge.");
    }
    console.log("✓ User B successfully joined public challenge.");

    const challengeDetail = await challengeService.getChallengeById(authIdB, publicChallenge.id);
    const participantB = challengeDetail.participants?.find((p) => p.userId === userB.id);
    if (!participantB) {
      throw new Error("PARTICIPANT LIST FAILURE: User B not listed in challenge participants.");
    }
    console.log(`✓ Participant leaderboard verified (Participants: ${challengeDetail.participantCount}, Rank: ${participantB.rank})`);

    // -------------------------------------------------------------
    // STEP 6: Public Challenge Reporting & Moderation Flow
    // -------------------------------------------------------------
    console.log("\n[6] Testing Challenge Reporting & Admin Moderation Flow...");
    const reportResult = await moderationService.reportChallenge(authIdB, publicChallenge.id, {
      reason: "SPAM",
      description: "Automated test report to verify moderation pipeline.",
    });
    console.log(`✓ Challenge reported by User B (Success: ${reportResult.success}, Message: "${reportResult.message}")`);

    // Verify Admin sees report in open queue
    const pendingReportsResult = await moderationService.getReports(authIdAdmin, "OPEN");
    const pendingReports = pendingReportsResult.reports;
    const adminReport = pendingReports.find((r) => r.challengeId === publicChallenge.id);
    if (!adminReport) {
      throw new Error("MODERATION QUEUE FAILURE: Admin could not find the reported challenge in OPEN queue.");
    }
    console.log(`✓ Admin retrieved open report (Total open: ${pendingReports.length})`);

    // Admin moderates challenge (DISMISS)
    await moderationService.moderateChallenge(authIdAdmin, publicChallenge.id, {
      action: "DISMISS",
      moderatorNote: "Verified legitimate test challenge. Report dismissed.",
    });
    console.log("✓ Admin resolved moderation report.");

    // -------------------------------------------------------------
    // STEP 7: Public Developer Profiles (/u/:username)
    // -------------------------------------------------------------
    console.log("\n[7] Testing Public Developer Profiles (/u/:username)...");

    // 7a. View User A's profile as anonymous / User B
    const profileA = await publicProfileService.getPublicProfileByUsername(usernameA);
    if (!profileA || profileA.isPrivate || !profileA.stats) {
      throw new Error(`PUBLIC PROFILE FAILURE: Could not retrieve public profile for @${usernameA}`);
    }
    console.log(`✓ Retrieved public profile for @${usernameA}:`);
    console.log(`   - Name: ${profileA.user.displayName}`);
    console.log(`   - Solved: ${profileA.stats.totalSolved} (Easy: ${profileA.stats.easySolved}, Med: ${profileA.stats.mediumSolved})`);
    console.log(`   - Bio: ${profileA.user.bio}`);

    // Verify security: No private fields
    const rawA = profileA.user as any;
    if (rawA.email || rawA.supabaseUserId || rawA.clerkId || rawA.authId) {
      throw new Error("SECURITY FAILURE: Sensitive private user fields leaked in public profile DTO!");
    }
    console.log("✓ Security Check Passed: No sensitive auth IDs or emails exposed in Public Profile DTO.");

    // 7b. Privacy Toggle: User A switches to PRIVATE
    await User.findByIdAndUpdate(userA.id, { profileVisibility: "PRIVATE" });
    const profileAPrivate = await publicProfileService.getPublicProfileByUsername(usernameA);
    if (!profileAPrivate || !profileAPrivate.isPrivate || profileAPrivate.stats !== undefined) {
      throw new Error("PRIVACY TOGGLE FAILURE: Profile did not reflect PRIVATE status when toggled.");
    }
    console.log("✓ Privacy Toggle Check Passed: Profile status correctly returns PRIVATE when user disables public profile.");

    // Switch back to PUBLIC
    await User.findByIdAndUpdate(userA.id, { profileVisibility: "PUBLIC" });

    // -------------------------------------------------------------
    // STEP 8: Leaderboard & Discover Integration
    // -------------------------------------------------------------
    console.log("\n[8] Testing Leaderboard & Discover Developer Data...");
    const globalLeaderboard = await leaderboardService.getGlobalLeaderboard("problemsSolved", 1, 20);
    const entryA = globalLeaderboard.entries.find((e) => e.userId === userA.id);
    const entryB = globalLeaderboard.entries.find((e) => e.userId === userB.id);

    if (!entryA || !entryB) {
      throw new Error("LEADERBOARD FAILURE: Provisioned users not present on global leaderboard.");
    }
    if (!entryA.username || entryA.username !== usernameA) {
      throw new Error(`LEADERBOARD USERNAME FAILURE: Entry for User A missing canonical username (expected: ${usernameA}, got: ${entryA.username})`);
    }
    console.log(`✓ Global Leaderboard verified: User A rank #${entryA.rank} (@${entryA.username}), User B rank #${entryB.rank} (@${entryB.username})`);

    // -------------------------------------------------------------
    // CLEANUP
    // -------------------------------------------------------------
    console.log("\n[9] Cleaning up test data...");
    await ChallengeParticipant.deleteMany({ challengeId: { $in: [personalChallenge.id, publicChallenge.id] } });
    await ChallengeReport.deleteMany({ challengeId: publicChallenge.id });
    await Challenge.deleteMany({ _id: { $in: [personalChallenge.id, publicChallenge.id] } });
    await LeetCodeProfile.deleteMany({ userId: { $in: [userA.id, userB.id] } });
    await MasterySnapshot.deleteMany({ userId: { $in: [userA.id, userB.id] } });
    await User.deleteMany({ _id: { $in: [userA.id, userB.id, userAdmin.id] } });
    console.log("✓ Test artifacts cleaned up successfully.");

    console.log("\n========================================================");
    console.log("🎉 ALL PHASE 5 END-TO-END INTEGRATION TESTS PASSED (100%)");
    console.log("========================================================\n");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ PHASE 5 TEST FAILED:", error);
    process.exit(1);
  }
}

runPhase5E2ETest();
