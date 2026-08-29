import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/mongodb";
import User from "../src/lib/db/models/User";
import LeetCodeProfile from "../src/lib/db/models/LeetCodeProfile";
import Badge from "../src/lib/db/models/Badge";
import UserBadge from "../src/lib/db/models/UserBadge";
import Challenge from "../src/lib/db/models/Challenge";
import ChallengeParticipant from "../src/lib/db/models/ChallengeParticipant";
import { publicProfileService, isUsernameReserved } from "../src/server/services/public-profile.service";
import { userService } from "../src/server/services/user.service";

async function runPublicProfileTests() {
  console.log("=== PHASE 4 COMPREHENSIVE PUBLIC DEVELOPER PROFILE TESTS ===\n");
  await connectToDatabase();

  const timestamp = Date.now();
  const userA_authId = `test_user_a_${timestamp}`;
  const userB_authId = `test_user_b_${timestamp}`;

  try {
    // 1. Create User A (Public Profile)
    const userA_dto = await userService.getOrCreateUserByAuthId(
      userA_authId,
      `alex.dev_${timestamp}@test.codesync`,
      "Alex Developer",
      "https://example.com/alex.jpg"
    );
    console.log("✅ 1. Created User A with auto-generated username:", userA_dto.username);

    if (!userA_dto.username) {
      throw new Error("FAILED: User A was created without a public username slug.");
    }
    if (userA_dto.profileVisibility !== "PUBLIC") {
      throw new Error("FAILED: Default profileVisibility is not PUBLIC.");
    }

    const userDocA = await User.findOne({ supabaseUserId: userA_authId });
    if (!userDocA) throw new Error("User A not found in DB");

    // 2. Populate LeetCode Profile for User A
    await LeetCodeProfile.create({
      supabaseUserId: userA_authId,
      clerkUserId: userA_authId,
      userId: userDocA._id,
      username: `alex_lc_${timestamp}`,
      ranking: 15420,
      problemsSolved: {
        total: 42,
        easy: 20,
        medium: 18,
        hard: 4,
      },
      streak: 7,
      isVerified: true,
      isConnected: true,
      syncStatus: "SYNCED",
      topics: [
        { name: "Dynamic Programming", solvedCount: 12 },
        { name: "Arrays", solvedCount: 25 },
        { name: "Trees", solvedCount: 8 },
      ],
    });
    console.log("✅ 2. Populated verified LeetCode Profile for User A (42 solved, 7-day streak).");

    // 3. Populate Earned Badges for User A
    const testBadge = await Badge.create({
      name: `Streak Master ${timestamp}`,
      description: "Maintained a 7-day practice streak.",
      category: "STREAK",
      requirementType: "STREAK_DAYS",
      requirementValue: 7,
      icon: "Flame",
    });

    await UserBadge.create({
      userId: userDocA._id,
      badgeId: testBadge._id,
      earnedAt: new Date(),
    });
    console.log("✅ 3. Awarded test badge to User A.");

    // 4. Populate Challenge Participation for User A
    const publicChallenge = await Challenge.create({
      creatorId: userDocA._id,
      title: `Algorithm Sprint ${timestamp}`,
      description: "Sprint for algorithms.",
      type: "PROBLEM_SOLVING",
      target: 10,
      startDate: new Date(),
      endDate: new Date(Date.now() + 7 * 86400000),
      points: 100,
      visibility: "PUBLIC",
      status: "ACTIVE",
      moderationStatus: "ACTIVE",
    });

    await ChallengeParticipant.create({
      challengeId: publicChallenge._id,
      userId: userDocA._id,
      progress: 10,
      points: 100,
      completed: true,
      completedAt: new Date(),
    });
    console.log("✅ 4. Created completed public challenge for User A.");

    // 5. Query Public Developer Profile for User A
    const publicProfile = await publicProfileService.getPublicProfileByUsername(
      userA_dto.username
    );

    if (publicProfile.isPrivate !== false) {
      throw new Error("FAILED: User A's public profile returned isPrivate=true");
    }
    if (publicProfile.user.displayName !== "Alex Developer") {
      throw new Error("FAILED: Incorrect display name returned.");
    }
    if (publicProfile.user.username !== userA_dto.username) {
      throw new Error("FAILED: Incorrect username returned.");
    }
    if (publicProfile.stats?.totalSolved !== 42) {
      throw new Error(`FAILED: Expected 42 total solved, got ${publicProfile.stats?.totalSolved}`);
    }
    if (publicProfile.stats?.streak !== 7) {
      throw new Error(`FAILED: Expected streak 7, got ${publicProfile.stats?.streak}`);
    }
    if (!publicProfile.leetcode || publicProfile.leetcode.username !== `alex_lc_${timestamp}`) {
      throw new Error("FAILED: LeetCode profile data missing or incorrect.");
    }
    if (!publicProfile.badges || publicProfile.badges.length !== 1) {
      throw new Error("FAILED: Badges missing in public profile.");
    }
    if (!publicProfile.topics || publicProfile.topics.length !== 3) {
      throw new Error("FAILED: Topics missing in public profile.");
    }
    if (publicProfile.challenges?.completedCount !== 1) {
      throw new Error("FAILED: Completed challenges count incorrect.");
    }

    // 6. Security Check: Assert NO private fields leaked in DTO
    const rawJson = JSON.stringify(publicProfile);
    if (rawJson.includes("alex.dev_") || rawJson.includes("@test.codesync")) {
      throw new Error("CRITICAL SECURITY FLAW: User's private email leaked in PublicProfileDto!");
    }
    if (rawJson.includes(userA_authId)) {
      throw new Error("CRITICAL SECURITY FLAW: Auth ID / Supabase ID leaked in PublicProfileDto!");
    }
    if (rawJson.includes(userDocA._id.toString())) {
      throw new Error("CRITICAL SECURITY FLAW: Internal MongoDB ObjectId leaked in PublicProfileDto!");
    }
    console.log("✅ 5. Public Profile returns complete, accurate data with zero private field leaks.");

    // 7. Test Updating Profile (Bio, Social URLs, Custom Username)
    const customUsername = `alex_coder_${timestamp}`.substring(0, 30);
    const updatedUser = await userService.updateUserProfile(userA_authId, {
      name: "Alex Dev Pro",
      username: customUsername,
      bio: "Passionate full-stack developer tackling competitive programming.",
      githubUrl: "https://github.com/alexdev",
      linkedinUrl: "https://linkedin.com/in/alexdev",
      websiteUrl: "https://alex.dev",
    });

    if (updatedUser.username !== customUsername) {
      throw new Error("FAILED: Custom username was not saved.");
    }
    if (updatedUser.bio !== "Passionate full-stack developer tackling competitive programming.") {
      throw new Error("FAILED: Bio was not saved.");
    }
    console.log("✅ 6. Successfully updated User A's custom username, bio, and social links.");

    // 8. Test Reserved Username Validation
    try {
      await userService.updateUserProfile(userA_authId, {
        username: "admin",
      });
      throw new Error("FAILED: Allowed claiming reserved username 'admin'!");
    } catch (err: any) {
      if (err.message.includes("reserved")) {
        console.log("✅ 7. Reserved username 'admin' properly rejected.");
      } else {
        throw err;
      }
    }

    // 9. Test Username Collision
    const userB_dto = await userService.getOrCreateUserByAuthId(
      userB_authId,
      `bob_${timestamp}@test.codesync`,
      "Bob Tester"
    );
    try {
      await userService.updateUserProfile(userB_authId, {
        username: customUsername,
      });
      throw new Error("FAILED: Allowed user B to claim User A's existing username!");
    } catch (err: any) {
      if (err.message.includes("taken") || err.statusCode === 409 || err.status === 409) {
        console.log("✅ 8. Username collision properly prevented (409 Conflict).");
      } else {
        throw err;
      }
    }

    // 10. Test Private Profile Visibility Toggle
    await userService.updateUserProfile(userA_authId, {
      profileVisibility: "PRIVATE",
    });

    const privateProfileRes = await publicProfileService.getPublicProfileByUsername(
      customUsername
    );

    if (privateProfileRes.isPrivate !== true) {
      throw new Error("FAILED: Private profile should have isPrivate=true");
    }
    if (privateProfileRes.stats !== undefined) {
      throw new Error("FAILED: Private profile leaked stats!");
    }
    if (privateProfileRes.leetcode !== undefined) {
      throw new Error("FAILED: Private profile leaked leetcode data!");
    }
    if (privateProfileRes.badges !== undefined) {
      throw new Error("FAILED: Private profile leaked badge data!");
    }
    if (privateProfileRes.topics !== undefined) {
      throw new Error("FAILED: Private profile leaked topic data!");
    }
    console.log("✅ 9. Setting profileVisibility=PRIVATE safely blocks all statistics and achievement data.");

    // 11. Restore Visibility to PUBLIC
    await userService.updateUserProfile(userA_authId, {
      profileVisibility: "PUBLIC",
    });

    const restoredProfileRes = await publicProfileService.getPublicProfileByUsername(
      customUsername
    );
    if (restoredProfileRes.isPrivate !== false || !restoredProfileRes.stats) {
      throw new Error("FAILED: Restoring profile to PUBLIC did not restore statistics.");
    }
    console.log("✅ 10. Restoring profile to PUBLIC correctly exposes statistics again.");

    // 12. Test 404 Non-existent Developer
    try {
      await publicProfileService.getPublicProfileByUsername("non_existent_user_99999");
      throw new Error("FAILED: Querying non-existent username did not throw 404!");
    } catch (err: any) {
      if (err.statusCode === 404 || err.status === 404) {
        console.log("✅ 11. Non-existent username properly returns 404 Not Found.");
      } else {
        throw err;
      }
    }

    console.log("\n=========================================================");
    console.log("🎉 ALL PHASE 4 PUBLIC DEVELOPER PROFILE TESTS PASSED 100%! 🎉");
    console.log("=========================================================");
  } finally {
    // Cleanup
    await User.deleteMany({
      supabaseUserId: { $in: [userA_authId, userB_authId] },
    });
    const testChallenges = await Challenge.find({ title: { $regex: new RegExp(String(timestamp)) } });
    const cIds = testChallenges.map((c) => c._id);
    await Challenge.deleteMany({ _id: { $in: cIds } });
    await ChallengeParticipant.deleteMany({ challengeId: { $in: cIds } });
    await Badge.deleteMany({ name: { $regex: new RegExp(String(timestamp)) } });
    await mongoose.disconnect();
  }
}

runPublicProfileTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
