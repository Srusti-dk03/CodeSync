"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { LeaderboardEntryDto } from "@/server/services/leaderboard.service";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  User,
  Search,
  ArrowRight,
  Flame,
  Zap,
  BrainCircuit,
  Code2,
  AlertCircle,
  RotateCw,
  Medal,
} from "lucide-react";

interface DevelopersSectionProps {
  developers: LeaderboardEntryDto[];
  loading: boolean;
  error: string | null;
  metric: string;
  onMetricChange: (newMetric: string) => void;
  onRetry: () => void;
}

export function DevelopersSection({
  developers,
  loading,
  error,
  metric,
  onMetricChange,
  onRetry,
}: DevelopersSectionProps) {
  const [search, setSearch] = useState("");

  const filteredDevelopers = useMemo(() => {
    if (!search.trim()) return developers;
    const query = search.toLowerCase().trim();
    return developers.filter(
      (d) =>
        d.name.toLowerCase().includes(query) ||
        (d.leetcodeUsername && d.leetcodeUsername.toLowerCase().includes(query))
    );
  }, [developers, search]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <User className="h-4 w-4 text-emerald-500" />
            <span>Active Developers</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Discover community developers proving real problem comprehension.
          </p>
        </div>

        <Button asChild variant="ghost" size="sm" className="text-xs h-8 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 self-start sm:self-auto p-0 sm:px-2.5">
          <Link href="/app/leaderboard" className="flex items-center gap-1">
            <span>View global leaderboard</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* Search & Metric Tabs */}
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search developers by name or LeetCode username..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
          />
        </div>

        {/* Metric Selector Tabs */}
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-0.5 text-xs">
          {[
            { id: "masteryScore", label: "Top Mastery" },
            { id: "problemsSolved", label: "Most Solved" },
            { id: "streak", label: "Longest Streak" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onMetricChange(m.id)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                metric === m.id
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <CardHeader className="pb-2 flex flex-row items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="space-y-1 flex-1">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2 pb-3">
                <Skeleton className="h-3 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className="border-red-200 dark:border-red-900/40 bg-red-50/40 dark:bg-red-950/20 p-6 text-center">
          <div className="flex flex-col items-center space-y-2.5 max-w-sm mx-auto">
            <AlertCircle className="h-6 w-6 text-red-500" />
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-red-900 dark:text-red-200">
                Couldn&apos;t load active developers
              </h3>
              <p className="text-[11px] text-red-700/80 dark:text-red-300/80">
                {error}
              </p>
            </div>
            <Button
              onClick={onRetry}
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100/50"
            >
              <RotateCw className="h-3 w-3" />
              <span>Try Again</span>
            </Button>
          </div>
        </Card>
      ) : filteredDevelopers.length === 0 ? (
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-8 text-center">
          <div className="flex flex-col items-center space-y-2.5 max-w-sm mx-auto">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
              <User className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {search ? "No matching developers found" : "No active developers to discover yet"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {search
                  ? "Try searching for a different developer name."
                  : "Connect your LeetCode profile and solve problems to join the community."}
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredDevelopers.slice(0, 6).map((d, index) => {
            const initials = (d.name || "Developer")
              .split(" ")
              .map((n) => n[0])
              .join("")
              .substring(0, 2)
              .toUpperCase();

            return (
              <Card
                key={d.userId || d.leetcodeUsername || index}
                className="flex flex-col justify-between border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-all"
              >
                <CardHeader className="p-4 pb-2 space-y-0 flex flex-row items-center gap-3">
                  <Link href={`/u/${d.username || d.leetcodeUsername}`}>
                    <Avatar
                      src={d.profileImage}
                      fallback={initials}
                      className="h-10 w-10 rounded-full border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0 hover:opacity-90 transition-opacity"
                    />
                  </Link>
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <CardTitle className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        <Link
                          href={`/u/${d.username || d.leetcodeUsername}`}
                          className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          {d.name}
                        </Link>
                      </CardTitle>
                      {d.rank > 0 && d.rank <= 3 && (
                        <span className="flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
                          <Medal className="h-2.5 w-2.5 text-amber-500" />
                          #{d.rank}
                        </span>
                      )}
                    </div>
                    <CardDescription className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      @{d.leetcodeUsername || "developer"}
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="p-4 pt-2 pb-3 space-y-2.5 text-xs">
                  {/* Stats Grid */}
                  <div className="grid grid-cols-3 gap-2 py-2 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/80 text-center">
                    <div>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">Solved</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1 mt-0.5">
                        <Code2 className="h-3 w-3 text-blue-500" />
                        {d.totalSolved}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">Streak</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1 mt-0.5">
                        <Flame className="h-3 w-3 text-amber-500" />
                        {d.streak}d
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">Mastery</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1 mt-0.5">
                        <Zap className="h-3 w-3 text-emerald-500" />
                        {d.masteryScore}
                      </p>
                    </div>
                  </div>

                  {/* Understanding score tag if available */}
                  {d.understandingScore > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      <span className="flex items-center gap-1">
                        <BrainCircuit className="h-3 w-3 text-purple-500" />
                        Understanding:
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {d.understandingScore}%
                      </span>
                    </div>
                  )}

                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="w-full text-xs h-7.5 mt-2 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 border-slate-200 dark:border-slate-800"
                  >
                    <Link href={`/u/${d.username || d.leetcodeUsername}`}>
                      View Profile
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
