"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, CheckCircle2, Clock, Brain, Check } from "lucide-react";
import { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";
import { VerificationDto } from "@/server/services/verification.service";
import { api } from "@/lib/api/client";

interface RecentSubmissionsProps {
  profile: LeetCodeProfileResponseDto;
  verifications?: VerificationDto[];
}

export function RecentSubmissions({ profile, verifications: initialVerifications }: RecentSubmissionsProps) {
  const { getToken } = useAuth();
  const [verifications, setVerifications] = useState<VerificationDto[]>(initialVerifications || []);
  const submissions = profile.recentSubmissions || [];

  useEffect(() => {
    if (!initialVerifications) {
      api.verifications.getUserVerifications(getToken)
        .then((res) => setVerifications(res))
        .catch(() => null);
    }
  }, [getToken, initialVerifications]);

  if (!submissions.length) {
    return (
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="p-4 sm:p-5">
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Recent LeetCode Solutions
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No recent LeetCode solutions found. Complete a problem on LeetCode and click &quot;Sync Now&quot; to fetch your latest activity.
        </CardContent>
      </Card>
    );
  }

  const getRelativeTime = (timestamp: number) => {
    if (!timestamp) return "Recently";
    const now = Math.floor(Date.now() / 1000);
    const diff = now - timestamp;
    if (diff < 3600) return "Just now";
    if (diff < 86400) return "Today";
    if (diff < 172800) return "Yesterday";
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  return (
    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <CardHeader className="p-4 sm:p-5 pb-3 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Recent LeetCode Solutions
          </CardTitle>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Synchronized directly from your LeetCode profile.
          </p>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs min-w-[500px]">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-y border-slate-200 dark:border-slate-800 font-medium text-[11px]">
              <tr>
                <th className="px-4 py-2.5">Problem Title</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Solved</th>
                <th className="px-3 py-2.5">Understanding</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {submissions.map((sub, idx) => {
                const isAccepted = sub.statusDisplay?.toLowerCase() === "accepted";
                const timeLabel = getRelativeTime(sub.timestamp);
                const slug = sub.titleSlug || sub.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

                // Check if an Understanding Check has been completed for this problem
                const completedCheck = verifications.find(
                  (v) =>
                    v.verificationStatus === "COMPLETED" &&
                    (v.problemSlug === slug || v.problemTitle.toLowerCase() === sub.title.toLowerCase())
                );

                return (
                  <tr
                    key={`${slug}-${idx}`}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      <a
                        href={
                          sub.titleSlug
                            ? `https://leetcode.com/problems/${sub.titleSlug}/`
                            : `https://leetcode.com`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                      >
                        <span>{sub.title}</span>
                        <ExternalLink className="h-3 w-3 text-slate-400 shrink-0" />
                      </a>
                    </td>
                    <td className="px-3 py-3">
                      {isAccepted ? (
                        <Badge variant="success" className="gap-1 text-[10px]">
                          <CheckCircle2 className="h-3 w-3" />
                          Accepted
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          {sub.statusDisplay}
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {timeLabel}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {completedCheck ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400">
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          {completedCheck.understandingScore}%
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isAccepted ? (
                        completedCheck ? (
                          <Button
                            asChild
                            size="sm"
                            variant="ghost"
                            className="h-7 text-[11px] gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                          >
                            <Link href={`/app/verification/${completedCheck.id}`}>
                              <span>View Result</span>
                            </Link>
                          </Button>
                        ) : (
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="h-7 text-[11px] gap-1.5 border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                          >
                            <Link href={`/app/verify?problem=${encodeURIComponent(slug)}`}>
                              <Brain className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                              Check Understanding
                            </Link>
                          </Button>
                        )
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Not Accepted</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
