"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth, useUser } from "@/context/auth-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Plus, ArrowRight, Target, Calendar, CheckCircle2, Users, Pencil, Trash2 } from "lucide-react";
import { CreateChallengeDialog } from "@/components/challenges/create-challenge-dialog";
import { api, ApiError } from "@/lib/api/client";
import { ChallengeDto } from "@/server/services/challenge.service";

export default function ChallengesPage() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [challenges, setChallenges] = useState<ChallengeDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<ChallengeDto | null>(null);

  const loadChallenges = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const filter = statusFilter === "ALL" ? undefined : statusFilter;
      const data = await api.challenges.getAll(filter, getToken);
      setChallenges(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load challenges";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, getToken]);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  const handleChallengeSaved = (savedChallenge: ChallengeDto) => {
    setChallenges((prev) => {
      const exists = prev.some((c) => c.id === savedChallenge.id);
      if (exists) {
        return prev.map((c) => (c.id === savedChallenge.id ? savedChallenge : c));
      }
      return [savedChallenge, ...prev];
    });
    setEditingChallenge(null);
  };

  const handleEditClick = (c: ChallengeDto, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingChallenge(c);
    setCreateOpen(true);
  };

  const handleDeleteClick = async (c: ChallengeDto, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Delete Challenge?\n\nAre you sure you want to delete "${c.title}"?\nThis action cannot be undone.`)) {
      return;
    }
    try {
      await api.challenges.delete(c.id, getToken);
      setChallenges((prev) => prev.filter((item) => item.id !== c.id));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete challenge");
    }
  };

  const statusOptions = [
    { key: "ALL", label: "All Challenges" },
    { key: "ACTIVE", label: "Active" },
    { key: "UPCOMING", label: "Upcoming" },
    { key: "COMPLETED", label: "Completed" },
  ];

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            Coding Challenges
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Structured practice goals to build consistency and track problem-solving milestones.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditingChallenge(null);
            setCreateOpen(true);
          }}
          className="gap-1.5 shrink-0 self-start sm:self-auto text-xs"
        >
          <Plus className="h-4 w-4" />
          Create Challenge
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg max-w-md">
        {statusOptions.map((opt) => (
          <button
            key={opt.key}
            onClick={() => setStatusFilter(opt.key)}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              statusFilter === opt.key
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : error ? (
        <div className="p-6 text-center text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl">
          {error}
        </div>
      ) : !challenges.length ? (
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center p-8 sm:p-12">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50 mb-3">
            <Trophy className="h-5 w-5" />
          </div>
          <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
            No Active Challenges Right Now
          </CardTitle>
          <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto mb-5">
            Create a structured coding challenge for yourself or your team to stay accountable!
          </CardDescription>
          <Button
            size="sm"
            onClick={() => {
              setEditingChallenge(null);
              setCreateOpen(true);
            }}
            className="text-xs"
          >
            Create First Challenge
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {challenges.map((c) => {
            const userP = c.userParticipant;
            const pct = userP ? Math.min(100, Math.round((userP.progress / c.target) * 100)) : 0;
            const endDateStr = new Date(c.endDate).toLocaleDateString();
            const isOwner = c.isOwner || user?.id === c.creatorId;

            return (
              <Card
                key={c.id}
                className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors shadow-2xs"
              >
                <CardHeader className="p-5 pb-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wider font-mono">
                        {c.type.replace("_", " ")}
                      </Badge>
                      <Badge variant={c.status === "ACTIVE" ? "default" : "secondary"} className="text-[10px]">
                        {c.status}
                      </Badge>
                    </div>

                    {/* Owner Management Buttons */}
                    {isOwner && (
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={(e) => handleEditClick(c, e)}
                          title="Edit Challenge"
                          className="h-7 w-7 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={(e) => handleDeleteClick(c, e)}
                          title="Delete Challenge"
                          className="h-7 w-7 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {c.title}
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                    {c.description || `Target: Solve ${c.target} problems.`}
                  </CardDescription>
                </CardHeader>

                <CardContent className="px-5 py-2 space-y-3">
                  {/* User Progress Bar if joined */}
                  {userP ? (
                    <div className="space-y-1.5 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-700 dark:text-slate-300">Your Progress</span>
                        <span className="text-slate-900 dark:text-slate-100 font-bold">
                          {userP.progress} / {c.target} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 transition-all duration-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {userP.completed && (
                        <div className="flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium pt-0.5">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Completed (+{userP.points} pts)
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                      <span>Target Goal</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {c.target} {c.difficulty || c.topic || "problems"}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                    <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-[11px]">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {c.participantCount} participants
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      Ends {endDateStr}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="p-5 pt-2">
                  <Button asChild variant="outline" size="sm" className="w-full justify-between text-xs h-8">
                    <Link href={`/app/challenges/${c.id}`}>
                      <span>{userP ? "View Challenge Progress" : "View & Join Challenge"}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <CreateChallengeDialog
        open={createOpen}
        onOpenChange={(op) => {
          setCreateOpen(op);
          if (!op) setEditingChallenge(null);
        }}
        onSuccess={handleChallengeSaved}
        initialChallenge={editingChallenge}
      />
    </div>
  );
}
