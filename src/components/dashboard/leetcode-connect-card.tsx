"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Code2, ArrowRight, AlertCircle, Loader2, Copy, Check, ShieldCheck, RefreshCw } from "lucide-react";
import type { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";

function getVerificationUrl(token: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${baseUrl.replace(/\/+$/, "")}/leetcode/verify/${token}`;
}

interface LeetCodeConnectCardProps {
  initialPendingProfile?: LeetCodeProfileResponseDto | null;
  onInitiateConnect: (username: string) => Promise<LeetCodeProfileResponseDto>;
  onVerify: () => Promise<LeetCodeProfileResponseDto>;
}

export function LeetCodeConnectCard({
  initialPendingProfile,
  onInitiateConnect,
  onVerify,
}: LeetCodeConnectCardProps) {
  const [step, setStep] = useState<"ENTER_USERNAME" | "VERIFY_OWNERSHIP">(
    initialPendingProfile?.verificationCode ? "VERIFY_OWNERSHIP" : "ENTER_USERNAME"
  );
  const [username, setUsername] = useState(initialPendingProfile?.username || "");
  const [pendingData, setPendingData] = useState<LeetCodeProfileResponseDto | null>(
    initialPendingProfile || null
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isExpired = pendingData?.verificationCodeExpiresAt
    ? new Date() > new Date(pendingData.verificationCodeExpiresAt)
    : false;

  const handleConnectSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!username.trim()) {
      setError("Please enter a valid LeetCode username");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await onInitiateConnect(username.trim());
      setPendingData(res);
      setStep("VERIFY_OWNERSHIP");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "We couldn't find that LeetCode profile.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyClick = async () => {
    try {
      setLoading(true);
      setError(null);
      await onVerify();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "The verification link was not found on your LeetCode profile. Make sure you added it to the Websites section and saved your profile, then try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const verificationUrl = pendingData?.verificationUrl ||
    (pendingData?.verificationCode ? getVerificationUrl(pendingData.verificationCode) : "");

  const handleCopyUrl = () => {
    if (!verificationUrl) return;
    navigator.clipboard.writeText(verificationUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (step === "VERIFY_OWNERSHIP" && pendingData) {
    return (
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs max-w-xl mx-auto my-6">
        <CardHeader className="text-center p-6 pb-2 space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <Badge variant="warning" className="mb-1 text-[10px]">
              Verify LeetCode Ownership
            </Badge>
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Found profile: @{pendingData.username}
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-md mx-auto">
              Follow these simple steps to verify you own this LeetCode profile:
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-6 py-3 text-xs">
          {/* Instructions List */}
          <div className="bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs block">
              Instructions:
            </span>
            <ol className="list-decimal pl-4 space-y-1 text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
              <li>Open your LeetCode Profile Settings.</li>
              <li>Go to the <strong>Websites</strong> section.</li>
              <li>Add the verification URL below temporarily.</li>
              <li>Save your LeetCode profile settings.</li>
              <li>Return here and click <strong>&quot;Verify Profile&quot;</strong>.</li>
            </ol>
          </div>

          {/* Verification URL Input & Copy Button */}
          {isExpired ? (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-center space-y-2">
              <p className="text-xs text-red-600 dark:text-red-400 font-semibold">
                Your verification link has expired.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleConnectSubmit()}
                disabled={loading}
                className="gap-1.5 text-xs"
              >
                <RefreshCw className="h-3 w-3" />
                Generate New Verification Link
              </Button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="font-medium text-slate-700 dark:text-slate-300 text-xs block">
                Verification URL:
              </label>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={verificationUrl}
                  className="font-mono text-xs h-9 bg-slate-50 dark:bg-slate-950 selection:bg-blue-100 dark:selection:bg-blue-950"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyUrl}
                  className="h-9 shrink-0 gap-1.5 text-xs px-3"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Copied ✓
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy URL
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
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
            onClick={handleVerifyClick}
            className="w-full sm:flex-1 h-9 gap-2 font-medium bg-emerald-600 hover:bg-emerald-700 text-white"
            disabled={loading || isExpired}
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Checking Public LeetCode Profile...
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" />
                Verify Profile
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    );
  }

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

      <form onSubmit={handleConnectSubmit}>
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
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Looking up LeetCode profile...
              </>
            ) : (
              <>
                Connect LeetCode
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
