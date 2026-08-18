"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Brain, RefreshCw, ArrowRight, Sparkles, LineChart } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { MasteryScoreDto, MasterySnapshotDto } from "@/server/services/mastery.service";
import { AIInsightDto } from "@/server/services/ai-insights.service";

export default function MasteryPage() {
  const { getToken } = useAuth();
  const [mastery, setMastery] = useState<MasteryScoreDto | null>(null);
  const [history, setHistory] = useState<MasterySnapshotDto[]>([]);
  const [insights, setInsights] = useState<AIInsightDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshingInsights, setRefreshingInsights] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [mRes, hRes, iRes] = await Promise.all([
        api.mastery.getScore(getToken),
        api.mastery.getHistory(getToken),
        api.insights.get(getToken),
      ]);
      setMastery(mRes);
      setHistory(hRes);
      setInsights(iRes);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load mastery data";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefreshInsights = async () => {
    try {
      setRefreshingInsights(true);
      const updated = await api.insights.refresh(getToken);
      setInsights(updated);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to refresh AI insights");
    } finally {
      setRefreshingInsights(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !mastery) {
    return (
      <div className="max-w-5xl p-6 text-center text-xs text-red-500 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-lg">
        {error || "Failed to load mastery score."}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Brain className="h-5 w-5 text-amber-500" />
            CodeSync Mastery Profile
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Deterministic understanding metric calculated from real verified solutions and problem-solving quality.
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="gap-2 shrink-0">
          <Link href="/app/verify">
            <span>Verify Solution</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* COLD START WARNING IF INSUFFICIENT DATA */}
      {!mastery.hasEnoughData ? (
        <Card className="border-amber-200 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/10 p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-600">
            <Brain className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              Mastery Score: Not Enough Data Yet
            </CardTitle>
            <CardDescription className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 max-w-md mx-auto">
              {mastery.interpretationText}
            </CardDescription>
          </div>
          <div className="pt-2">
            <Button asChild size="sm">
              <Link href="/app/verify">Complete Understanding Checks</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Main Mastery Header Card */}
          <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <CardHeader className="p-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="accent" className="text-[10px] py-0.5">
                      Deterministic Metric
                    </Badge>
                    <Badge
                      variant={
                        mastery.interpretation === "Strong"
                          ? "default"
                          : mastery.interpretation === "Developing"
                          ? "secondary"
                          : "outline"
                      }
                      className="text-[10px]"
                    >
                      {mastery.interpretation} Mastery
                    </Badge>
                  </div>

                  <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-xl">
                    {mastery.interpretationText}
                  </p>
                </div>

                <div className="text-left md:text-right shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-neutral-100 dark:border-neutral-800">
                  <span className="text-4xl font-extrabold text-amber-500 tracking-tight block">
                    {mastery.score}%
                  </span>
                  <span className="text-xs font-semibold text-neutral-500">
                    Overall Mastery Score
                  </span>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Component Score Breakdown Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <Card className="border-neutral-200 dark:border-neutral-800">
              <CardContent className="p-4 space-y-1.5">
                <span className="text-neutral-400 block text-[11px]">Understanding (40%)</span>
                <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                  {mastery.understandingScore}%
                </p>
                <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500" style={{ width: `${mastery.understandingScore}%` }} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-neutral-200 dark:border-neutral-800">
              <CardContent className="p-4 space-y-1.5">
                <span className="text-neutral-400 block text-[11px]">Difficulty (25%)</span>
                <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                  {mastery.difficultyScore}%
                </p>
                <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500" style={{ width: `${mastery.difficultyScore}%` }} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-neutral-200 dark:border-neutral-800">
              <CardContent className="p-4 space-y-1.5">
                <span className="text-neutral-400 block text-[11px]">Consistency & Streak (20%)</span>
                <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                  {mastery.consistencyScore}%
                </p>
                <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-500" style={{ width: `${mastery.consistencyScore}%` }} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-neutral-200 dark:border-neutral-800">
              <CardContent className="p-4 space-y-1.5">
                <span className="text-neutral-400 block text-[11px]">Challenges (15%)</span>
                <p className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                  {mastery.challengeScore}%
                </p>
                <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full bg-orange-500" style={{ width: `${mastery.challengeScore}%` }} />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Mastery History Trend Section */}
          <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
            <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <LineChart className="h-4 w-4 text-amber-500" />
                Mastery Score Trend History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {!history.length ? (
                <p className="text-xs text-neutral-500 text-center py-4">
                  More mastery history will appear as you complete more solution verifications.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-end gap-2 h-32 w-full pt-4 border-b border-neutral-200 dark:border-neutral-800 pb-2">
                    {history.map((h, idx) => {
                      const dateLabel = new Date(h.createdAt).toLocaleDateString(undefined, {
                        month: "numeric",
                        day: "numeric",
                      });
                      return (
                        <div
                          key={h.id || idx}
                          className="flex-1 flex flex-col items-center gap-1 group relative cursor-pointer"
                        >
                          <span className="text-[9px] font-mono text-neutral-500 opacity-0 group-hover:opacity-100 transition-opacity">
                            {h.score}%
                          </span>
                          <div
                            style={{ height: `${Math.max(10, h.score)}%` }}
                            className="w-full bg-amber-500 hover:bg-amber-400 rounded-t-sm transition-all"
                            title={`${dateLabel}: ${h.score}% Mastery`}
                          />
                          <span className="text-[9px] text-neutral-400 font-mono truncate">
                            {dateLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Gemini Qualitative Insights Card */}
          {insights && (
            <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-purple-500" />
                  Gemini Qualitative AI Insights
                </CardTitle>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefreshInsights}
                  disabled={refreshingInsights}
                  className="gap-1.5 text-xs h-8"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshingInsights ? "animate-spin" : ""}`} />
                  Refresh Insights
                </Button>
              </CardHeader>

              <CardContent className="p-6 space-y-4 text-xs">
                <p className="text-neutral-700 dark:text-neutral-300 font-medium">
                  {insights.summary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="p-3.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 space-y-2">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 block">
                      Strengths Identified:
                    </span>
                    <ul className="list-disc list-inside space-y-1 text-emerald-800 dark:text-emerald-300">
                      {insights.strengths.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 space-y-2">
                    <span className="font-semibold text-amber-700 dark:text-amber-400 block">
                      Practice Gaps / Weak Areas:
                    </span>
                    <ul className="list-disc list-inside space-y-1 text-amber-800 dark:text-amber-300">
                      {insights.weakAreas.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 space-y-1.5">
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                    Actionable Practice Recommendations:
                  </span>
                  <ul className="list-disc list-inside space-y-1 text-neutral-600 dark:text-neutral-400">
                    {insights.recommendations.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                  <p className="pt-2 font-medium text-amber-600 dark:text-amber-400">
                    Difficulty Recommendation: {insights.difficultyRecommendation}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
