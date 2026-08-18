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
  Trophy,
  ArrowLeft,
  Calendar,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  LogOut,
  Target,
  Pencil,
  Trash2,
} from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { ChallengeDto } from "@/server/services/challenge.service";
import { CreateChallengeDialog } from "@/components/challenges/create-challenge-dialog";

export default function ChallengeDetailPage({
  params,
}: {
  params: Promise<{ challengeId: string }>;
}) {
  const { challengeId } = use(params);
  const { getToken } = useAuth();
  const { user } = useUser();
  const router = useRouter();

  const [challenge, setChallenge] = useState<ChallengeDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const loadChallenge = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.challenges.getById(challengeId, getToken);
      setChallenge(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to load challenge details";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [challengeId, getToken]);

  useEffect(() => {
    loadChallenge();
  }, [loadChallenge]);

  const handleJoin = async () => {
    try {
      setActionLoading(true);
      const updated = await api.challenges.join(challengeId, getToken);
      setChallenge(updated);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to join challenge");
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeave = async () => {
    if (!confirm("Are you sure you want to leave this challenge?")) return;
    try {
      setActionLoading(true);
      await api.challenges.leave(challengeId, getToken);
      await loadChallenge();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to leave challenge");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!challenge) return;
    if (!confirm(`Delete Challenge?\n\nAre you sure you want to delete "${challenge.title}"?\nThis action cannot be undone.`)) {
      return;
    }
    try {
      setActionLoading(true);
      await api.challenges.delete(challengeId, getToken);
      router.push("/app/challenges");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete challenge");
      setActionLoading(false);
    }
  };

  const handleEditSuccess = (updated: ChallengeDto) => {
    setChallenge(updated);
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !challenge) {
    return (
      <div className="max-w-5xl space-y-4">
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href="/app/challenges">
            <ArrowLeft className="h-4 w-4" />
            Back to Challenges
          </Link>
        </Button>
        <Card className="border-red-200 dark:border-red-900/50 bg-red-50/20 dark:bg-red-950/10 p-8 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
          <CardTitle className="text-base font-bold">Challenge Not Found</CardTitle>
          <CardDescription className="text-xs text-neutral-600 dark:text-neutral-400">
            {error || "The requested challenge does not exist or access is restricted."}
          </CardDescription>
        </Card>
      </div>
    );
  }

  const userP = challenge.userParticipant;
  const pct = userP ? Math.min(100, Math.round((userP.progress / challenge.target) * 100)) : 0;
  const startDateStr = new Date(challenge.startDate).toLocaleDateString();
  const endDateStr = new Date(challenge.endDate).toLocaleDateString();

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back Link */}
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href="/app/challenges">
            <ArrowLeft className="h-4 w-4" />
            Back to Challenges
          </Link>
        </Button>
      </div>

      {/* Header Card */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] uppercase font-mono">
                  {challenge.type.replace("_", " ")}
                </Badge>
                <Badge variant={challenge.status === "ACTIVE" ? "default" : "secondary"} className="text-[10px]">
                  {challenge.status}
                </Badge>
                <Badge variant="accent" className="text-[10px]">
                  {challenge.points} Max Points
                </Badge>
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                {challenge.title}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xl">
                {challenge.description || "Structured coding challenge."}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="shrink-0 flex items-center gap-2">
              {(challenge.isOwner || user?.id === challenge.creatorId) && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditOpen(true)}
                    disabled={actionLoading}
                    className="gap-1.5 text-xs cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDelete}
                    disabled={actionLoading}
                    className="gap-1.5 text-xs text-red-600 hover:text-red-700 border-red-200 dark:border-red-900/50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </>
              )}

              {!userP ? (
                <Button
                  size="sm"
                  onClick={handleJoin}
                  disabled={actionLoading}
                  className="gap-2"
                >
                  {actionLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trophy className="h-4 w-4" />
                  )}
                  Join Challenge
                </Button>
              ) : userP.completed ? (
                <Badge variant="accent" className="gap-1.5 py-1.5 px-3 text-xs font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Completed Challenge
                </Badge>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLeave}
                  disabled={actionLoading}
                  className="gap-2 text-neutral-500 hover:text-red-600"
                >
                  <LogOut className="h-4 w-4" />
                  Leave Challenge
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Progress & Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* User Progress Widget */}
        <Card className="md:col-span-2 border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center justify-between">
              <span>Your Challenge Progress</span>
              {userP && (
                <span className="text-xs font-bold text-neutral-500">
                  {userP.points} / {challenge.points} Points Earned
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {userP ? (
              <div className="space-y-3">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-neutral-600 dark:text-neutral-400">Target Progress</span>
                  <span className="text-neutral-900 dark:text-neutral-100 font-bold">
                    {userP.progress} / {challenge.target} ({pct}%)
                  </span>
                </div>
                <div className="h-3 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-neutral-500">
                  Progress updates automatically when your LeetCode data is synchronized.
                </p>
              </div>
            ) : (
              <div className="text-center py-4 space-y-3">
                <p className="text-xs text-neutral-500">
                  You have not joined this challenge yet. Join now to start tracking progress!
                </p>
                <Button size="sm" onClick={handleJoin} disabled={actionLoading}>
                  Join Challenge Now
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Rules Summary Card */}
        <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Target className="h-4 w-4 text-neutral-500" />
              Challenge Rules
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <span className="text-neutral-400">Target Count:</span>
              <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                {challenge.target} {challenge.targetMode === "DAYS" ? "days" : "problems"}
              </span>
            </div>
            {challenge.difficulty && (
              <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
                <span className="text-neutral-400">Difficulty:</span>
                <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                  {challenge.difficulty}
                </span>
              </div>
            )}
            {challenge.topic && (
              <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
                <span className="text-neutral-400">Topic:</span>
                <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                  {challenge.topic}
                </span>
              </div>
            )}
            <div className="flex justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
              <span className="text-neutral-400">Timeframe:</span>
              <span className="font-mono text-[11px] text-neutral-700 dark:text-neutral-300">
                {startDateStr} - {endDateStr}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Participants & Leaderboard */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Users className="h-4 w-4 text-neutral-500" />
            Participant Leaderboard ({challenge.participantCount})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!challenge.participants?.length ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              No participants yet. Be the first to join!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 dark:bg-neutral-900 text-neutral-500 border-y border-neutral-200 dark:border-neutral-800 font-medium">
                  <tr>
                    <th className="px-4 py-2.5 w-12 text-center">Rank</th>
                    <th className="px-4 py-2.5">Participant</th>
                    <th className="px-4 py-2.5 text-right">Progress</th>
                    <th className="px-4 py-2.5 text-right">Points Earned</th>
                    <th className="px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {challenge.participants.map((p) => {
                    const isCurrentUser = user?.id === p.userId;
                    return (
                      <tr
                        key={p.userId}
                        className={`transition-colors ${
                          isCurrentUser
                            ? "bg-neutral-100/70 dark:bg-neutral-800/60 font-semibold"
                            : "hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50"
                        }`}
                      >
                        <td className="px-4 py-3 text-center font-mono">
                          {p.rank}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={p.profileImage}
                              fallback={p.name.substring(0, 2)}
                              className="h-7 w-7"
                            />
                            <span className="font-medium text-neutral-900 dark:text-neutral-100">
                              {p.name}
                              {isCurrentUser && (
                                <Badge variant="outline" className="ml-2 text-[9px] py-0">
                                  You
                                </Badge>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-medium">
                          {p.progress} / {challenge.target}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-neutral-900 dark:text-neutral-100">
                          {p.points}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {p.completed ? (
                            <Badge variant="accent" className="text-[10px]">
                              Completed
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px]">
                              In Progress
                            </Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <CreateChallengeDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        onSuccess={handleEditSuccess}
        initialChallenge={challenge}
      />
    </div>
  );
}
