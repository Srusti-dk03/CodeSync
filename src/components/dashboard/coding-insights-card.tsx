"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, ArrowRight, CheckCircle2, AlertCircle, HelpCircle } from "lucide-react";
import { api } from "@/lib/api/client";
import { AIInsightDto } from "@/server/services/ai-insights.service";

export function CodingInsightsCard() {
  const { getToken } = useAuth();
  const [insights, setInsights] = useState<AIInsightDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.insights.get(getToken)
      .then((res) => setInsights(res))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [getToken]);

  if (loading) {
    return (
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardContent className="p-5">
          <Skeleton className="h-20 w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  if (!insights || !insights.hasEnoughData) {
    return (
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-4 sm:p-5 pb-2">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            Coding Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 sm:px-5 pb-5 pt-1 space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {insights?.summary || "Complete Understanding Checks to unlock personalized practice insights."}
          </p>
          <Button asChild size="sm" variant="outline" className="text-xs w-full justify-center">
            <Link href="/app/verify">Start Understanding Check</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const strongText = insights.strengths?.[0] || "Solid practice fundamentals";
  const weakText = insights.weakAreas?.[0] || "Explore additional problem topics";
  const recText = insights.recommendations?.[0] || insights.difficultyRecommendation || "Solve 2 Medium problems";

  return (
    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
      <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 dark:border-slate-800 flex flex-row items-center justify-between">
        <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          Coding Insights
        </CardTitle>
        <Badge variant="outline" className="text-[10px]">
          AI Analysis
        </Badge>
      </CardHeader>

      <CardContent className="p-4 space-y-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/60 space-y-0.5">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 text-[11px]">
            <CheckCircle2 className="h-3 w-3" />
            Strong in:
          </span>
          <p className="text-slate-800 dark:text-slate-200 text-[11px] leading-snug pl-4">{strongText}</p>
        </div>

        <div className="p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/60 space-y-0.5">
          <span className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5 text-[11px]">
            <AlertCircle className="h-3 w-3" />
            Work on:
          </span>
          <p className="text-slate-800 dark:text-slate-200 text-[11px] leading-snug pl-4">{weakText}</p>
        </div>

        <div className="p-2.5 rounded-lg bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 space-y-0.5">
          <span className="font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1.5 text-[11px]">
            <HelpCircle className="h-3 w-3" />
            Recommended next:
          </span>
          <p className="text-slate-800 dark:text-slate-200 text-[11px] leading-snug pl-4">{recText}</p>
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0">
        <Button asChild variant="ghost" size="sm" className="w-full gap-1 text-xs h-7 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Link href="/app/analytics">
            <span>View All Insights</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
