"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trophy, Award, Activity, Brain, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api/client";
import { ChallengeDto } from "@/server/services/challenge.service";
import { BadgeDto } from "@/server/services/badge.service";
import { ActivityDto } from "@/server/services/activity.service";
import { VerificationDto } from "@/server/services/verification.service";

export function DashboardWidgets() {
  const { getToken } = useAuth();
  const [challenges, setChallenges] = useState<ChallengeDto[]>([]);
  const [badges, setBadges] = useState<BadgeDto[]>([]);
  const [activities, setActivities] = useState<ActivityDto[]>([]);
  const [verifications, setVerifications] = useState<VerificationDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadWidgetData() {
      try {
        setLoading(true);
        const [cData, bData, aData, vData] = await Promise.all([
          api.challenges.getAll("ACTIVE", getToken),
          api.badges.getUserBadges(getToken),
          api.activity.getUserActivity(getToken, 5),
          api.verifications.getUserVerifications(getToken),
        ]);
        setChallenges(cData.slice(0, 2));
        setBadges(bData.filter((b) => b.earned).slice(0, 4));
        setActivities(aData);
        setVerifications(vData.slice(0, 3));
      } catch (err) {
        // Ignore background widget loading errors
      } finally {
        setLoading(false);
      }
    }

    loadWidgetData();
  }, [getToken]);

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Active Challenges Widget */}
        <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              Active Challenges
            </CardTitle>
            <Button asChild variant="ghost" size="sm" className="h-7 text-xs px-2">
              <Link href="/app/challenges">View All</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {!challenges.length ? (
              <p className="text-neutral-500 text-xs py-2">No active challenges joined.</p>
            ) : (
              challenges.map((c) => {
                const userP = c.userParticipant;
                const pct = userP ? Math.min(100, Math.round((userP.progress / c.target) * 100)) : 0;

                return (
                  <Link
                    key={c.id}
                    href={`/app/challenges/${c.id}`}
                    className="block p-2.5 rounded-lg border border-neutral-100 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
                  >
                    <div className="flex justify-between font-medium text-neutral-900 dark:text-neutral-100 mb-1">
                      <span className="truncate">{c.title}</span>
                      <span className="text-neutral-500 text-[11px] font-mono shrink-0 ml-2">
                        {userP?.progress || 0}/{c.target}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Recent Badges Widget */}
        <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Award className="h-4 w-4 text-purple-500" />
              Recent Badges
            </CardTitle>
            <Button asChild variant="ghost" size="sm" className="h-7 text-xs px-2">
              <Link href="/app/badges">View All</Link>
            </Button>
          </CardHeader>
          <CardContent className="text-xs">
            {!badges.length ? (
              <p className="text-neutral-500 text-xs py-2">No badges earned yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center gap-2 p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700"
                  >
                    <Award className="h-4 w-4 text-amber-500 shrink-0" />
                    <span className="font-medium text-neutral-800 dark:text-neutral-200 text-xs">
                      {b.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity Widget */}
        <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-500" />
              Recent Activity
            </CardTitle>
            <Button asChild variant="ghost" size="sm" className="h-7 text-xs px-2">
              <Link href="/app/activity">View All</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {!activities.length ? (
              <p className="text-neutral-500 text-xs py-2">No recent system activity.</p>
            ) : (
              activities.map((a) => (
                <div key={a.id} className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  <span className="truncate text-[11px]">
                    {a.type === "PROBLEM_SOLVED" && a.metadata.problemTitle
                      ? `Solved ${a.metadata.problemTitle}`
                      : a.type.replace(/_/g, " ").toLowerCase()}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Verifications Widget */}
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Brain className="h-4 w-4 text-amber-500" />
            Recent Solution Verifications
          </CardTitle>
          <Button asChild variant="ghost" size="sm" className="h-7 text-xs px-2">
            <Link href="/app/verification">View History</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {!verifications.length ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              Your verified solutions will appear here.{" "}
              <Link href="/app/verify" className="text-amber-500 hover:underline font-medium">
                Verify a solution now →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
              {verifications.map((v) => (
                <div key={v.id} className="p-3 px-6 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {v.problemTitle}
                    </span>
                    <Badge variant="outline" className="text-[9px] uppercase font-mono">
                      {v.difficulty || "Medium"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    {v.understandingScore !== undefined && (
                      <span className="font-bold text-amber-500">{v.understandingScore}%</span>
                    )}
                    {v.verificationStatus === "COMPLETED" ? (
                      <Badge variant="accent" className="text-[10px]">
                        Completed ✓
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px]">
                        {v.verificationStatus.replace(/_/g, " ")}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
