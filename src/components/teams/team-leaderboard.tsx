"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth, useUser } from "@/context/auth-context";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Award } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { LeaderboardEntryDto } from "@/server/services/leaderboard.service";

interface TeamLeaderboardProps {
  teamId: string;
}

export function TeamLeaderboard({ teamId }: TeamLeaderboardProps) {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [metric, setMetric] = useState<string>("problemsSolved");
  const [entries, setEntries] = useState<LeaderboardEntryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.leaderboard.getTeamLeaderboard(teamId, metric, getToken);
      setEntries(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load team leaderboard";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [teamId, metric, getToken]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const metrics = [
    { key: "problemsSolved", label: "Total Solved" },
    { key: "easy", label: "Easy" },
    { key: "medium", label: "Medium" },
    { key: "hard", label: "Hard" },
    { key: "ranking", label: "LeetCode Rank" },
  ];

  return (
    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <CardHeader className="p-4 sm:p-5 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-500" />
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Team Leaderboard
          </CardTitle>
        </div>

        {/* Metric Selector Tabs */}
        <div className="flex flex-wrap gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {metrics.map((m) => (
            <button
              key={m.key}
              onClick={() => setMetric(m.key)}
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
        ) : !entries.length ? (
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No member ranking data available.
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs min-w-[550px]">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-medium text-[11px]">
                <tr>
                  <th className="px-4 py-2.5 w-12 text-center">Rank</th>
                  <th className="px-4 py-2.5">Member</th>
                  <th className={`px-4 py-2.5 ${metric === "ranking" ? "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 font-bold border-b border-blue-500" : ""}`}>
                    {metric === "ranking" ? "LeetCode Rank" : "LeetCode"}
                  </th>
                  <th className={`px-4 py-2.5 text-right ${metric === "problemsSolved" ? "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 font-bold border-b border-blue-500" : ""}`}>Total</th>
                  <th className={`px-4 py-2.5 text-right ${metric === "easy" ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-bold border-b border-emerald-500" : ""}`}>Easy</th>
                  <th className={`px-4 py-2.5 text-right ${metric === "medium" ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 font-bold border-b border-amber-500" : ""}`}>Medium</th>
                  <th className={`px-4 py-2.5 text-right ${metric === "hard" ? "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 font-bold border-b border-red-500" : ""}`}>Hard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {entries.map((entry) => {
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
                      <td className="px-4 py-3 text-center">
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

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            src={entry.profileImage}
                            fallback={entry.name.substring(0, 2)}
                            className="h-7 w-7"
                          />
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/u/${entry.username || entry.leetcodeUsername || entry.name}`}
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
                        </div>
                      </td>

                      <td className={`px-4 py-3 font-mono text-[11px] ${metric === "ranking" ? "bg-blue-50/60 dark:bg-blue-950/40 font-bold text-blue-700 dark:text-blue-400" : "text-slate-600 dark:text-slate-400"}`}>
                        {metric === "ranking" ? (
                          entry.globalRanking && entry.globalRanking > 0 ? (
                            `#${entry.globalRanking.toLocaleString()}`
                          ) : (
                            "—"
                          )
                        ) : entry.leetcodeUsername !== "Not Connected" ? (
                          `@${entry.leetcodeUsername}`
                        ) : (
                          <span className="text-slate-400 italic">Not connected</span>
                        )}
                      </td>

                      <td className={`px-4 py-3 text-right font-bold ${metric === "problemsSolved" ? "bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400" : "text-slate-900 dark:text-slate-100"}`}>
                        {entry.totalSolved}
                      </td>

                      <td className={`px-4 py-3 text-right font-medium ${metric === "easy" ? "bg-emerald-50/60 dark:bg-emerald-950/40 font-bold text-emerald-700 dark:text-emerald-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                        {entry.easySolved}
                      </td>

                      <td className={`px-4 py-3 text-right font-medium ${metric === "medium" ? "bg-amber-50/60 dark:bg-amber-950/40 font-bold text-amber-700 dark:text-amber-400" : "text-amber-700 dark:text-amber-400"}`}>
                        {entry.mediumSolved}
                      </td>

                      <td className={`px-4 py-3 text-right font-medium ${metric === "hard" ? "bg-red-50/60 dark:bg-red-950/40 font-bold text-red-700 dark:text-red-400" : "text-red-700 dark:text-red-400"}`}>
                        {entry.hardSolved}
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
  );
}
