"use client";

import { useEffect, useState, useCallback, use } from "react";
import { useAuth, useUser } from "@/context/auth-context";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  Copy,
  Check,
  RefreshCw,
  LogOut,
  Trash2,
  Shield,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Trophy,
  Plus,
  ArrowRight,
} from "lucide-react";
import { TeamLeaderboard } from "@/components/teams/team-leaderboard";
import { api, ApiError } from "@/lib/api/client";
import { TeamDto } from "@/server/services/team.service";
import { ChallengeDto } from "@/server/services/challenge.service";
import { CreateChallengeDialog } from "@/components/challenges/create-challenge-dialog";

export default function TeamDashboardPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = use(params);
  const { getToken } = useAuth();
  const { user } = useUser();
  const router = useRouter();

  const [team, setTeam] = useState<TeamDto | null>(null);
  const [challenges, setChallenges] = useState<ChallengeDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [createChallengeOpen, setCreateChallengeOpen] = useState(false);

  const loadTeam = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.teams.getById(teamId, getToken);
      setTeam(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to load team details";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [teamId, getToken]);

  const loadTeamChallenges = useCallback(async () => {
    try {
      const list = await api.challenges.getAll(undefined, undefined, teamId, getToken);
      setChallenges(list);
    } catch {
      // team challenges fetch is secondary
    }
  }, [teamId, getToken]);

  useEffect(() => {
    loadTeam();
    loadTeamChallenges();
  }, [loadTeam, loadTeamChallenges]);

  const handleCopyInviteCode = () => {
    if (!team || !team.inviteCode) return;
    navigator.clipboard.writeText(team.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleRegenerateCode = async () => {
    if (!team) return;
    try {
      setRegenerating(true);
      const res = await api.teams.regenerateInvite(team.id, getToken);
      setTeam((prev) => (prev ? { ...prev, inviteCode: res.inviteCode } : null));
      setActionMessage("Invite code regenerated successfully!");
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to regenerate invite code");
    } finally {
      setRegenerating(false);
    }
  };

  const handleLeaveTeam = async () => {
    if (!team) return;
    if (!confirm("Are you sure you want to leave this team?")) return;

    try {
      await api.teams.leave(team.id, getToken);
      router.push("/app/teams");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to leave team");
    }
  };

  const handleRemoveMember = async (targetUserId: string, memberName: string) => {
    if (!team) return;
    if (!confirm(`Remove ${memberName} from this team?`)) return;

    try {
      await api.teams.removeMember(team.id, targetUserId, getToken);
      setTeam((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members?.filter((m) => m.userId !== targetUserId),
              memberCount: Math.max(1, prev.memberCount - 1),
            }
          : null
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to remove member");
    }
  };

  const handleToggleVisibility = async () => {
    if (!team) return;
    const newVis = team.visibility === "PUBLIC" ? "PRIVATE" : "PUBLIC";
    if (!confirm(`Change team visibility to ${newVis}?`)) return;

    try {
      setRegenerating(true);
      const updated = await api.teams.update(team.id, { visibility: newVis }, getToken);
      setTeam(updated);
      setActionMessage(`Team visibility updated to ${newVis}!`);
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update team visibility");
    } finally {
      setRegenerating(false);
    }
  };

  const handleJoinPublic = async () => {
    if (!team) return;
    try {
      setRegenerating(true);
      await api.teams.joinPublic(team.id, getToken);
      await loadTeam();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to join team");
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="max-w-5xl space-y-4">
        <Button asChild variant="ghost" size="sm" className="gap-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Link href="/app/teams">
            <ArrowLeft className="h-4 w-4" />
            Back to Teams
          </Link>
        </Button>
        <Card className="border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20 p-8 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-red-600 dark:text-red-400 mx-auto" />
          <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">Access Restricted</CardTitle>
          <CardDescription className="text-xs text-slate-600 dark:text-slate-400">
            {error || "Team not found or access denied."}
          </CardDescription>
        </Card>
      </div>
    );
  }

  const isOwner = team.myRole === "OWNER";
  const isMember = team.isMember ?? !!team.myRole;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back Button */}
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Link href="/app/teams">
            <ArrowLeft className="h-4 w-4" />
            Back to Teams
          </Link>
        </Button>
      </div>

      {actionMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Team Header Card */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {team.name}
                </h1>
                <Badge variant="outline" className="text-[10px]">
                  {team.visibility === "PUBLIC" ? "Public Team" : "Private Team"}
                </Badge>
                {isMember && (
                  <Badge variant={isOwner ? "default" : "secondary"} className="text-[10px]">
                    Role: {team.myRole}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-xl leading-relaxed">
                {team.description || "Peer accountability group."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isMember ? (
                <Button
                  size="sm"
                  onClick={handleJoinPublic}
                  disabled={regenerating}
                  className="gap-2 text-xs h-8"
                >
                  Join Team
                </Button>
              ) : (
                <>
                  {/* Invite Code Action (for private teams or members) */}
                  {team.inviteCode && (
                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-1 px-2.5 text-xs font-mono">
                      <span className="text-slate-500 dark:text-slate-400 text-[10px]">Code:</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {team.inviteCode}
                      </span>
                      <button
                        onClick={handleCopyInviteCode}
                        className="ml-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer p-0.5"
                        title="Copy Invite Code"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  )}

                  {isOwner && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleToggleVisibility}
                        disabled={regenerating}
                        className="gap-1.5 text-xs h-8"
                        title={`Make Team ${team.visibility === "PUBLIC" ? "Private" : "Public"}`}
                      >
                        Make {team.visibility === "PUBLIC" ? "Private" : "Public"}
                      </Button>

                      {team.visibility === "PRIVATE" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleRegenerateCode}
                          disabled={regenerating}
                          className="gap-1.5 text-xs h-8"
                          title="Generate a new private invite code"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? "animate-spin" : ""}`} />
                          New Code
                        </Button>
                      )}
                    </>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLeaveTeam}
                    className="gap-1.5 text-xs h-8 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Leave
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Aggregate Statistics Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-4 space-y-0.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Team Total Solved</span>
            <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
              {team.stats.totalSolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-4 space-y-0.5">
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">Easy Solved</span>
            <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {team.stats.easySolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-4 space-y-0.5">
            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">Medium Solved</span>
            <p className="text-xl font-extrabold text-amber-700 dark:text-amber-400">
              {team.stats.mediumSolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-4 space-y-0.5">
            <span className="text-[11px] text-red-700 dark:text-red-400 font-medium">Hard Solved</span>
            <p className="text-xl font-extrabold text-red-700 dark:text-red-400">
              {team.stats.hardSolved}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Team Challenges Section */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Team Challenges ({challenges.length})
            </CardTitle>
            <CardDescription className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Coding challenges created specifically for members of {team.name}.
            </CardDescription>
          </div>

          {isMember && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCreateChallengeOpen(true)}
              className="gap-1.5 text-xs h-7.5"
            >
              <Plus className="h-3.5 w-3.5" />
              New Team Challenge
            </Button>
          )}
        </CardHeader>

        <CardContent className="p-4 sm:p-5 pt-0">
          {challenges.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-100 dark:border-slate-800 space-y-2">
              <p>No active team challenges for this team yet.</p>
              {isMember && (
                <Button
                  size="sm"
                  onClick={() => setCreateChallengeOpen(true)}
                  className="text-xs h-7"
                >
                  Create Team Challenge
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {challenges.map((c) => {
                const userP = c.userParticipant;
                const pct = userP ? Math.min(100, Math.round((userP.progress / c.target) * 100)) : 0;
                return (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <Badge variant="outline" className="text-[9px] uppercase font-mono">
                          {c.type.replace("_", " ")}
                        </Badge>
                        <Badge variant={c.status === "ACTIVE" ? "default" : "secondary"} className="text-[9px]">
                          {c.status}
                        </Badge>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {c.title}
                      </h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                        {c.description || `Target: Solve ${c.target} problems.`}
                      </p>
                    </div>

                    {userP && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-medium">
                          <span className="text-slate-600 dark:text-slate-400">Your Progress</span>
                          <span className="text-slate-900 dark:text-slate-100 font-bold">
                            {userP.progress} / {c.target} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                      <span>{c.participantCount} participants</span>
                      <Button asChild variant="ghost" size="sm" className="h-6 text-[11px] gap-1 p-0 px-1 text-blue-600 hover:text-blue-700">
                        <Link href={`/app/challenges/${c.id}`}>
                          <span>View</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Team Leaderboard Section */}
      <TeamLeaderboard teamId={team.id} />

      {/* Team Members List */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            Team Members ({team.memberCount})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs min-w-[500px]">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-y border-slate-200 dark:border-slate-800 font-medium text-[11px]">
                <tr>
                  <th className="px-4 py-2.5">Member</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">LeetCode Handle</th>
                  <th className="px-4 py-2.5 text-right">Problems Solved</th>
                  {isOwner && <th className="px-4 py-2.5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {team.members?.map((member) => (
                  <tr key={member.userId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          src={member.profileImage}
                          fallback={member.name.substring(0, 2)}
                          className="h-7 w-7"
                        />
                        <Link
                          href={`/u/${member.username || member.leetcodeUsername || member.name}`}
                          className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                        >
                          {member.name}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={member.role === "OWNER" ? "default" : "outline"} className="text-[10px]">
                        {member.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">
                      {member.leetcodeUsername ? `@${member.leetcodeUsername}` : <span className="text-slate-400 italic">Not connected</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {member.problemsSolved?.total || 0}
                    </td>
                    {isOwner && (
                      <td className="px-4 py-3 text-right">
                        {member.role !== "OWNER" && (
                          <button
                            onClick={() => handleRemoveMember(member.userId, member.name)}
                            className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors p-1"
                            title="Remove member"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Create Team Challenge Dialog */}
      <CreateChallengeDialog
        open={createChallengeOpen}
        onOpenChange={setCreateChallengeOpen}
        onSuccess={(newChallenge) => {
          setChallenges((prev) => [newChallenge, ...prev]);
        }}
        defaultAudience="TEAM"
        defaultTeamId={team.id}
      />
    </div>
  );
}
