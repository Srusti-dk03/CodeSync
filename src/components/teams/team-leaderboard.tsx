"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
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
    <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-500" />
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Team Leaderboard
          </CardTitle>
        </div>

        {/* Metric Selector Tabs */}
        <div className="flex flex-wrap gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-md">
          {metrics.map((m) => (
            <button
              key={m.key}
              onClick={() => setMetric(m.key)}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                metric === m.key
                  ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs"
                  : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {loading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-red-500">{error}</div>
        ) : !entries.length ? (
          <div className="p-6 text-center text-xs text-neutral-500">
            No member ranking data available.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 dark:bg-neutral-900 text-neutral-500 border-y border-neutral-200 dark:border-neutral-800 font-medium">
                <tr>
                  <th className="px-4 py-2.5 w-12 text-center">Rank</th>
                  <th className="px-4 py-2.5">Member</th>
                  <th className={`px-4 py-2.5 ${metric === "ranking" ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border-b-2 border-amber-500" : ""}`}>
                    {metric === "ranking" ? "LeetCode Rank" : "LeetCode"}
                  </th>
                  <th className={`px-4 py-2.5 text-right ${metric === "problemsSolved" ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border-b-2 border-amber-500" : ""}`}>Total</th>
                  <th className={`px-4 py-2.5 text-right ${metric === "easy" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border-b-2 border-emerald-500" : ""}`}>Easy</th>
                  <th className={`px-4 py-2.5 text-right ${metric === "medium" ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border-b-2 border-amber-500" : ""}`}>Medium</th>
                  <th className={`px-4 py-2.5 text-right ${metric === "hard" ? "bg-red-500/10 text-red-600 dark:text-red-400 font-bold border-b-2 border-red-500" : ""}`}>Hard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {entries.map((entry) => {
                  const isCurrentUser = user?.id === entry.clerkUserId;

                  return (
                    <tr
                      key={entry.userId}
                      className={`transition-colors ${
                        isCurrentUser
                          ? "bg-neutral-100/70 dark:bg-neutral-800/60 font-semibold"
                          : "hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50"
                      }`}
                    >
                      <td className="px-4 py-3 text-center">
                        {entry.rank === 1 ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 font-bold text-xs">
                            1
                          </span>
                        ) : entry.rank === 2 ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200 font-bold text-xs">
                            2
                          </span>
                        ) : entry.rank === 3 ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-900/10 text-amber-800 dark:text-amber-500 font-bold text-xs">
                            3
                          </span>
                        ) : (
                          <span className="text-neutral-500 font-mono">
                            {entry.rank}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={entry.profileImage}
                            fallback={entry.name.substring(0, 2)}
                            className="h-7 w-7"
                          />
                          <div className="flex flex-col">
                            <span className="font-medium text-neutral-900 dark:text-neutral-100">
                              {entry.name}
                              {isCurrentUser && (
                                <Badge variant="outline" className="ml-2 text-[9px] py-0">
                                  You
                                </Badge>
                              )}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className={`px-4 py-3 font-mono ${metric === "ranking" ? "bg-amber-500/10 font-bold text-amber-700 dark:text-amber-300" : "text-neutral-600 dark:text-neutral-400"}`}>
                        {metric === "ranking" ? (
                          entry.globalRanking && entry.globalRanking > 0 ? (
                            `#${entry.globalRanking.toLocaleString()}`
                          ) : (
                            "—"
                          )
                        ) : entry.leetcodeUsername !== "Not Connected" ? (
                          `@${entry.leetcodeUsername}`
                        ) : (
                          <span className="text-neutral-400 italic">Not connected</span>
                        )}
                      </td>

                      <td className={`px-4 py-3 text-right font-bold ${metric === "problemsSolved" ? "bg-amber-500/10 text-amber-600 dark:text-amber-400" : "text-neutral-900 dark:text-neutral-100"}`}>
                        {entry.totalSolved}
                      </td>

                      <td className={`px-4 py-3 text-right font-medium ${metric === "easy" ? "bg-emerald-500/10 font-bold text-emerald-700 dark:text-emerald-300" : "text-emerald-600 dark:text-emerald-400"}`}>
                        {entry.easySolved}
                      </td>

                      <td className={`px-4 py-3 text-right font-medium ${metric === "medium" ? "bg-amber-500/10 font-bold text-amber-700 dark:text-amber-300" : "text-amber-600 dark:text-amber-400"}`}>
                        {entry.mediumSolved}
                      </td>

                      <td className={`px-4 py-3 text-right font-medium ${metric === "hard" ? "bg-red-500/10 font-bold text-red-700 dark:text-red-300" : "text-red-600 dark:text-red-400"}`}>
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
