"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth, useUser } from "@clerk/nextjs";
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Coding Challenges
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Structured practice goals to build consistency and track problem-solving milestones.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditingChallenge(null);
            setCreateOpen(true);
          }}
          className="gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Create Challenge
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-md max-w-md">
        {statusOptions.map((opt) => (
          <button
            key={opt.key}
            onClick={() => setStatusFilter(opt.key)}
            className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
              statusFilter === opt.key
                ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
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
        <div className="p-6 text-center text-xs text-red-500 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-lg">
          {error}
        </div>
      ) : !challenges.length ? (
        <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-center p-8 sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 mb-4">
            <Trophy className="h-6 w-6" />
          </div>
          <CardTitle className="text-base font-bold text-neutral-900 dark:text-neutral-100">
            No Active Challenges Right Now
          </CardTitle>
          <CardDescription className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto mb-6">
            Create a structured coding challenge for yourself or your team to stay accountable!
          </CardDescription>
          <Button
            size="sm"
            onClick={() => {
              setEditingChallenge(null);
              setCreateOpen(true);
            }}
          >
            Create First Challenge
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {challenges.map((c) => {
            const userP = c.userParticipant;
            const pct = userP ? Math.min(100, Math.round((userP.progress / c.target) * 100)) : 0;
            const endDateStr = new Date(c.endDate).toLocaleDateString();
            const isOwner = c.isOwner || user?.id === c.creatorId;

            return (
              <Card
                key={c.id}
                className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col justify-between hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
              >
                <CardHeader className="p-6 pb-4">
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
                          size="icon"
                          onClick={(e) => handleEditClick(c, e)}
                          title="Edit Challenge"
                          className="h-7 w-7 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => handleDeleteClick(c, e)}
                          title="Delete Challenge"
                          className="h-7 w-7 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>

                  <CardTitle className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                    {c.title}
                  </CardTitle>
                  <CardDescription className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 mt-1">
                    {c.description || `Target: Solve ${c.target} problems.`}
                  </CardDescription>
                </CardHeader>

                <CardContent className="px-6 py-2 space-y-3">
                  {/* User Progress Bar if joined */}
                  {userP ? (
                    <div className="space-y-1.5 bg-neutral-50 dark:bg-neutral-800/60 p-3 rounded-lg border border-neutral-100 dark:border-neutral-800">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-neutral-700 dark:text-neutral-300">Your Progress</span>
                        <span className="text-neutral-900 dark:text-neutral-100 font-bold">
                          {userP.progress} / {c.target} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-neutral-200 dark:bg-neutral-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {userP.completed && (
                        <div className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium pt-0.5">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Completed (+{userP.points} pts)
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-neutral-500 bg-neutral-50 dark:bg-neutral-800/40 p-2.5 rounded-lg">
                      <span>Target Goal</span>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                        {c.target} {c.difficulty || c.topic || "problems"}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-neutral-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {c.participantCount} participants
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                      <Calendar className="h-3.5 w-3.5" />
                      Ends {endDateStr}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="p-6 pt-3">
                  <Button asChild variant="outline" size="sm" className="w-full justify-between">
                    <Link href={`/app/challenges/${c.id}`}>
                      <span>{userP ? "View Challenge Progress" : "View & Join Challenge"}</span>
                      <ArrowRight className="h-4 w-4" />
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
