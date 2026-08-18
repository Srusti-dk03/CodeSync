"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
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
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardContent className="p-6">
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!insights || !insights.hasEnoughData) {
    return (
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-purple-500" />
            Coding Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 pt-2 space-y-3">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {insights?.summary || "Keep solving and completing Understanding Checks to unlock personalized insights."}
          </p>
          <Button asChild size="sm" variant="outline" className="text-xs">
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
    <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
      <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-purple-500" />
          Coding Insights
        </CardTitle>
        <Badge variant="outline" className="text-[10px]">
          AI Analysis
        </Badge>
      </CardHeader>

      <CardContent className="p-4 space-y-3 text-xs">
        <div className="space-y-1">
          <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 text-[11px]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Strong in:
          </span>
          <p className="text-neutral-700 dark:text-neutral-300 pl-5">{strongText}</p>
        </div>

        <div className="space-y-1">
          <span className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 text-[11px]">
            <AlertCircle className="h-3.5 w-3.5" />
            Work on:
          </span>
          <p className="text-neutral-700 dark:text-neutral-300 pl-5">{weakText}</p>
        </div>

        <div className="space-y-1">
          <span className="font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5 text-[11px]">
            <HelpCircle className="h-3.5 w-3.5" />
            Recommended next:
          </span>
          <p className="text-neutral-700 dark:text-neutral-300 pl-5">{recText}</p>
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0">
        <Button asChild variant="ghost" size="sm" className="w-full gap-1.5 text-xs h-8">
          <Link href="/app/analytics">
            <span>View Insights</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
