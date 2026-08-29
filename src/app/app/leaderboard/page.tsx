"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useAuth, useUser } from "@/context/auth-context";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, ChevronLeft, ChevronRight, ExternalLink, Flame, Brain, Award } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { LeaderboardResponseDto } from "@/server/services/leaderboard.service";

export default function GlobalLeaderboardPage() {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [metric, setMetric] = useState("problemsSolved");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LeaderboardResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.leaderboard.getGlobal(metric, page, getToken);
      setData(res);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Failed to load global leaderboard";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [metric, page, getToken]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const metrics = [
    { key: "problemsSolved", label: "Total Solved" },
    { key: "streak", label: "Streak 🔥" },
    { key: "understanding", label: "Understanding 🧠" },
    { key: "mastery", label: "Mastery 🏅" },
    { key: "easy", label: "Easy" },
    { key: "medium", label: "Medium" },
    { key: "hard", label: "Hard" },
    { key: "ranking", label: "LeetCode Rank" },
  ];

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="pb-1 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          Global Leaderboard
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Rankings of verified CodeSync developers based on synchronized LeetCode practice and verified understanding.
        </p>
      </div>

      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs">
        <CardHeader className="p-4 sm:p-5 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" />
            <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Community Rankings
            </CardTitle>
          </div>

          {/* Metric Selector */}
          <div className="flex flex-wrap gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            {metrics.map((m) => (
              <button
                key={m.key}
                onClick={() => {
                  setMetric(m.key);
                  setPage(1);
                }}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                  metric === m.key
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-5 space-y-2.5">
              <Skeleton className="h-9 w-full rounded-lg" />
              <Skeleton className="h-9 w-full rounded-lg" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          ) : error ? (
            <div className="p-6 text-center text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40">{error}</div>
          ) : !data || !data.entries.length ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No connected CodeSync users found for this leaderboard view. Connect your LeetCode profile to appear on the leaderboard!
            </div>
          ) : (
            <>
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-medium text-[11px]">
                    <tr>
                      <th className="px-3 py-2.5 w-12 text-center">Rank</th>
                      <th className="px-3 py-2.5">Developer</th>
                      <th className="px-3 py-2.5">LeetCode Handle</th>
                      <th className={`px-3 py-2.5 text-right ${metric === "problemsSolved" ? "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 font-bold border-b border-blue-500" : ""}`}>Total</th>
                      <th className={`px-3 py-2.5 text-right ${metric === "easy" ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-bold border-b border-emerald-500" : ""}`}>Easy</th>
                      <th className={`px-3 py-2.5 text-right ${metric === "medium" ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 font-bold border-b border-amber-500" : ""}`}>Medium</th>
                      <th className={`px-3 py-2.5 text-right ${metric === "hard" ? "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 font-bold border-b border-red-500" : ""}`}>Hard</th>
                      <th className={`px-3 py-2.5 text-right ${metric === "streak" ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 font-bold border-b border-amber-500" : ""}`}>Streak</th>
                      <th className={`px-3 py-2.5 text-right ${metric === "understanding" ? "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 font-bold border-b border-blue-500" : ""}`}>Understanding</th>
                      <th className={`px-3 py-2.5 text-right ${metric === "mastery" ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-bold border-b border-emerald-500" : ""}`}>Mastery</th>
                      <th className={`px-3 py-2.5 text-right ${metric === "ranking" ? "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 font-bold border-b border-blue-500" : ""}`}>LC Rank</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.entries.map((entry) => {
                      const isCurrentUser = user?.id === entry.clerkUserId;

                      return (
                        <tr
                          key={entry.userId}
                          className={`transition-colors ${
                            isCurrentUser
                              ? "bg-blue-50/50 dark:bg-blue-950/30 font-semibold"
                              : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                          }`}
                        >
                          <td className="px-3 py-3 text-center">
                            {entry.rank === 1 ? (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400 font-bold text-[10px] border border-amber-200 dark:border-amber-800/60">
                                1
                              </span>
                            ) : entry.rank === 2 ? (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-[10px] border border-slate-300 dark:border-slate-700">
                                2
                              </span>
                            ) : entry.rank === 3 ? (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 font-bold text-[10px] border border-amber-200 dark:border-amber-900/50">
                                3
                              </span>
                            ) : (
                              <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                                {entry.rank}
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2">
                              <Avatar
                                src={entry.profileImage}
                                fallback={entry.name.substring(0, 2)}
                                className="h-6 w-6"
                              />
                              <Link
                                href={`/u/${entry.username || entry.leetcodeUsername}`}
                                className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 hover:underline inline-flex items-center"
                              >
                                {entry.name}
                                {isCurrentUser && (
                                  <Badge variant="outline" className="ml-1.5 text-[9px] py-0 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/40">
                                    You
                                  </Badge>
                                )}
                              </Link>
                            </div>
                          </td>

                          <td className="px-3 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                            <a
                              href={`https://leetcode.com/u/${entry.leetcodeUsername}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                            >
                              <span>@{entry.leetcodeUsername}</span>
                              <ExternalLink className="h-3 w-3 text-slate-400 shrink-0" />
                            </a>
                          </td>

                          <td className={`px-3 py-3 text-right font-bold ${metric === "problemsSolved" ? "bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400" : "text-slate-900 dark:text-slate-100"}`}>
                            {entry.totalSolved}
                          </td>

                          <td className={`px-3 py-3 text-right font-medium ${metric === "easy" ? "bg-emerald-50/60 dark:bg-emerald-950/40 font-bold text-emerald-700 dark:text-emerald-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                            {entry.easySolved}
                          </td>

                          <td className={`px-3 py-3 text-right font-medium ${metric === "medium" ? "bg-amber-50/60 dark:bg-amber-950/40 font-bold text-amber-700 dark:text-amber-400" : "text-amber-700 dark:text-amber-400"}`}>
                            {entry.mediumSolved}
                          </td>

                          <td className={`px-3 py-3 text-right font-medium ${metric === "hard" ? "bg-red-50/60 dark:bg-red-950/40 font-bold text-red-700 dark:text-red-400" : "text-red-700 dark:text-red-400"}`}>
                            {entry.hardSolved}
                          </td>

                          <td className={`px-3 py-3 text-right font-medium ${metric === "streak" ? "bg-amber-50/60 dark:bg-amber-950/40 font-bold text-amber-700 dark:text-amber-400" : "text-amber-600 dark:text-amber-400"}`}>
                            {entry.streak > 0 ? `${entry.streak}d` : "0"}
                          </td>

                          <td className={`px-3 py-3 text-right font-bold ${metric === "understanding" ? "bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400" : "text-blue-600 dark:text-blue-400"}`}>
                            {entry.understandingScore > 0 ? `${entry.understandingScore}%` : "—"}
                          </td>

                          <td className={`px-3 py-3 text-right font-bold ${metric === "mastery" ? "bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                            {entry.masteryScore > 0 ? `${entry.masteryScore}%` : "—"}
                          </td>

                          <td className={`px-3 py-3 text-right font-mono text-[11px] ${metric === "ranking" ? "bg-blue-50/60 dark:bg-blue-950/40 font-bold text-blue-700 dark:text-blue-400" : "text-slate-500 dark:text-slate-400"}`}>
                            {entry.globalRanking ? `#${entry.globalRanking.toLocaleString()}` : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              <div className="flex items-center justify-between p-3.5 sm:p-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <span className="text-[11px]">
                  Page {data.page} of {Math.ceil(data.total / data.limit) || 1} ({data.total} total developers)
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="h-7 text-xs"
                  >
                    <ChevronLeft className="h-3 w-3" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page * data.limit >= data.total}
                    className="h-7 text-xs"
                  >
                    Next
                    <ChevronRight className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
