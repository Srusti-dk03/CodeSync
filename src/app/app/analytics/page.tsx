"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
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
      <div className="max-w-5xl p-6 text-center text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl">
        {error || "Failed to load analytics metrics."}
      </div>
    );
  }

  const maxTopicSolved = Math.max(1, ...analytics.topTopics.map((t) => t.solvedCount));
  const totalSolved = Math.max(1, analytics.totalSolved);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="pb-1 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          Coding Analytics & Practice Metrics
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Real database analytics computed directly from your LeetCode profile and Understanding Checks.
        </p>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-3.5 space-y-0.5">
            <span className="text-slate-500 dark:text-slate-400 text-[11px]">Total Solved</span>
            <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
              {analytics.totalSolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-3.5 space-y-0.5">
            <span className="text-amber-700 dark:text-amber-400 text-[11px] flex items-center gap-1 font-medium">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              Streak
            </span>
            <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
              {analytics.currentStreak} Days
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-3.5 space-y-0.5">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Coding Days
            </span>
            <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
              {analytics.codingDays} Days
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-3.5 space-y-0.5">
            <span className="text-emerald-700 dark:text-emerald-400 text-[11px] font-medium">Easy</span>
            <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {analytics.easySolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-3.5 space-y-0.5">
            <span className="text-amber-700 dark:text-amber-400 text-[11px] font-medium">Medium</span>
            <p className="text-xl font-extrabold text-amber-700 dark:text-amber-400">
              {analytics.mediumSolved}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-3.5 space-y-0.5">
            <span className="text-red-700 dark:text-red-400 text-[11px] font-medium">Hard</span>
            <p className="text-xl font-extrabold text-red-700 dark:text-red-400">
              {analytics.hardSolved}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* CHART 1: Difficulty Breakdown */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <PieChart className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            1. Difficulty Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 space-y-4 text-xs">
          <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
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

          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div className="p-2.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/60">
              <span className="text-emerald-700 dark:text-emerald-400 font-extrabold text-base block">{analytics.easySolved}</span>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">Easy ({Math.round((analytics.easySolved / totalSolved) * 100)}%)</span>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-50/60 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/60">
              <span className="text-amber-700 dark:text-amber-400 font-extrabold text-base block">{analytics.mediumSolved}</span>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">Medium ({Math.round((analytics.mediumSolved / totalSolved) * 100)}%)</span>
            </div>
            <div className="p-2.5 rounded-lg bg-red-50/60 dark:bg-red-950/40 border border-red-100 dark:border-red-900/60">
              <span className="text-red-700 dark:text-red-400 font-extrabold text-base block">{analytics.hardSolved}</span>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">Hard ({Math.round((analytics.hardSolved / totalSolved) * 100)}%)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* CHART 2: Problems Over Time Trend */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <LineChart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            2. Problems Solved Over Time
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          {!analytics.problemsOverTime.length ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
              No historical submission data recorded yet.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-28 w-full pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
              {analytics.problemsOverTime.map((pt, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[9px] font-mono text-slate-600 dark:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    {pt.count}
                  </span>
                  <div
                    style={{ height: `${Math.max(15, (pt.count || 1) * 20)}%` }}
                    className="w-full bg-emerald-500 rounded-t-sm"
                  />
                  <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono truncate">{pt.date}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* CHART 3: Top Topic Practice Distribution */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Code className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            3. Top Topic Distribution & Understanding
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          {!analytics.topTopics.length ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2 text-center">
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
                        <span className="text-slate-800 dark:text-slate-200 font-semibold">{t.topic}</span>
                        {t.isEvaluated ? (
                          <Badge variant="success" className="text-[9px] py-0">
                            Evaluated (&ge; 3 solved)
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[9px] py-0 text-slate-500 dark:text-slate-400">
                            Sample &lt; 3
                          </Badge>
                        )}
                      </div>
                      <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                        {t.solvedCount} solved {t.avgUnderstandingScore !== undefined ? `(${t.avgUnderstandingScore}% avg score)` : ""}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all duration-500 rounded-full"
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
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Brain className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            4. Understanding Score Trend
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          {!analytics.understandingScoreTrend.length ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
              Complete Understanding Checks to view your understanding score trend line.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-28 w-full pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
              {analytics.understandingScoreTrend.map((pt, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[9px] font-mono text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    {pt.score}%
                  </span>
                  <div
                    style={{ height: `${Math.max(10, pt.score || 0)}%` }}
                    className="w-full bg-blue-600 rounded-t-sm"
                    title={`${pt.label}: ${pt.score}%`}
                  />
                  <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono truncate">{pt.date}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* CHART 5: Mastery Score Trend */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            5. Mastery Score Trend
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          {!analytics.masteryTrend.length ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
              Complete verifications to build your historical mastery score trend.
            </p>
          ) : (
            <div className="flex items-end gap-2 h-28 w-full pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
              {analytics.masteryTrend.map((pt, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[9px] font-mono text-indigo-600 dark:text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    {pt.score}%
                  </span>
                  <div
                    style={{ height: `${Math.max(10, pt.score || 0)}%` }}
                    className="w-full bg-indigo-600 rounded-t-sm"
                  />
                  <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono truncate">{pt.date}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
