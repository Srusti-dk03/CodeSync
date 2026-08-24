"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Code2,
  ArrowRight,
  AlertCircle,
  Loader2,
  Check,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  Clock,
  CheckCircle2,
  Lock,
  RotateCcw,
} from "lucide-react";
import type {
  LeetCodeProfileResponseDto,
  VerificationSessionStatusDto,
} from "@/server/services/leetcode.service";

interface LeetCodeConnectCardProps {
  initialPendingProfile?: LeetCodeProfileResponseDto | null;
  onStartVerification: (username: string) => Promise<VerificationSessionStatusDto>;
  onCheckStatus: () => Promise<VerificationSessionStatusDto>;
  onRegenerateProblem: () => Promise<VerificationSessionStatusDto>;
  onCancelVerification: () => Promise<void>;
  onVerificationSuccess: (profile: LeetCodeProfileResponseDto) => void;
}

export function LeetCodeConnectCard({
  initialPendingProfile,
  onStartVerification,
  onCheckStatus,
  onRegenerateProblem,
  onCancelVerification,
  onVerificationSuccess,
}: LeetCodeConnectCardProps) {
  const [step, setStep] = useState<
    "ENTER_USERNAME" | "EXPLAIN_FLOW" | "VERIFYING" | "EXPIRED" | "LOCKED"
  >("ENTER_USERNAME");

  const [username, setUsername] = useState(initialPendingProfile?.username || "");
  const [sessionData, setSessionData] = useState<VerificationSessionStatusDto | null>(null);

  const [secondsRemaining, setSecondsRemaining] = useState<number>(180);
  const [loading, setLoading] = useState(false);
  const [checkingSubmission, setCheckingSubmission] = useState(false);
  const [isSubmissionDetected, setIsSubmissionDetected] = useState(false);
  const [isVerifiedSuccess, setIsVerifiedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isPollingRef = useRef(false);

  // Clear all timers safely
  const clearTimers = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    isPollingRef.current = false;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  // Handle countdown calculation based on session expiresAt
  const startCountdown = useCallback((expiresAtStr?: string | Date) => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    if (!expiresAtStr) {
      setSecondsRemaining(180);
      return;
    }

    const targetTime = new Date(expiresAtStr).getTime();

    const updateTimer = () => {
      const diff = Math.max(0, Math.floor((targetTime - Date.now()) / 1000));
      setSecondsRemaining(diff);
      if (diff <= 0) {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
      }
    };

    updateTimer();
    countdownIntervalRef.current = setInterval(updateTimer, 1000);
  }, []);

  // Start 3-second polling loop
  const startPolling = useCallback(() => {
    if (isPollingRef.current || pollingIntervalRef.current) return;
    isPollingRef.current = true;

    const poll = async () => {
      try {
        setCheckingSubmission(true);
        const statusRes = await onCheckStatus();
        setSessionData(statusRes);

        if (statusRes.status === "VERIFIED") {
          setIsSubmissionDetected(true);
          setIsVerifiedSuccess(true);
          clearTimers();

          if (statusRes.profile) {
            setTimeout(() => {
              onVerificationSuccess(statusRes.profile!);
            }, 1200);
          }
          return;
        }

        if (statusRes.detectedSubmission) {
          setIsSubmissionDetected(true);
        }

        if (statusRes.status === "EXPIRED") {
          clearTimers();
          setStep("EXPIRED");
          return;
        }

        if (statusRes.status === "LOCKED") {
          clearTimers();
          setStep("LOCKED");
          return;
        }

        if (statusRes.timeRemainingSeconds !== undefined) {
          setSecondsRemaining(statusRes.timeRemainingSeconds);
        }
      } catch (err: unknown) {
        console.warn("Verification polling error:", err);
      } finally {
        setCheckingSubmission(false);
      }
    };

    // Initial check immediately, then every 3 seconds
    poll();
    pollingIntervalRef.current = setInterval(poll, 3000);
  }, [clearTimers, onCheckStatus, onVerificationSuccess]);

  // Handle initial step from username submit
  const handleUsernameSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!username.trim()) {
      setError("Please enter a valid LeetCode username");
      return;
    }
    setError(null);
    setStep("EXPLAIN_FLOW");
  };

  // Start verification session
  const handleStartVerification = async () => {
    try {
      setLoading(true);
      setError(null);
      setIsSubmissionDetected(false);
      setIsVerifiedSuccess(false);

      const res = await onStartVerification(username.trim());
      setSessionData(res);

      if (res.status === "LOCKED") {
        setStep("LOCKED");
        return;
      }

      if (res.status === "VERIFIED" && res.profile) {
        setIsVerifiedSuccess(true);
        onVerificationSuccess(res.profile);
        return;
      }

      setStep("VERIFYING");
      startCountdown(res.expiresAt);
      startPolling();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "We couldn't connect that LeetCode account.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  // Regenerate problem if user needs a different one
  const handleRegenerateProblem = async () => {
    try {
      setLoading(true);
      setError(null);
      setIsSubmissionDetected(false);
      clearTimers();

      const res = await onRegenerateProblem();
      setSessionData(res);
      startCountdown(res.expiresAt);
      startPolling();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to generate replacement problem.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  // Format seconds to mm:ss
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remainder.toString().padStart(2, "0")}`;
  };

  // Cancel and reset
  const handleCancel = async () => {
    clearTimers();
    try {
      await onCancelVerification();
    } catch {
      // ignore
    }
    setStep("ENTER_USERNAME");
    setError(null);
    setIsSubmissionDetected(false);
    setIsVerifiedSuccess(false);
  };

  // ==========================================
  // VIEW: LOCKED (3 Failed Attempts)
  // ==========================================
  if (step === "LOCKED") {
    return (
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs max-w-xl mx-auto my-6">
        <CardHeader className="text-center p-6 pb-2 space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <Badge variant="destructive" className="mb-1 text-[10px]">
              Verification Temporarily Locked
            </Badge>
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Maximum Attempts Reached
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              You&apos;ve used all 3 verification attempts. For account security, verification is locked for 24 hours.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-6 py-4 text-xs">
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-800 text-center space-y-1">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              Available again after:
            </span>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {sessionData?.lockedUntil
                ? new Date(sessionData.lockedUntil).toLocaleString()
                : "24 hours from your last attempt"}
            </p>
          </div>
        </CardContent>

        <CardFooter className="p-6 pt-2 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setStep("ENTER_USERNAME")}
            className="text-xs"
          >
            Change Username
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // ==========================================
  // VIEW: EXPIRED ATTEMPT
  // ==========================================
  if (step === "EXPIRED") {
    const attemptCount = sessionData?.failureCount || 1;
    return (
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs max-w-xl mx-auto my-6">
        <CardHeader className="text-center p-6 pb-2 space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <Badge variant="warning" className="mb-1 text-[10px]">
              Attempt Expired
            </Badge>
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Verification Attempt Expired
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              You didn&apos;t submit an accepted solution for the assigned problem within the 3-minute window.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-6 py-4 text-xs">
          <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
              Attempt Usage:
            </span>
            <Badge variant="outline" className="text-xs font-semibold">
              Attempt {attemptCount} of 3
            </Badge>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
            Clicking &quot;Try Again&quot; will assign a new problem and start a fresh 3-minute timer.
          </p>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </CardContent>

        <CardFooter className="p-6 pt-2 flex flex-col sm:flex-row gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCancel}
            disabled={loading}
            className="w-full sm:w-auto text-xs"
          >
            Change Username
          </Button>
          <Button
            type="button"
            onClick={handleStartVerification}
            disabled={loading}
            className="w-full sm:flex-1 h-9 gap-2 font-medium bg-blue-600 hover:bg-blue-700 text-white text-xs"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Generating New Problem...
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                Try Again with New Problem
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // ==========================================
  // VIEW: ACTIVE VERIFICATION IN PROGRESS
  // ==========================================
  if (step === "VERIFYING" && sessionData?.assignedProblem) {
    const problem = sessionData.assignedProblem;
    const problemUrl = problem.url || `https://leetcode.com/problems/${problem.titleSlug}/`;

    return (
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs max-w-xl mx-auto my-6">
        <CardHeader className="text-center p-6 pb-2 space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/50">
            {isVerifiedSuccess ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ) : isSubmissionDetected ? (
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
          </div>
          <div>
            <Badge variant="accent" className="mb-1 text-[10px]">
              Verification in Progress • Attempt {sessionData.attemptNumber || 1} of 3
            </Badge>
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Verify Ownership for @{sessionData.username}
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-md mx-auto">
              Submit an accepted solution for the assigned problem before time expires.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-6 py-3 text-xs">
          {/* Assigned Problem Card */}
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  Assigned Problem
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  #{problem.frontendQuestionId || problem.questionId} — {problem.title}
                </h3>
              </div>
              <Badge
                variant={
                  problem.difficulty?.toLowerCase() === "easy"
                    ? "success"
                    : problem.difficulty?.toLowerCase() === "medium"
                    ? "warning"
                    : "destructive"
                }
                className="text-[10px] shrink-0"
              >
                {problem.difficulty || "Easy"}
              </Badge>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                asChild
                size="sm"
                className="h-8 gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-xs"
              >
                <a href={problemUrl} target="_blank" rel="noopener noreferrer">
                  Open Problem on LeetCode
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </div>
          </div>

          {/* Countdown Timer & Live Submission Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Timer Box */}
            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Clock
                  className={`h-4 w-4 ${
                    secondsRemaining < 30
                      ? "text-red-500 animate-pulse"
                      : "text-slate-400"
                  }`}
                />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Time Remaining:
                </span>
              </div>
              <span
                className={`font-mono text-sm font-bold ${
                  secondsRemaining < 30
                    ? "text-red-600 dark:text-red-400"
                    : "text-slate-900 dark:text-slate-100"
                }`}
                aria-live="polite"
              >
                {formatTime(secondsRemaining)}
              </span>
            </div>

            {/* Submission Status Box */}
            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Status:
              </span>
              <div className="flex items-center gap-1.5">
                {isVerifiedSuccess ? (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Check className="h-3.5 w-3.5" />
                    Verified!
                  </span>
                ) : isSubmissionDetected ? (
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Verifying...
                  </span>
                ) : (
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    {checkingSubmission && (
                      <span className="h-2 w-2 rounded-full bg-blue-500 animate-ping" />
                    )}
                    Waiting for submit...
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Status Message / Hint */}
          <div className="p-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Already solved this problem before?
            </span>{" "}
            You can simply submit any valid solution again on LeetCode. We detect the new submission in real-time.
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </CardContent>

        <CardFooter className="p-6 pt-2 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCancel}
            disabled={loading || isVerifiedSuccess}
            className="text-xs text-slate-500 hover:text-slate-700"
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRegenerateProblem}
            disabled={loading || isVerifiedSuccess}
            className="text-xs gap-1.5"
            title="Get a different problem if this one has issues (does not consume an attempt)"
          >
            <RotateCcw className="h-3 w-3" />
            Switch Problem
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // ==========================================
  // VIEW: EXPLAIN FLOW (Confirmation Screen)
  // ==========================================
  if (step === "EXPLAIN_FLOW") {
    return (
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs max-w-xl mx-auto my-6">
        <CardHeader className="text-center p-6 pb-2 space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <Badge variant="accent" className="mb-1 text-[10px]">
              Fast Account Verification
            </Badge>
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Verify your LeetCode Account
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Connecting @{username.trim()}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-6 py-4 text-xs">
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
              How it works:
            </h4>
            <ol className="list-decimal pl-4 space-y-1.5 text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
              <li>CodeSync will assign you a temporary, open LeetCode problem.</li>
              <li>You&apos;ll have <strong>3 minutes</strong> to submit an accepted solution on LeetCode.</li>
              <li>We&apos;ll automatically detect your submission and connect your profile.</li>
            </ol>
          </div>

          <div className="rounded-lg bg-emerald-50/60 dark:bg-emerald-950/30 p-3 border border-emerald-200/60 dark:border-emerald-900/40 text-[11px] text-emerald-800 dark:text-emerald-300">
            ✓ No need to edit your LeetCode profile settings or share passwords.
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </CardContent>

        <CardFooter className="p-6 pt-2 flex flex-col sm:flex-row gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setStep("ENTER_USERNAME");
              setError(null);
            }}
            disabled={loading}
            className="w-full sm:w-auto text-xs"
          >
            Change Username
          </Button>

          <Button
            type="button"
            onClick={handleStartVerification}
            disabled={loading}
            className="w-full sm:flex-1 h-9 gap-2 font-medium bg-blue-600 hover:bg-blue-700 text-white text-xs"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Assigning Problem...
              </>
            ) : (
              <>
                Start Verification
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // ==========================================
  // VIEW: ENTER USERNAME (Default)
  // ==========================================
  return (
    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs max-w-xl mx-auto my-6">
      <CardHeader className="text-center p-6 pb-2 space-y-2">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
          <Code2 className="h-5 w-5" />
        </div>
        <div>
          <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
            Connect LeetCode Account
          </CardTitle>
          <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-sm mx-auto">
            Connect your public LeetCode profile to automatically sync your problem solving.
          </CardDescription>
        </div>
      </CardHeader>

      <form onSubmit={handleUsernameSubmit}>
        <CardContent className="space-y-3 px-6 py-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              LeetCode Username
            </label>
            <Input
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError(null);
              }}
              placeholder="e.g. neal_wu"
              disabled={loading}
              className="h-9"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Enter your public handle. Passwords or session cookies are never requested.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </CardContent>

        <CardFooter className="p-6 pt-2">
          <Button
            type="submit"
            className="w-full h-9 gap-2 text-xs"
            disabled={loading || !username.trim()}
          >
            Continue
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

