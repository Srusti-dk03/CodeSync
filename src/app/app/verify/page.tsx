"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Brain,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Sparkles,
  RotateCcw,
  Check,
  HelpCircle,
  Code2,
  Layers,
} from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { VerificationDto, AnswerSubmissionResultDto } from "@/server/services/verification.service";
import { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";

function VerifyContent() {
  const { getToken } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();

  const problemSlugParam = searchParams.get("problem");

  const [verification, setVerification] = useState<VerificationDto | null>(null);
  const [recentSubmissions, setRecentSubmissions] = useState<
    Array<{ title: string; titleSlug: string; statusDisplay: string; timestamp: number }>
  >([]);
  const [answerInput, setAnswerInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch recent solved problems when no problem parameter is provided
  const loadRecentProblems = useCallback(async () => {
    try {
      setLoadingProfile(true);
      setError(null);
      const profile = await api.leetcode.getProfile(getToken);
      if (profile && "recentSubmissions" in profile && profile.recentSubmissions) {
        // Deduplicate submissions by titleSlug, keeping the newest submission first
        const uniqueMap = new Map<string, (typeof profile.recentSubmissions)[0]>();
        for (const sub of profile.recentSubmissions) {
          if (sub.titleSlug && !uniqueMap.has(sub.titleSlug)) {
            uniqueMap.set(sub.titleSlug, sub);
          }
        }
        setRecentSubmissions(Array.from(uniqueMap.values()));
      }
    } catch (err: unknown) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to load recent solved problems. Please connect or sync your LeetCode profile."
      );
    } finally {
      setLoadingProfile(false);
    }
  }, [getToken]);

  // Initialize or load check session when problem query param is present
  const initSession = useCallback(
    async (slugToUse: string) => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.verifications.create(
          { problemTitle: slugToUse, problemSlug: slugToUse },
          getToken
        );
        setVerification(res);
        setAnswerInput("");
      } catch (err: unknown) {
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
            ? err.message
            : "Failed to initialize Understanding Check"
        );
      } finally {
        setLoading(false);
      }
    },
    [getToken]
  );

  useEffect(() => {
    if (problemSlugParam) {
      initSession(problemSlugParam);
    } else {
      setVerification(null);
      loadRecentProblems();
    }
  }, [problemSlugParam, initSession, loadRecentProblems]);

  // Submit current answer and get next adaptive question or result
  const handleAnswerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verification) return;

    if (!answerInput.trim()) {
      setError("Please provide an answer before continuing.");
      return;
    }

    const currentQuestions = verification.questions || [];
    const answeredCount = verification.answers?.length || 0;
    const currentQ = currentQuestions[answeredCount] || currentQuestions[currentQuestions.length - 1];

    if (!currentQ) return;

    try {
      setSubmitting(true);
      setError(null);

      const res: AnswerSubmissionResultDto = await api.verifications.submitAnswer(
        verification.id,
        currentQ.id,
        answerInput.trim(),
        getToken
      );

      setVerification(res.verification);
      setAnswerInput("");
    } catch (err: unknown) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to submit answer"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // 1. RECENT PROBLEMS SELECTOR VIEW (When no ?problem= parameter is passed)
  if (!problemSlugParam) {
    return (
      <div className="space-y-6 max-w-2xl mx-auto py-4">
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Brain className="h-5 w-5 text-amber-500" />
              Select a Problem for Understanding Check
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Choose a recently solved LeetCode problem to test your algorithmic reasoning.
            </p>
          </div>

          <Button asChild variant="outline" size="sm">
            <Link href="/app/verification">Understanding History</Link>
          </Button>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 p-3 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center justify-between">
              <span>Recently Solved LeetCode Problems</span>
              <span className="text-xs font-normal text-neutral-400">Newest First</span>
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0">
            {loadingProfile ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : !recentSubmissions.length ? (
              <div className="p-8 text-center text-xs text-neutral-500 space-y-3">
                <p>No recent solved problems found on your LeetCode profile.</p>
                <Button asChild size="sm" variant="outline">
                  <Link href="/app">Return to Dashboard & Sync</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                {recentSubmissions.map((sub, idx) => {
                  const dateStr = sub.timestamp
                    ? new Date(sub.timestamp * 1000).toLocaleDateString()
                    : "Recently solved";

                  return (
                    <div
                      key={`${sub.titleSlug}-${idx}`}
                      className="p-4 flex items-center justify-between hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-900 dark:text-neutral-100 text-sm">
                            {sub.title}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {sub.statusDisplay}
                          </Badge>
                        </div>
                        <span className="text-[11px] text-neutral-400 font-mono block">
                          Solved on {dateStr}
                        </span>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => router.push(`/app/verify?problem=${encodeURIComponent(sub.titleSlug)}`)}
                        className="gap-1.5 text-xs bg-amber-500 hover:bg-amber-600 text-white"
                      >
                        <Brain className="h-3.5 w-3.5" />
                        Check Understanding
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // 2. LOADING STATE VIEW
  if (loading) {
    return (
      <div className="space-y-6 max-w-2xl mx-auto py-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const isCompleted = verification?.verificationStatus === "COMPLETED" && verification.evaluation;
  const questions = verification?.questions || [];
  const answers = verification?.answers || [];
  const answeredCount = answers.length;
  const totalQuestions = 4;
  const currentQ = questions[answeredCount] || questions[questions.length - 1];

  return (
    <div className="space-y-6 max-w-2xl mx-auto py-4">
      {/* Top Breadcrumb Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Brain className="h-5 w-5 text-amber-500" />
            Understanding Check
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Test your algorithmic reasoning for &ldquo;{verification?.problemTitle || problemSlugParam}&rdquo;.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/app/verify">Choose Another Problem</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/app/verification">History</Link>
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 p-3 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* COMPLETED RESULT VIEW */}
      {isCompleted && verification.evaluation ? (
        <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          <CardHeader className="text-center p-6 pb-4 border-b border-neutral-100 dark:border-neutral-800">
            <Badge variant="accent" className="mx-auto mb-2 text-[10px]">
              Check Completed
            </Badge>
            <CardTitle className="text-3xl font-extrabold text-amber-500 tracking-tight">
              {verification.evaluation.overallScore}%
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500 mt-1">
              Overall Understanding Score for &ldquo;{verification.problemTitle}&rdquo;
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            {/* Category Score Breakdown Bars */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 block">
                Category Breakdown
              </span>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[11px] text-neutral-500 block">Concept</span>
                  <span className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                    {verification.evaluation.concept}%
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[11px] text-neutral-500 block">Approach</span>
                  <span className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                    {verification.evaluation.approach}%
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[11px] text-neutral-500 block">Complexity</span>
                  <span className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                    {verification.evaluation.complexity}%
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[11px] text-neutral-500 block">Edge Cases</span>
                  <span className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                    {verification.evaluation.edgeCases}%
                  </span>
                </div>
              </div>
            </div>

            {/* Strengths & Areas to Improve */}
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

            {/* Feedback Summary */}
            {verification.evaluation.feedback && (
              <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-300">
                <span className="font-semibold text-neutral-900 dark:text-neutral-100 block mb-1">
                  Evaluator Summary
                </span>
                <p>{verification.evaluation.feedback}</p>
              </div>
            )}
          </CardContent>

          <CardFooter className="p-6 pt-0 flex gap-3">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/app/verify">Verify Another Problem</Link>
            </Button>
            <Button asChild size="sm" className="w-full">
              <Link href="/app">Back to Dashboard</Link>
            </Button>
          </CardFooter>
        </Card>
      ) : currentQ ? (
        /* ACTIVE STEP-BY-STEP QUESTION VIEW */
        <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
          <CardHeader className="p-6 pb-4 border-b border-neutral-100 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                Question {Math.min(answeredCount + 1, totalQuestions)} of {totalQuestions}
              </span>
              <Badge variant="outline" className="text-[10px]">
                {currentQ.category}
              </Badge>
            </div>
            <CardTitle className="text-base font-bold text-neutral-900 dark:text-neutral-100 mt-3 leading-snug">
              {currentQ.text}
            </CardTitle>
          </CardHeader>

          <form onSubmit={handleAnswerSubmit}>
            <CardContent className="p-6 space-y-3">
              <textarea
                value={answerInput}
                onChange={(e) => {
                  setAnswerInput(e.target.value);
                  setError(null);
                }}
                placeholder="Explain your approach, complexity, or reasoning in your own words..."
                rows={5}
                disabled={submitting}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-3.5 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </CardContent>

            <CardFooter className="p-6 pt-0 flex justify-end">
              <Button
                type="submit"
                disabled={submitting || !answerInput.trim()}
                className="h-10 px-6 gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing Answer...
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </CardFooter>
          </form>
        </Card>
      ) : (
        <div className="p-6 text-center text-xs text-neutral-500 space-y-3">
          <p>Unable to load question for this problem.</p>
          <Button variant="outline" size="sm" onClick={() => router.push("/app/verify")}>
            Choose Another Problem
          </Button>
        </div>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-neutral-500">Loading Understanding Check...</div>}>
      <VerifyContent />
    </Suspense>
  );
}
