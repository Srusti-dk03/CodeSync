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
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm max-w-xl mx-auto my-8">
        <CardHeader className="text-center p-8 pb-4 space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <Badge variant="outline" className="mb-2 text-[10px] text-amber-600 border-amber-300 dark:text-amber-400">
              Verify LeetCode Ownership
            </Badge>
            <CardTitle className="text-xl font-bold text-neutral-900 dark:text-neutral-50">
              We found your LeetCode profile: @{pendingData.username}
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-md mx-auto">
              To prove that you control this profile, follow the instructions below:
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 px-8 py-4 text-xs">
          {/* Instructions List */}
          <div className="bg-neutral-50 dark:bg-neutral-950 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 space-y-2">
            <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
              Instructions:
            </span>
            <ol className="list-decimal pl-4 space-y-1 text-neutral-600 dark:text-neutral-400">
              <li>Open LeetCode Profile Settings.</li>
              <li>Open the <strong>Websites</strong> section.</li>
              <li>Temporarily add the verification URL below.</li>
              <li>Save your LeetCode profile.</li>
              <li>Return here and click <strong>&quot;Verify Profile&quot;</strong>.</li>
            </ol>
          </div>

          {/* Verification URL Input & Copy Button */}
          {isExpired ? (
            <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-center space-y-3">
              <p className="text-xs text-red-600 dark:text-red-400 font-semibold">
                Your verification link has expired.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleConnectSubmit()}
                disabled={loading}
                className="gap-2 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Generate New Verification Link
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="font-medium text-neutral-700 dark:text-neutral-300 block">
                Verification URL:
              </label>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={verificationUrl}
                  className="font-mono text-xs h-9 selection:bg-amber-200"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyUrl}
                  className="h-9 shrink-0 gap-1.5 text-xs px-3"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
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
            <div className="flex items-start gap-2 rounded-md bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </CardContent>

        <CardFooter className="p-8 pt-2 flex flex-col sm:flex-row gap-3">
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
            className="w-full sm:flex-1 h-10 gap-2 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            disabled={loading || isExpired}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking Public LeetCode Profile...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                Verify Profile
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm max-w-xl mx-auto my-8">
      <CardHeader className="text-center p-8 space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-sm">
          <Code2 className="h-6 w-6" />
        </div>
        <div>
          <CardTitle className="text-xl font-bold text-neutral-900 dark:text-neutral-50">
            Connect LeetCode
          </CardTitle>
          <CardDescription className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
            Connect your LeetCode profile to automatically sync your coding activity.
          </CardDescription>
        </div>
      </CardHeader>

      <form onSubmit={handleConnectSubmit}>
        <CardContent className="space-y-4 px-8">
          <div className="space-y-2">
            <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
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
              className="h-10"
            />
            <p className="text-[11px] text-neutral-500">
              Enter your public LeetCode handle. Passwords or session cookies are never requested.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </CardContent>

        <CardFooter className="p-8 pt-4">
          <Button
            type="submit"
            className="w-full h-10 gap-2"
            disabled={loading || !username.trim()}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Looking up LeetCode profile...
              </>
            ) : (
              <>
                Connect LeetCode
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
