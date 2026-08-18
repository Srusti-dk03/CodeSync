"use client";

import { useEffect, useState, useCallback, use } from "react";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Brain, CheckCircle2, AlertCircle, Check, HelpCircle } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { VerificationDto } from "@/server/services/verification.service";

export default function VerificationDetailPage({
  params,
}: {
  params: Promise<{ verificationId: string }>;
}) {
  const { verificationId } = use(params);
  const { getToken } = useAuth();

  const [verification, setVerification] = useState<VerificationDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadVerification = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.verifications.getVerificationById(verificationId, getToken);
      setVerification(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to load verification details";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [verificationId, getToken]);

  useEffect(() => {
    loadVerification();
  }, [loadVerification]);

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !verification) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href="/app/verification">
            <ArrowLeft className="h-4 w-4" />
            Back to Understanding Center
          </Link>
        </Button>
        <Card className="border-red-200 dark:border-red-900/50 bg-red-50/20 dark:bg-red-950/10 p-8 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
          <CardTitle className="text-base font-bold">Understanding Check Not Found</CardTitle>
          <CardDescription className="text-xs text-neutral-600 dark:text-neutral-400">
            {error || "Access denied or record does not exist."}
          </CardDescription>
        </Card>
      </div>
    );
  }

  const dateStr = new Date(verification.createdAt).toLocaleString();

  return (
    <div className="space-y-6 max-w-4xl mx-auto py-4">
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href="/app/verification">
            <ArrowLeft className="h-4 w-4" />
            Back to Understanding Center
          </Link>
        </Button>
      </div>

      {/* Header Card */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">
                  {verification.difficulty || "Medium"}
                </Badge>
                {verification.verificationStatus === "COMPLETED" ? (
                  <Badge variant="accent" className="gap-1 text-[10px]">
                    <CheckCircle2 className="h-3 w-3" />
                    Completed
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-[10px]">
                    {verification.verificationStatus.replace(/_/g, " ")}
                  </Badge>
                )}
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                {verification.problemTitle}
              </h2>
              <p className="text-xs text-neutral-500 font-mono">
                Completed on {dateStr}
              </p>
            </div>

            {verification.understandingScore !== undefined && (
              <div className="text-right shrink-0">
                <span className="text-3xl font-extrabold text-amber-500 block">
                  {verification.understandingScore}%
                </span>
                <span className="text-xs font-semibold text-neutral-500">
                  Understanding Score
                </span>
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Category Breakdown & Strengths/Weaknesses */}
      {verification.evaluation && (
        <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-4">
          <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Brain className="h-4 w-4 text-amber-500" />
              Category Breakdown & Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-500 block text-[11px]">Concept</span>
                <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  {verification.evaluation.concept}%
                </span>
              </div>
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-500 block text-[11px]">Approach</span>
                <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  {verification.evaluation.approach}%
                </span>
              </div>
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-500 block text-[11px]">Complexity</span>
                <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  {verification.evaluation.complexity}%
                </span>
              </div>
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-500 block text-[11px]">Edge Cases</span>
                <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  {verification.evaluation.edgeCases}%
                </span>
              </div>
            </div>

            {/* Strengths & Improvements */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {verification.evaluation.strengths && verification.evaluation.strengths.length > 0 && (
                <div className="p-3.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 space-y-1.5">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 text-[11px]">
                    <Check className="h-3.5 w-3.5" />
                    What you understood well
                  </span>
                  <ul className="space-y-1 text-emerald-950 dark:text-emerald-200 list-disc list-inside">
                    {verification.evaluation.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {verification.evaluation.areasToImprove && verification.evaluation.areasToImprove.length > 0 && (
                <div className="p-3.5 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 space-y-1.5">
                  <span className="font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5 text-[11px]">
                    <HelpCircle className="h-3.5 w-3.5" />
                    What you should improve
                  </span>
                  <ul className="space-y-1 text-amber-950 dark:text-amber-200 list-disc list-inside">
                    {verification.evaluation.areasToImprove.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Evaluator Feedback */}
            {verification.evaluation.feedback && (
              <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-300">
                <span className="font-semibold text-neutral-900 dark:text-neutral-100 block mb-1">
                  Evaluator Summary
                </span>
                <p>{verification.evaluation.feedback}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
