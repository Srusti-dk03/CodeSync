"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@clerk/nextjs";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3, Code, Brain, Flame, Calendar, LineChart, PieChart } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { AnalyticsSummaryDto } from "@/server/services/analytics.service";

export default function AnalyticsPage() {
  const { getToken } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.analytics.getSummary(getToken);
      setAnalytics(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load analytics";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="max-w-5xl p-6 text-center text-xs text-red-500 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-lg">
        {error || "Failed to load analytics metrics."}
      </div>
    );
  }

  const maxTopicSolved = Math.max(1, ...analytics.topTopics.map((t) => t.solvedCount));
  const totalSolved = Math.max(1, analytics.totalSolved);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-neutral-500" />
          Coding Analytics & Practice Metrics
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Real database analytics computed directly from your LeetCode profile and Understanding Checks.
        </p>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-3.5 space-y-1">
            <span className="text-neutral-400 text-[11px]">Total Solved</span>
            <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              {analytics.totalSolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-3.5 space-y-1">
            <span className="text-orange-500 text-[11px] flex items-center gap-1 font-medium">
              <Flame className="h-3 w-3" />
              Streak
            </span>
            <p className="text-xl font-bold text-orange-500">
              {analytics.currentStreak} Days
            </p>
          </CardContent>
        </Card>

        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-3.5 space-y-1">
            <span className="text-neutral-400 text-[11px] flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Coding Days
            </span>
            <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              {analytics.codingDays} Days
            </p>
          </CardContent>
        </Card>

        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-3.5 space-y-1">
            <span className="text-emerald-600 dark:text-emerald-400 text-[11px] font-medium">Easy</span>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {analytics.easySolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-3.5 space-y-1">
            <span className="text-amber-600 dark:text-amber-400 text-[11px] font-medium">Medium</span>
            <p className="text-xl font-bold text-amber-600 dark:text-amber-400">
              {analytics.mediumSolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-neutral-200 dark:border-neutral-800">
          <CardContent className="p-3.5 space-y-1">
            <span className="text-red-600 dark:text-red-400 text-[11px] font-medium">Hard</span>
            <p className="text-xl font-bold text-red-600 dark:text-red-400">
              {analytics.hardSolved}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* CHART 1: Difficulty Breakdown */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <PieChart className="h-4 w-4 text-blue-500" />
            1. Difficulty Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4 text-xs">
          <div className="h-4 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden flex">
            <div
              className="bg-emerald-500 h-full transition-all"
              style={{ width: `${(analytics.easySolved / totalSolved) * 100}%` }}
              title={`Easy: ${analytics.easySolved}`}
            />
            <div
              className="bg-amber-500 h-full transition-all"
              style={{ width: `${(analytics.mediumSolved / totalSolved) * 100}%` }}
              title={`Medium: ${analytics.mediumSolved}`}
            />
            <div
              className="bg-red-500 h-full transition-all"
              style={{ width: `${(analytics.hardSolved / totalSolved) * 100}%` }}
              title={`Hard: ${analytics.hardSolved}`}
            />
          </div>

          <div className="flex justify-around text-center pt-2">
            <div>
              <span className="text-emerald-500 font-bold block">{analytics.easySolved}</span>
              <span className="text-[11px] text-neutral-400">Easy ({Math.round((analytics.easySolved / totalSolved) * 100)}%)</span>
            </div>
            <div>
              <span className="text-amber-500 font-bold block">{analytics.mediumSolved}</span>
              <span className="text-[11px] text-neutral-400">Medium ({Math.round((analytics.mediumSolved / totalSolved) * 100)}%)</span>
            </div>
            <div>
              <span className="text-red-500 font-bold block">{analytics.hardSolved}</span>
              <span className="text-[11px] text-neutral-400">Hard ({Math.round((analytics.hardSolved / totalSolved) * 100)}%)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* CHART 2: Problems Over Time Trend */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <LineChart className="h-4 w-4 text-emerald-500" />
            2. Problems Solved Over Time
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {!analytics.problemsOverTime.length ? (
            <p className="text-xs text-neutral-500 text-center py-4">
              No historical submission data recorded yet.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-28 w-full pt-4 border-b border-neutral-200 dark:border-neutral-800 pb-2">
              {analytics.problemsOverTime.map((pt, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[9px] font-mono text-neutral-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    {pt.count}
                  </span>
                  <div
                    style={{ height: `${Math.max(15, (pt.count || 1) * 20)}%` }}
                    className="w-full bg-emerald-500 rounded-t-sm"
                  />
                  <span className="text-[9px] text-neutral-400 font-mono truncate">{pt.date}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* CHART 3: Top Topic Practice Distribution */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Code className="h-4 w-4 text-neutral-500" />
            3. Top Topic Distribution & Understanding
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {!analytics.topTopics.length ? (
            <p className="text-xs text-neutral-500 py-2 text-center">
              No topic practice data available.
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.topTopics.map((t) => {
                const pct = Math.round((t.solvedCount / maxTopicSolved) * 100);
                return (
                  <div key={t.topic} className="space-y-1 text-xs">
                    <div className="flex justify-between font-medium">
                      <div className="flex items-center gap-2">
                        <span className="text-neutral-800 dark:text-neutral-200">{t.topic}</span>
                        {t.isEvaluated ? (
                          <Badge variant="outline" className="text-[9px] py-0 text-emerald-600 border-emerald-300">
                            Evaluated (&ge; 3 solved)
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[9px] py-0 text-neutral-400">
                            Sample &lt; 3
                          </Badge>
                        )}
                      </div>
                      <span className="text-neutral-500 font-mono">
                        {t.solvedCount} solved {t.avgUnderstandingScore !== undefined ? `(${t.avgUnderstandingScore}% avg score)` : ""}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* CHART 4: Understanding Score Trend */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Brain className="h-4 w-4 text-amber-500" />
            4. Understanding Score Trend
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {!analytics.understandingScoreTrend.length ? (
            <p className="text-xs text-neutral-500 text-center py-4">
              Complete Understanding Checks to view your understanding score trend line.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-28 w-full pt-4 border-b border-neutral-200 dark:border-neutral-800 pb-2">
              {analytics.understandingScoreTrend.map((pt, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[9px] font-mono text-amber-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    {pt.score}%
                  </span>
                  <div
                    style={{ height: `${Math.max(10, pt.score || 0)}%` }}
                    className="w-full bg-amber-500 rounded-t-sm"
                    title={`${pt.label}: ${pt.score}%`}
                  />
                  <span className="text-[9px] text-neutral-400 font-mono truncate">{pt.date}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* CHART 5: Mastery Score Trend */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-purple-500" />
            5. Mastery Score Trend
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {!analytics.masteryTrend.length ? (
            <p className="text-xs text-neutral-500 text-center py-4">
              Complete verifications to build your historical mastery score trend.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-28 w-full pt-4 border-b border-neutral-200 dark:border-neutral-800 pb-2">
              {analytics.masteryTrend.map((pt, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[9px] font-mono text-purple-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    {pt.score}%
                  </span>
                  <div
                    style={{ height: `${Math.max(10, pt.score || 0)}%` }}
                    className="w-full bg-purple-500 rounded-t-sm"
                  />
                  <span className="text-[9px] text-neutral-400 font-mono truncate">{pt.date}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
