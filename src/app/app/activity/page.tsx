"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@clerk/nextjs";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Trophy, Award, Target, Users, Flame, CheckCircle2 } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { ActivityDto } from "@/server/services/activity.service";

export default function ActivityPage() {
  const { getToken } = useAuth();
  const [activities, setActivities] = useState<ActivityDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActivity = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.activity.getUserActivity(getToken, 30);
      setActivities(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load activity feed";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const renderActivityText = (act: ActivityDto) => {
    switch (act.type) {
      case "CHALLENGE_JOINED":
        return `joined challenge "${act.metadata.challengeTitle || "Challenge"}"`;
      case "CHALLENGE_COMPLETED":
        return `completed challenge "${act.metadata.challengeTitle || "Challenge"}" (+${act.metadata.pointsEarned || 100} pts)`;
      case "BADGE_EARNED":
        return `earned the "${act.metadata.badgeName || "Badge"}" badge`;
      case "STREAK_MILESTONE":
        return `reached a ${act.metadata.days || 7}-day practice streak`;
      case "TEAM_JOINED":
        return `joined team "${act.metadata.teamName || "Team"}"`;
      case "PROBLEM_SOLVED":
        return act.metadata.problemTitle
          ? `solved ${act.metadata.problemTitle}`
          : `solved a LeetCode problem`;
      default:
        return "completed an activity";
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "CHALLENGE_COMPLETED":
        return <Trophy className="h-4 w-4 text-amber-500" />;
      case "CHALLENGE_JOINED":
        return <Target className="h-4 w-4 text-blue-500" />;
      case "BADGE_EARNED":
        return <Award className="h-4 w-4 text-purple-500" />;
      case "STREAK_MILESTONE":
        return <Flame className="h-4 w-4 text-orange-500" />;
      case "TEAM_JOINED":
        return <Users className="h-4 w-4 text-emerald-500" />;
      default:
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <Activity className="h-5 w-5 text-neutral-500" />
          Activity Feed
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Chronological record of verified problem solving, challenge milestones, and badges.
        </p>
      </div>

      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <CardHeader className="pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Recent System Events
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : error ? (
            <div className="p-6 text-center text-xs text-red-500">{error}</div>
          ) : !activities.length ? (
            <div className="p-8 text-center text-xs text-neutral-500">
              Your activity history will appear here as you solve problems and complete challenges in CodeSync.
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {activities.map((act) => {
                const dateStr = new Date(act.createdAt).toLocaleString();
                const icon = getActivityIcon(act.type);

                return (
                  <div
                    key={act.id}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={act.userAvatar}
                        fallback={act.userName.substring(0, 2)}
                        className="h-8 w-8"
                      />
                      <div className="space-y-0.5 text-xs">
                        <p className="text-neutral-900 dark:text-neutral-100">
                          <span className="font-semibold">{act.userName}</span>{" "}
                          <span className="text-neutral-600 dark:text-neutral-400">
                            {renderActivityText(act)}
                          </span>
                        </p>
                        <span className="text-[10px] text-neutral-400 font-mono block">
                          {dateStr}
                        </span>
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 shrink-0">
                      {icon}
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
