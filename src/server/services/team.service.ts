import crypto from "crypto";
import { connectToDatabase } from "@/lib/db/mongodb";
import User, { IUserDocument } from "@/lib/db/models/User";
import Team, { ITeamDocument } from "@/lib/db/models/Team";
import TeamMember, { ITeamMemberDocument } from "@/lib/db/models/TeamMember";
import LeetCodeProfile from "@/lib/db/models/LeetCodeProfile";
import { AppError } from "../middleware/error.middleware";
import { findUserByAuthId } from "../utils/auth-helpers";

export interface TeamMemberDto {
  userId: string;
  clerkUserId: string;
  name: string;
  username?: string;
  email: string;
  profileImage: string;
  leetcodeUsername: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  joinedAt: Date | string;
  problemsSolved: {
    total: number;
    easy: number;
    medium: number;
    hard: number;
  };
  ranking?: number;
}

export interface TeamDto {
  id: string;
  name: string;
  description: string;
  visibility: "PRIVATE" | "PUBLIC";
  ownerId: string;
  ownerName?: string;
  inviteCode?: string;
  memberCount: number;
  myRole?: "OWNER" | "ADMIN" | "MEMBER";
  isMember?: boolean;
  stats: {
    totalSolved: number;
    easySolved: number;
    mediumSolved: number;
    hardSolved: number;
    connectedCount: number;
  };
  members?: TeamMemberDto[];
  createdAt: Date | string;
}

export class TeamService {
  /**
   * Helper to generate a random uppercase 10-character invite code.
   */
  private generateInviteCode(): string {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "CSYNC";
    const bytes = crypto.randomBytes(5);
    for (let i = 0; i < 5; i++) {
      code += chars[bytes[i] % chars.length];
    }
    return code;
  }

  /**
   * Create a new Team (PRIVATE or PUBLIC) with authenticated user as OWNER.
   */
  public async createTeam(
    clerkUserId: string,
    data: { name: string; description?: string; visibility?: "PRIVATE" | "PUBLIC" }
  ): Promise<TeamDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const trimmedName = data.name?.trim();
    if (!trimmedName || trimmedName.length < 2) {
      throw new AppError("Team name must be at least 2 characters", 400);
    }

    const visibility = data.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE";

    // Generate unique invite code
    let inviteCode = this.generateInviteCode();
    let existing = await Team.findOne({ inviteCode });
    while (existing) {
      inviteCode = this.generateInviteCode();
      existing = await Team.findOne({ inviteCode });
    }

    // Create Team
    const team = await Team.create({
      name: trimmedName,
      description: data.description?.trim() || "",
      visibility,
      ownerId: user._id,
      inviteCode,
    });

    // Create TeamMember relationship with OWNER role
    await TeamMember.create({
      teamId: team._id,
      userId: user._id,
      role: "OWNER",
    });

    return {
      id: team._id.toString(),
      name: team.name,
      description: team.description,
      visibility: team.visibility,
      ownerId: user._id.toString(),
      ownerName: user.name,
      inviteCode: team.inviteCode,
      memberCount: 1,
      myRole: "OWNER",
      isMember: true,
      stats: {
        totalSolved: 0,
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0,
        connectedCount: 0,
      },
      createdAt: team.createdAt,
    };
  }

  /**
   * Join a private team using an invite code.
   */
  public async joinTeamByInviteCode(
    clerkUserId: string,
    inviteCode: string
  ): Promise<TeamDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const trimmedCode = inviteCode.trim().toUpperCase();
    const team = await Team.findOne({ inviteCode: trimmedCode });
    if (!team) {
      throw new AppError("Invalid invite code or team not found", 404);
    }

    // Check if user is already a member
    const existingMembership = await TeamMember.findOne({
      teamId: team._id,
      userId: user._id,
    });
    if (existingMembership) {
      throw new AppError("You are already a member of this team", 400);
    }

    // Add membership
    await TeamMember.create({
      teamId: team._id,
      userId: user._id,
      role: "MEMBER",
    });

    return this.getTeamById(clerkUserId, team._id.toString());
  }

  /**
   * Join a PUBLIC team directly without an invite code.
   */
  public async joinPublicTeam(
    clerkUserId: string,
    teamId: string
  ): Promise<TeamDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const team = await Team.findById(teamId);
    if (!team) {
      throw new AppError("Team not found", 404);
    }

    if (team.visibility !== "PUBLIC") {
      throw new AppError("Invite code is required to join a private team", 400);
    }

    const existingMembership = await TeamMember.findOne({
      teamId: team._id,
      userId: user._id,
    });
    if (existingMembership) {
      throw new AppError("You are already a member of this team", 400);
    }

    await TeamMember.create({
      teamId: team._id,
      userId: user._id,
      role: "MEMBER",
    });

    return this.getTeamById(clerkUserId, team._id.toString());
  }

  /**
   * Discover PUBLIC teams with optional text search over name and description.
   * NEVER returns PRIVATE teams.
   */
  public async getPublicTeams(
    clerkUserId?: string,
    search?: string
  ): Promise<TeamDto[]> {
    await connectToDatabase();

    const user = clerkUserId ? await findUserByAuthId(clerkUserId) : null;
    const userDbId = user?._id;

    // Strict Backend Filter: ONLY PUBLIC TEAMS
    const query: any = { visibility: "PUBLIC" };

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ name: regex }, { description: regex }];
    }

    const teams = await Team.find(query)
      .sort({ createdAt: -1 })
      .populate<{ ownerId: IUserDocument }>("ownerId");

    const result: TeamDto[] = [];

    for (const team of teams) {
      const allMembers = await TeamMember.find({ teamId: team._id });
      const isMember = userDbId
        ? allMembers.some((m) => m.userId.toString() === userDbId.toString())
        : false;
      const myMembership = userDbId
        ? allMembers.find((m) => m.userId.toString() === userDbId.toString())
        : undefined;

      const memberUserIds = allMembers.map((m) => m.userId);
      const lcProfiles = await LeetCodeProfile.find({
        userId: { $in: memberUserIds },
      });

      let totalSolved = 0;
      let easySolved = 0;
      let mediumSolved = 0;
      let hardSolved = 0;
      let connectedCount = 0;

      for (const lc of lcProfiles) {
        if (lc.problemsSolved) {
          totalSolved += lc.problemsSolved.total || 0;
          easySolved += lc.problemsSolved.easy || 0;
          mediumSolved += lc.problemsSolved.medium || 0;
          hardSolved += lc.problemsSolved.hard || 0;
          connectedCount++;
        }
      }

      const ownerName =
        team.ownerId && (team.ownerId as any).name
          ? (team.ownerId as any).name
          : "Team Owner";

      result.push({
        id: team._id.toString(),
        name: team.name,
        description: team.description,
        visibility: "PUBLIC",
        ownerId: team.ownerId ? (team.ownerId as any)._id?.toString() || team.ownerId.toString() : "",
        ownerName,
        memberCount: allMembers.length,
        myRole: myMembership?.role,
        isMember,
        stats: {
          totalSolved,
          easySolved,
          mediumSolved,
          hardSolved,
          connectedCount,
        },
        createdAt: team.createdAt,
      });
    }

    return result;
  }

  /**
   * List all teams the authenticated user belongs to.
   */
  public async getUserTeams(clerkUserId: string): Promise<TeamDto[]> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) return [];

    const memberships = await TeamMember.find({ userId: user._id });
    if (!memberships.length) return [];

    const teamIds = memberships.map((m) => m.teamId);
    const teams = await Team.find({ _id: { $in: teamIds } });

    const result: TeamDto[] = [];

    for (const team of teams) {
      const membership = memberships.find(
        (m) => m.teamId.toString() === team._id.toString()
      );
      const allMembers = await TeamMember.find({ teamId: team._id });
      const memberUserIds = allMembers.map((m) => m.userId);

      // Fetch member LeetCode profiles to aggregate stats
      const lcProfiles = await LeetCodeProfile.find({
        userId: { $in: memberUserIds },
      });

      let totalSolved = 0;
      let easySolved = 0;
      let mediumSolved = 0;
      let hardSolved = 0;
      let connectedCount = 0;

      for (const lc of lcProfiles) {
        if (lc.problemsSolved) {
          totalSolved += lc.problemsSolved.total || 0;
          easySolved += lc.problemsSolved.easy || 0;
          mediumSolved += lc.problemsSolved.medium || 0;
          hardSolved += lc.problemsSolved.hard || 0;
          connectedCount++;
        }
      }

      result.push({
        id: team._id.toString(),
        name: team.name,
        description: team.description,
        visibility: team.visibility,
        ownerId: team.ownerId.toString(),
        inviteCode: team.inviteCode,
        memberCount: allMembers.length,
        myRole: membership?.role || "MEMBER",
        isMember: true,
        stats: {
          totalSolved,
          easySolved,
          mediumSolved,
          hardSolved,
          connectedCount,
        },
        createdAt: team.createdAt,
      });
    }

    return result;
  }

  /**
   * Get team details by ID (allows non-members for PUBLIC teams).
   */
  public async getTeamById(
    clerkUserId: string,
    teamId: string
  ): Promise<TeamDto> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const team = await Team.findById(teamId);
    if (!team) {
      throw new AppError("Team not found", 404);
    }

    const requesterMembership = await TeamMember.findOne({
      teamId: team._id,
      userId: user._id,
    });

    if (!requesterMembership && team.visibility !== "PUBLIC") {
      throw new AppError("Access denied: You are not a member of this private team", 403);
    }

    // Fetch all members of the team with User information
    const teamMembers = await TeamMember.find({ teamId: team._id }).populate<{
      userId: IUserDocument;
    }>("userId");

    const memberUserIds = teamMembers
      .map((m) => m.userId?._id)
      .filter(Boolean);

    // Fetch associated LeetCode profiles
    const lcProfiles = await LeetCodeProfile.find({
      userId: { $in: memberUserIds },
    });

    let totalSolved = 0;
    let easySolved = 0;
    let mediumSolved = 0;
    let hardSolved = 0;
    let connectedCount = 0;

    const formattedMembers: TeamMemberDto[] = teamMembers
      .filter((tm) => tm.userId)
      .map((tm) => {
        const u = tm.userId;
        const lc = lcProfiles.find(
          (p) => p.userId.toString() === u._id.toString()
        );

        if (lc?.problemsSolved) {
          totalSolved += lc.problemsSolved.total || 0;
          easySolved += lc.problemsSolved.easy || 0;
          mediumSolved += lc.problemsSolved.medium || 0;
          hardSolved += lc.problemsSolved.hard || 0;
          connectedCount++;
        }

        return {
          userId: u._id.toString(),
          clerkUserId: u.supabaseUserId || u.clerkId || u._id.toString(),
          name: u.name,
          username: u.username || u.leetcodeUsername || lc?.username || u.name,
          email: u.email,
          profileImage: u.profileImage || "",
          leetcodeUsername: u.leetcodeUsername || lc?.username || "",
          role: tm.role,
          joinedAt: tm.joinedAt,
          problemsSolved: lc?.problemsSolved || {
            total: 0,
            easy: 0,
            medium: 0,
            hard: 0,
          },
          ranking: lc?.ranking || 0,
        };
      });

    return {
      id: team._id.toString(),
      name: team.name,
      description: team.description,
      visibility: team.visibility,
      ownerId: team.ownerId.toString(),
      inviteCode: requesterMembership ? team.inviteCode : undefined,
      memberCount: formattedMembers.length,
      myRole: requesterMembership?.role,
      isMember: !!requesterMembership,
      stats: {
        totalSolved,
        easySolved,
        mediumSolved,
        hardSolved,
        connectedCount,
      },
      members: formattedMembers,
      createdAt: team.createdAt,
    };
  }

  /**
   * Leave team handler.
   */
  public async leaveTeam(clerkUserId: string, teamId: string): Promise<boolean> {
    await connectToDatabase();

    const user = await findUserByAuthId(clerkUserId);
    if (!user) throw new AppError("User not found", 404);

    const team = await Team.findById(teamId);
    if (!team) throw new AppError("Team not found", 404);

    const membership = await TeamMember.findOne({
      teamId: team._id,
      userId: user._id,
    });
    if (!membership) {
      throw new AppError("You are not a member of this team", 400);
    }

    if (membership.role === "OWNER") {
      const memberCount = await TeamMember.countDocuments({ teamId: team._id });
      if (memberCount > 1) {
        throw new AppError(
          "As team owner, you cannot leave while other members remain. Please transfer ownership or remove members first.",
          400
        );
      }
      // Sole member leaving -> delete team
      await TeamMember.deleteOne({ _id: membership._id });
      await Team.deleteOne({ _id: team._id });
      return true;
    }

    await TeamMember.deleteOne({ _id: membership._id });
    return true;
  }

  /**
   * Remove member handler (Owner only).
   */
  public async removeMember(
    clerkUserId: string,
    teamId: string,
    targetUserId: string
  ): Promise<boolean> {
    await connectToDatabase();

    const requester = await findUserByAuthId(clerkUserId);
    if (!requester) throw new AppError("User not found", 404);

    const team = await Team.findById(teamId);
    if (!team) throw new AppError("Team not found", 404);

    const requesterMember = await TeamMember.findOne({
      teamId: team._id,
      userId: requester._id,
    });
    if (!requesterMember || requesterMember.role !== "OWNER") {
      throw new AppError("Only team owners can remove members", 403);
    }

    if (requester._id.toString() === targetUserId) {
      throw new AppError("Owner cannot remove themselves using this option", 400);
    }

    await TeamMember.deleteOne({ teamId: team._id, userId: targetUserId });
    return true;
  }

  /**
   * Update team info and visibility (Owner only).
   */
  public async updateTeam(
    clerkUserId: string,
    teamId: string,
    data: { name?: string; description?: string; visibility?: "PRIVATE" | "PUBLIC" }
  ): Promise<TeamDto> {
    await connectToDatabase();

    const requester = await findUserByAuthId(clerkUserId);
    if (!requester) throw new AppError("User not found", 404);

    const team = await Team.findById(teamId);
    if (!team) throw new AppError("Team not found", 404);

    const requesterMember = await TeamMember.findOne({
      teamId: team._id,
      userId: requester._id,
    });
    if (!requesterMember || requesterMember.role !== "OWNER") {
      throw new AppError("Only team owners can edit team settings", 403);
    }

    if (data.name) team.name = data.name.trim();
    if (data.description !== undefined) team.description = data.description.trim();
    if (data.visibility) team.visibility = data.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE";

    await team.save();
    return this.getTeamById(clerkUserId, teamId);
  }

  /**
   * Regenerate invite code (Owner only).
   */
  public async regenerateInviteCode(
    clerkUserId: string,
    teamId: string
  ): Promise<{ inviteCode: string }> {
    await connectToDatabase();

    const requester = await findUserByAuthId(clerkUserId);
    if (!requester) throw new AppError("User not found", 404);

    const team = await Team.findById(teamId);
    if (!team) throw new AppError("Team not found", 404);

    const requesterMember = await TeamMember.findOne({
      teamId: team._id,
      userId: requester._id,
    });
    if (!requesterMember || requesterMember.role !== "OWNER") {
      throw new AppError("Only team owners can regenerate invite codes", 403);
    }

    let newCode = this.generateInviteCode();
    let existing = await Team.findOne({ inviteCode: newCode });
    while (existing) {
      newCode = this.generateInviteCode();
      existing = await Team.findOne({ inviteCode: newCode });
    }

    team.inviteCode = newCode;
    await team.save();

    return { inviteCode: newCode };
  }
}

export const teamService = new TeamService();
