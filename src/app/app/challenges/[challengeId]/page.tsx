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
  Trophy,
  ArrowLeft,
  Calendar,
  Users,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ShieldAlert,
  Loader2,
  LogOut,
  Target,
  Pencil,
  Trash2,
  User,
  Globe,
  Flag,
} from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { ChallengeDto } from "@/server/services/challenge.service";
import { CreateChallengeDialog } from "@/components/challenges/create-challenge-dialog";
import { ReportChallengeDialog } from "@/components/challenges/report-challenge-dialog";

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
  const [reportOpen, setReportOpen] = useState(false);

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
        <Button asChild variant="ghost" size="sm" className="gap-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Link href="/app/challenges">
            <ArrowLeft className="h-4 w-4" />
            Back to Challenges
          </Link>
        </Button>
        <Card className="border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20 p-8 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-red-600 dark:text-red-400 mx-auto" />
          <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">Challenge Access Restricted</CardTitle>
          <CardDescription className="text-xs text-slate-600 dark:text-slate-400">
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
  const isPersonal = challenge.visibility === "PERSONAL" || challenge.visibility === "PRIVATE";
  const isTeam = challenge.visibility === "TEAM";

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back Link */}
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Link href="/app/challenges">
            <ArrowLeft className="h-4 w-4" />
            Back to Challenges
          </Link>
        </Button>
      </div>

      {/* Moderation Status Banner */}
      {challenge.moderationStatus && challenge.moderationStatus !== "ACTIVE" && (
        <div className="space-y-3">
          {challenge.moderationStatus === "FLAGGED" && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-300 shadow-2xs">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <h4 className="font-semibold text-amber-900 dark:text-amber-200">Under Moderator Review</h4>
                <p className="mt-0.5 leading-relaxed text-amber-800/90 dark:text-amber-300/90">
                  This public challenge has been flagged for review due to community reports. It remains accessible while being reviewed by platform moderators.
                </p>
              </div>
            </div>
          )}

          {challenge.moderationStatus === "HIDDEN" && (
            <div className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300 shadow-2xs">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-slate-600 dark:text-slate-400" />
              <div>
                <h4 className="font-semibold text-slate-900 dark:text-slate-100">Challenge Temporarily Hidden</h4>
                <p className="mt-0.5 leading-relaxed text-slate-600 dark:text-slate-400">
                  This challenge is currently hidden from public discovery while under review. Existing participants can still view their progress.
                  {challenge.isOwner && " You may edit this challenge to address guideline concerns."}
                </p>
              </div>
            </div>
          )}

          {challenge.moderationStatus === "REMOVED" && (
            <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/80 rounded-xl p-4 flex items-start gap-3 text-xs text-red-700 dark:text-red-300 shadow-2xs">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <div>
                <h4 className="font-semibold text-red-900 dark:text-red-200">Challenge Removed</h4>
                <p className="mt-0.5 leading-relaxed text-red-800/90 dark:text-red-300/90">
                  This challenge has been permanently removed by platform moderators for violating community guidelines. New participants cannot join.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Header Card */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                {/* Audience Badge */}
                {isPersonal ? (
                  <Badge variant="outline" className="text-[10px] gap-1 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700">
                    <User className="h-3 w-3" />
                    Personal Challenge
                  </Badge>
                ) : isTeam ? (
                  <Badge variant="outline" className="text-[10px] gap-1 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/40">
                    <Users className="h-3 w-3" />
                    Team Challenge{challenge.teamName ? `: ${challenge.teamName}` : ""}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] gap-1 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40">
                    <Globe className="h-3 w-3" />
                    Public Challenge
                  </Badge>
                )}

                <Badge variant="outline" className="text-[10px] uppercase font-mono">
                  {challenge.type.replace("_", " ")}
                </Badge>
                <Badge variant={challenge.status === "ACTIVE" ? "default" : "secondary"} className="text-[10px]">
                  {challenge.status}
                </Badge>
                <Badge variant="accent" className="text-[10px]">
                  {challenge.points} Max Points
                </Badge>

                {challenge.moderationStatus && challenge.moderationStatus !== "ACTIVE" && (
                  challenge.moderationStatus === "FLAGGED" ? (
                    <Badge variant="outline" className="bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 text-[10px]">
                      Needs Review
                    </Badge>
                  ) : challenge.moderationStatus === "HIDDEN" ? (
                    <Badge variant="outline" className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 text-[10px]">
                      Hidden
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-300 dark:border-red-700 text-[10px]">
                      Removed
                    </Badge>
                  )
                )}
              </div>

              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {challenge.title}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                {challenge.description || "Structured coding challenge."}
              </p>

              {/* Creator & Team Metadata */}
              <div className="flex items-center gap-3 pt-1 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                {challenge.creatorName && (
                  <span>
                    Created by{" "}
                    <Link
                      href={`/u/${challenge.creatorUsername || challenge.creatorName}`}
                      className="font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                    >
                      {challenge.creatorName}
                    </Link>
                  </span>
                )}
                {isTeam && challenge.teamId && challenge.teamName && (
                  <span>
                    Team:{" "}
                    <Link href={`/app/teams/${challenge.teamId}`} className="text-blue-600 dark:text-blue-400 underline underline-offset-2">
                      {challenge.teamName}
                    </Link>
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="shrink-0 flex items-center gap-2">
              {(challenge.isOwner || user?.id === challenge.creatorId) ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditOpen(true)}
                    disabled={actionLoading || challenge.moderationStatus === "REMOVED"}
                    className="gap-1.5 text-xs h-8"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDelete}
                    disabled={actionLoading}
                    className="gap-1.5 text-xs h-8 text-red-600 hover:text-red-700 border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </Button>
                </>
              ) : (
                challenge.visibility === "PUBLIC" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setReportOpen(true)}
                    className="gap-1.5 text-xs h-8 text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Flag className="h-3 w-3" />
                    Report
                  </Button>
                )
              )}

              {!userP ? (
                !isPersonal && (
                  <Button
                    size="sm"
                    onClick={handleJoin}
                    disabled={actionLoading || challenge.moderationStatus === "HIDDEN" || challenge.moderationStatus === "REMOVED"}
                    className="gap-2 text-xs h-8"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trophy className="h-3.5 w-3.5" />
                    )}
                    Join Challenge
                  </Button>
                )
              ) : userP.completed ? (
                <Badge variant="success" className="gap-1.5 py-1 px-2.5 text-xs font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Completed Challenge
                </Badge>
              ) : (
                !isPersonal && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLeave}
                    disabled={actionLoading}
                    className="gap-1.5 text-xs h-8 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Leave Challenge
                  </Button>
                )
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Progress & Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* User Progress Widget */}
        <Card className="md:col-span-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center justify-between">
              <span>Your Challenge Progress</span>
              {userP && (
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                  {userP.points} / {challenge.points} Points Earned
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-3.5">
            {userP ? (
              <div className="space-y-2.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-600 dark:text-slate-400">Target Progress</span>
                  <span className="text-slate-900 dark:text-slate-100 font-bold">
                    {userP.progress} / {challenge.target} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-500 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Progress updates automatically when your LeetCode data is synchronized.
                </p>
              </div>
            ) : (
              <div className="text-center py-4 space-y-2.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  You have not joined this challenge yet. Join now to start tracking progress!
                </p>
                <Button size="sm" onClick={handleJoin} disabled={actionLoading} className="text-xs">
                  Join Challenge Now
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Rules Summary Card */}
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Target className="h-3.5 w-3.5 text-slate-400" />
              Challenge Rules
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-2.5 text-xs">
            <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="text-slate-500 dark:text-slate-400">Target Count:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {challenge.target} {challenge.targetMode === "DAYS" ? "days" : "problems"}
              </span>
            </div>
            {challenge.difficulty && (
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-slate-500 dark:text-slate-400">Difficulty:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {challenge.difficulty}
                </span>
              </div>
            )}
            {challenge.topic && (
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-slate-500 dark:text-slate-400">Topic:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {challenge.topic}
                </span>
              </div>
            )}
            <div className="flex justify-between pb-1">
              <span className="text-slate-500 dark:text-slate-400">Timeframe:</span>
              <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                {startDateStr} - {endDateStr}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Participants & Leaderboard */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            Participant Leaderboard ({challenge.participantCount})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!challenge.participants?.length ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No participants yet.
            </div>
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-xs min-w-[500px]">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-y border-slate-200 dark:border-slate-800 font-medium text-[11px]">
                  <tr>
                    <th className="px-4 py-2.5 w-12 text-center">Rank</th>
                    <th className="px-4 py-2.5">Participant</th>
                    <th className="px-4 py-2.5 text-right">Progress</th>
                    <th className="px-4 py-2.5 text-right">Points Earned</th>
                    <th className="px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {challenge.participants.map((p) => {
                    const isCurrentUser = user?.id === p.userId;
                    return (
                      <tr
                        key={p.userId}
                        className={`transition-colors ${
                          isCurrentUser
                            ? "bg-blue-50/50 dark:bg-blue-950/30 font-semibold"
                            : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        <td className="px-4 py-3 text-center font-mono text-slate-600 dark:text-slate-400">
                          {p.rank}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              src={p.profileImage}
                              fallback={p.name.substring(0, 2)}
                              className="h-7 w-7"
                            />
                            <Link
                              href={`/u/${p.username || p.name}`}
                              className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 hover:underline inline-flex items-center"
                            >
                              {p.name}
                              {isCurrentUser && (
                                <Badge variant="outline" className="ml-1.5 text-[9px] py-0 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/40">
                                  You
                                </Badge>
                              )}
                            </Link>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-800 dark:text-slate-200">
                          {p.progress} / {challenge.target}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-slate-100">
                          {p.points}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {p.completed ? (
                            <Badge variant="success" className="text-[10px]">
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

      <ReportChallengeDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        challengeId={challenge.id}
        challengeTitle={challenge.title}
        onReportSubmitted={() => {
          setReportOpen(false);
          loadChallenge();
        }}
      />
    </div>
  );
}
