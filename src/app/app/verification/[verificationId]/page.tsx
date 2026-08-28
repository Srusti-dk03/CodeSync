"use client";

import { useEffect, useState, useCallback, use } from "react";
import { useAuth } from "@/context/auth-context";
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
        <Button asChild variant="ghost" size="sm" className="gap-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Link href="/app/verification">
            <ArrowLeft className="h-4 w-4" />
            Back to Understanding Center
          </Link>
        </Button>
        <Card className="border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20 p-8 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-red-600 dark:text-red-400 mx-auto" />
          <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">Understanding Check Not Found</CardTitle>
          <CardDescription className="text-xs text-slate-600 dark:text-slate-400">
            {error || "Access denied or record does not exist."}
          </CardDescription>
        </Card>
      </div>
    );
  }

  const dateStr = new Date(verification.createdAt).toLocaleString();

  return (
    <div className="space-y-6 max-w-4xl mx-auto py-2">
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
          <Link href="/app/verification">
            <ArrowLeft className="h-4 w-4" />
            Back to Understanding Center
          </Link>
        </Button>
      </div>

      {/* Header Card */}
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">
                  {verification.difficulty || "Medium"}
                </Badge>
                {verification.verificationStatus === "COMPLETED" ? (
                  <Badge variant="success" className="gap-1 text-[10px]">
                    <CheckCircle2 className="h-3 w-3" />
                    Completed
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-[10px]">
                    {verification.verificationStatus.replace(/_/g, " ")}
                  </Badge>
                )}
              </div>

              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {verification.problemTitle}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Completed on {dateStr}
              </p>
            </div>

            {verification.understandingScore !== undefined && (
              <div className="text-left md:text-right shrink-0">
                <span className="text-3xl font-extrabold text-blue-600 dark:text-blue-400 block">
                  {verification.understandingScore}%
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Understanding Score
                </span>
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Category Breakdown & Strengths/Weaknesses */}
      {verification.evaluation && (
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardHeader className="p-5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Brain className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Category Breakdown & Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Concept</span>
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {verification.evaluation.concept}%
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Approach</span>
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {verification.evaluation.approach}%
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Complexity</span>
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {verification.evaluation.complexity}%
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Edge Cases</span>
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {verification.evaluation.edgeCases}%
                </span>
              </div>
            </div>

            {/* Strengths & Improvements */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              {verification.evaluation.strengths && verification.evaluation.strengths.length > 0 && (
                <div className="p-3.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 space-y-1.5">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 text-[11px]">
                    <Check className="h-3.5 w-3.5" />
                    What you understood well
                  </span>
                  <ul className="space-y-1 text-slate-800 dark:text-slate-200 list-disc list-inside text-[11px] leading-relaxed">
                    {verification.evaluation.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {verification.evaluation.areasToImprove && verification.evaluation.areasToImprove.length > 0 && (
                <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 space-y-1.5">
                  <span className="font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5 text-[11px]">
                    <HelpCircle className="h-3.5 w-3.5" />
                    What you should improve
                  </span>
                  <ul className="space-y-1 text-slate-800 dark:text-slate-200 list-disc list-inside text-[11px] leading-relaxed">
                    {verification.evaluation.areasToImprove.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Evaluator Feedback */}
            {verification.evaluation.feedback && (
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <span className="font-semibold text-slate-900 dark:text-slate-100 block mb-1 text-[11px]">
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
