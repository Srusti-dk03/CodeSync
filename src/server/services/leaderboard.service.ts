import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import LeetCodeProfile from "@/lib/db/models/LeetCodeProfile";
import Verification from "@/lib/db/models/Verification";
import MasterySnapshot from "@/lib/db/models/MasterySnapshot";
import TeamMember from "@/lib/db/models/TeamMember";
import Team from "@/lib/db/models/Team";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";

export interface LeaderboardEntryDto {
  rank: number;
  userId: string;
  clerkUserId: string;
  name: string;
  username?: string;
  profileImage: string;
  leetcodeUsername: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  streak: number;
  understandingScore: number;
  masteryScore: number;
  globalRanking: number;
  lastSynced?: Date | string;
}

export interface LeaderboardResponseDto {
  metric: string;
  page: number;
  limit: number;
  total: number;
  entries: LeaderboardEntryDto[];
}

export class LeaderboardService {
  /**
   * Get global user leaderboard ranked by chosen metric.
   */
  public async getGlobalLeaderboard(
    metric: string = "problemsSolved",
    page: number = 1,
    limit: number = 50
  ): Promise<LeaderboardResponseDto> {
    await connectToDatabase();

    const validPage = Math.max(1, page);
    const validLimit = Math.min(100, Math.max(1, limit));

    // Fetch verified profiles with solved problems
    const profiles = await LeetCodeProfile.find({
      isVerified: true,
      "problemsSolved.total": { $gt: 0 },
    }).populate<{ userId: IUserDocument }>("userId");

    // Filter out dangling profiles whose user record no longer exists
    const validProfiles = profiles.filter((p) => p.userId && (p.userId as any)._id);
    const totalProfiles = validProfiles.length;

    // Load verifications and mastery snapshots for enriched metric calculation
    const userIds = validProfiles.map((p) => (p.userId as any)._id).filter(Boolean);
    const verifications = await Verification.find({
      userId: { $in: userIds },
      verificationStatus: "COMPLETED",
    });
    const snapshots = await MasterySnapshot.find({
      userId: { $in: userIds },
    }).sort({ createdAt: -1 });

    const entries: LeaderboardEntryDto[] = validProfiles.map((p) => {
      const u = p.userId as any;
      const uid = u._id.toString();

      // User's completed checks average score
      const userChecks = verifications.filter((v) => v.userId.toString() === uid);
      const avgUnderstanding =
        userChecks.length > 0
          ? Math.round(
              userChecks.reduce((acc, v) => acc + (v.understandingScore || 0), 0) / userChecks.length
            )
          : 0;

      // User's latest mastery snapshot
      const userSnapshot = snapshots.find((s) => s.userId.toString() === uid);

      return {
        rank: 0,
        userId: uid,
        clerkUserId: u?.supabaseUserId || u?.clerkId || p.supabaseUserId || p.clerkUserId || uid,
        name: u ? u.name : p.username,
        username: u?.username || p.username,
        profileImage: u ? u.profileImage || "" : "",
        leetcodeUsername: p.username,
        totalSolved: p.problemsSolved?.total || 0,
        easySolved: p.problemsSolved?.easy || 0,
        mediumSolved: p.problemsSolved?.medium || 0,
        hardSolved: p.problemsSolved?.hard || 0,
        streak: p.streak || 0,
        understandingScore: avgUnderstanding,
        masteryScore: userSnapshot?.score || 0,
        globalRanking: p.ranking || 0,
        lastSynced: p.lastSynced,
      };
    });

    // Sort entries deterministically in memory based on requested metric
    entries.sort((a, b) => {
      if (metric === "easy") {
        if (b.easySolved !== a.easySolved) return b.easySolved - a.easySolved;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "medium") {
        if (b.mediumSolved !== a.mediumSolved) return b.mediumSolved - a.mediumSolved;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "hard") {
        if (b.hardSolved !== a.hardSolved) return b.hardSolved - a.hardSolved;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "streak") {
        if (b.streak !== a.streak) return b.streak - a.streak;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "understanding") {
        if (b.understandingScore !== a.understandingScore)
          return b.understandingScore - a.understandingScore;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "mastery") {
        if (b.masteryScore !== a.masteryScore) return b.masteryScore - a.masteryScore;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "ranking") {
        const rankA = a.globalRanking && a.globalRanking > 0 ? a.globalRanking : Number.MAX_SAFE_INTEGER;
        const rankB = b.globalRanking && b.globalRanking > 0 ? b.globalRanking : Number.MAX_SAFE_INTEGER;
        if (rankA !== rankB) return rankA - rankB;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else {
        // Default / totalSolved: totalSolved DESC -> easy -> medium -> hard
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
        if (b.easySolved !== a.easySolved) return b.easySolved - a.easySolved;
        if (b.mediumSolved !== a.mediumSolved) return b.mediumSolved - a.mediumSolved;
        if (b.hardSolved !== a.hardSolved) return b.hardSolved - a.hardSolved;
      }

      return a.name.localeCompare(b.name);
    });

    // Paginate and rank
    const paginatedEntries = entries.slice((validPage - 1) * validLimit, validPage * validLimit);
    paginatedEntries.forEach((e, idx) => {
      e.rank = (validPage - 1) * validLimit + idx + 1;
    });

    return {
      metric,
      page: validPage,
      limit: validLimit,
      total: totalProfiles,
      entries: paginatedEntries,
    };
  }

  /**
   * Get team leaderboard for members of a private team.
   */
  public async getTeamLeaderboard(
    clerkUserId: string,
    teamId: string,
    metric: string = "problemsSolved"
  ): Promise<LeaderboardEntryDto[]> {
    await connectToDatabase();

    const requester = await findUserByAuthId(clerkUserId);
    if (!requester) throw new AppError("User not found", 404);

    const team = await Team.findById(teamId);
    if (!team) throw new AppError("Team not found", 404);

    const requesterMember = await TeamMember.findOne({
      teamId: team._id,
      userId: requester._id,
    });
    if (!requesterMember) {
      throw new AppError("Access denied: You are not a member of this private team", 403);
    }

    const teamMembers = await TeamMember.find({ teamId: team._id }).populate<{
      userId: IUserDocument;
    }>("userId");

    const memberUserIds = teamMembers.map((m) => m.userId?._id).filter(Boolean);

    const profiles = await LeetCodeProfile.find({
      userId: { $in: memberUserIds },
    });
    const verifications = await Verification.find({
      userId: { $in: memberUserIds },
      verificationStatus: "COMPLETED",
    });
    const snapshots = await MasterySnapshot.find({
      userId: { $in: memberUserIds },
    }).sort({ createdAt: -1 });

    const entries: LeaderboardEntryDto[] = teamMembers
      .filter((tm) => tm.userId)
      .map((tm) => {
        const u = tm.userId;
        const uid = u._id.toString();
        const p = profiles.find((lc) => lc.userId.toString() === uid);

        const userChecks = verifications.filter((v) => v.userId.toString() === uid);
        const avgUnderstanding =
          userChecks.length > 0
            ? Math.round(
                userChecks.reduce((acc, v) => acc + (v.understandingScore || 0), 0) /
                  userChecks.length
              )
            : 0;

        const userSnapshot = snapshots.find((s) => s.userId.toString() === uid);

        return {
          rank: 0,
          userId: uid,
          clerkUserId: u.supabaseUserId || u.clerkId || uid,
          name: u.name,
          username: u.username || u.leetcodeUsername || p?.username,
          profileImage: u.profileImage || "",
          leetcodeUsername: u.leetcodeUsername || p?.username || "Not Connected",
          totalSolved: p?.problemsSolved?.total || 0,
          easySolved: p?.problemsSolved?.easy || 0,
          mediumSolved: p?.problemsSolved?.medium || 0,
          hardSolved: p?.problemsSolved?.hard || 0,
          streak: p?.streak || 0,
          understandingScore: avgUnderstanding,
          masteryScore: userSnapshot?.score || 0,
          globalRanking: p?.ranking || 0,
          lastSynced: p?.lastSynced,
        };
      });

    entries.sort((a, b) => {
      if (metric === "easy") {
        if (b.easySolved !== a.easySolved) return b.easySolved - a.easySolved;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "medium") {
        if (b.mediumSolved !== a.mediumSolved) return b.mediumSolved - a.mediumSolved;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "hard") {
        if (b.hardSolved !== a.hardSolved) return b.hardSolved - a.hardSolved;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "streak") {
        if (b.streak !== a.streak) return b.streak - a.streak;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "understanding") {
        if (b.understandingScore !== a.understandingScore)
          return b.understandingScore - a.understandingScore;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "mastery") {
        if (b.masteryScore !== a.masteryScore) return b.masteryScore - a.masteryScore;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else if (metric === "ranking") {
        const rankA = a.globalRanking && a.globalRanking > 0 ? a.globalRanking : Number.MAX_SAFE_INTEGER;
        const rankB = b.globalRanking && b.globalRanking > 0 ? b.globalRanking : Number.MAX_SAFE_INTEGER;
        if (rankA !== rankB) return rankA - rankB;
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      } else {
        // Default / totalSolved: totalSolved DESC -> easy -> medium -> hard
        if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
        if (b.easySolved !== a.easySolved) return b.easySolved - a.easySolved;
        if (b.mediumSolved !== a.mediumSolved) return b.mediumSolved - a.mediumSolved;
        if (b.hardSolved !== a.hardSolved) return b.hardSolved - a.hardSolved;
      }

      return a.name.localeCompare(b.name);
    });

    entries.forEach((e, idx) => {
      e.rank = idx + 1;
    });

    return entries;
  }
}

export const leaderboardService = new LeaderboardService();
