"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Brain, CheckCircle2, ArrowRight } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { VerificationDto } from "@/server/services/verification.service";

export default function VerificationHistoryPage() {
  const { getToken } = useAuth();
  const [history, setHistory] = useState<VerificationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.verifications.getUserVerifications(getToken);
      setHistory(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load verification history";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Brain className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            Understanding Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Log of completed Understanding Checks and algorithmic evaluations.
          </p>
        </div>

        <Button asChild size="sm" className="gap-2 self-start sm:self-auto text-xs">
          <Link href="/app/verify">
            <Brain className="h-3.5 w-3.5" />
            New Understanding Check
          </Link>
        </Button>
      </div>

      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Completed Understanding Checks
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : error ? (
            <div className="p-6 text-center text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40">{error}</div>
          ) : !history.length ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 space-y-3">
              <p>No completed Understanding Checks found.</p>
              <Button asChild size="sm" className="text-xs">
                <Link href="/app/verify">Start Understanding Check Now</Link>
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {history.map((v) => {
                const dateStr = new Date(v.createdAt).toLocaleDateString();

                return (
                  <div
                    key={v.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="space-y-0.5 min-w-0 pr-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
                          {v.problemTitle}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {v.difficulty || "Medium"}
                        </Badge>
                        {v.verificationStatus === "COMPLETED" ? (
                          <Badge variant="success" className="gap-1 text-[10px]">
                            <CheckCircle2 className="h-3 w-3" />
                            Completed
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px]">
                            {v.verificationStatus.replace(/_/g, " ")}
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono block">
                        Completed on {dateStr}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 self-end sm:self-auto">
                      {v.understandingScore !== undefined && (
                        <div className="text-right">
                          <span className="text-base font-bold text-blue-600 dark:text-blue-400 block">
                            {v.understandingScore}%
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">Understanding</span>
                        </div>
                      )}

                      <Button asChild variant="outline" size="sm" className="gap-1 text-xs h-8">
                        <Link href={`/app/verify?problem=${encodeURIComponent(v.problemSlug || v.problemTitle)}`}>
                          <span>View / Retry</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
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
