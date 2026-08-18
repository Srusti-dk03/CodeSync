"use client";

import { useEffect, useState, useCallback, use } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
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
} from "lucide-react";
import { TeamLeaderboard } from "@/components/teams/team-leaderboard";
import { api, ApiError } from "@/lib/api/client";
import { TeamDto } from "@/server/services/team.service";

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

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

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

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
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href="/app/teams">
            <ArrowLeft className="h-4 w-4" />
            Back to Teams
          </Link>
        </Button>
        <Card className="border-red-200 dark:border-red-900/50 bg-red-50/20 dark:bg-red-950/10 p-8 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
          <CardTitle className="text-base font-bold">Access Restricted</CardTitle>
          <CardDescription className="text-xs text-neutral-600 dark:text-neutral-400">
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
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href="/app/teams">
            <ArrowLeft className="h-4 w-4" />
            Back to Teams
          </Link>
        </Button>
      </div>

      {actionMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/20 p-3 text-xs text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Team Header Card */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                  {team.name}
                </h2>
                <Badge variant="outline" className="text-[10px]">
                  {team.visibility === "PUBLIC" ? "Public Team" : "Private Team"}
                </Badge>
                {isMember && (
                  <Badge variant={isOwner ? "default" : "secondary"} className="text-[10px]">
                    Your Role: {team.myRole}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-xl">
                {team.description || "Peer accountability group."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isMember ? (
                <Button
                  size="sm"
                  onClick={handleJoinPublic}
                  disabled={regenerating}
                  className="gap-2"
                >
                  Join Team
                </Button>
              ) : (
                <>
                  {/* Invite Code Action (for private teams or members) */}
                  {team.inviteCode && (
                    <div className="flex items-center gap-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 p-1 px-2 text-xs font-mono">
                      <span className="text-neutral-400 text-[10px]">Code:</span>
                      <span className="font-bold text-neutral-900 dark:text-neutral-100">
                        {team.inviteCode}
                      </span>
                      <button
                        onClick={handleCopyInviteCode}
                        className="ml-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                        title="Copy Invite Code"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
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
                        className="gap-1.5 text-xs cursor-pointer"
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
                          className="gap-1.5 text-xs"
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
                    className="gap-1.5 text-xs text-neutral-500 hover:text-red-600"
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
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-neutral-400">Team Total Solved</span>
            <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              {team.stats.totalSolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-emerald-600 font-medium">Easy Solved</span>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {team.stats.easySolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-amber-600 font-medium">Medium Solved</span>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {team.stats.mediumSolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-red-600 font-medium">Hard Solved</span>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
              {team.stats.hardSolved}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Team Leaderboard Section */}
      <TeamLeaderboard teamId={team.id} />

      {/* Team Members List */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Users className="h-4 w-4 text-neutral-500" />
            Team Members ({team.memberCount})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 dark:bg-neutral-900 text-neutral-500 border-y border-neutral-200 dark:border-neutral-800 font-medium">
                <tr>
                  <th className="px-4 py-2.5">Member</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">LeetCode Handle</th>
                  <th className="px-4 py-2.5 text-right">Problems Solved</th>
                  {isOwner && <th className="px-4 py-2.5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {team.members?.map((member) => (
                  <tr key={member.userId} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={member.profileImage}
                          fallback={member.name.substring(0, 2)}
                          className="h-7 w-7"
                        />
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">
                          {member.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={member.role === "OWNER" ? "default" : "outline"} className="text-[10px]">
                        {member.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-neutral-600 dark:text-neutral-400">
                      {member.leetcodeUsername ? `@${member.leetcodeUsername}` : <span className="text-neutral-400 italic">Not connected</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-neutral-900 dark:text-neutral-100">
                      {member.problemsSolved?.total || 0}
                    </td>
                    {isOwner && (
                      <td className="px-4 py-3 text-right">
                        {member.role !== "OWNER" && (
                          <button
                            onClick={() => handleRemoveMember(member.userId, member.name)}
                            className="text-neutral-400 hover:text-red-600 transition-colors p-1"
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
    </div>
  );
}
