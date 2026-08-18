"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@clerk/nextjs";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Award,
  Trophy,
  CheckCircle2,
  Flame,
  Target,
  Lock,
  Crown,
  Sparkles,
  Zap,
  Layers,
  Brain,
  BrainCircuit,
  GraduationCap,
  ShieldCheck,
  Star,
  Code2,
  Network,
  Cpu,
  GitBranch,
  FileText,
  LucideIcon,
} from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { BadgeDto } from "@/server/services/badge.service";

const ICON_MAP: Record<string, LucideIcon> = {
  Award,
  Trophy,
  CheckCircle2,
  Flame,
  Target,
  Lock,
  Crown,
  Sparkles,
  Zap,
  Layers,
  Brain,
  BrainCircuit,
  GraduationCap,
  ShieldCheck,
  Star,
  Code2,
  Network,
  Cpu,
  GitBranch,
  FileText,
};

const CATEGORIES = [
  { key: "ALL", label: "All Badges" },
  { key: "PROBLEMS", label: "Problems" },
  { key: "DIFFICULTY", label: "Difficulty" },
  { key: "STREAK", label: "Streak" },
  { key: "UNDERSTANDING", label: "Understanding" },
  { key: "CHALLENGES", label: "Challenges" },
  { key: "TOPICS", label: "Topics" },
];

export default function BadgesPage() {
  const { getToken } = useAuth();
  const [badges, setBadges] = useState<BadgeDto[]>([]);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBadges = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.badges.getUserBadges(getToken);
      setBadges(data);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError ? err.message : "Failed to load badges";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadBadges();
  }, [loadBadges]);

  const filteredBadges = badges.filter(
    (b) => activeCategory === "ALL" || b.category === activeCategory
  );

  const earnedBadges = filteredBadges.filter((b) => b.earned);
  const lockedBadges = filteredBadges.filter((b) => !b.earned);

  const getBadgeIcon = (iconName: string): LucideIcon => {
    return ICON_MAP[iconName] || Award;
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Milestone & Achievement Badges
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Earn recognition badges as you solve problems, build streaks, master topics, and complete challenges.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs px-3 py-1 font-semibold">
            {badges.filter((b) => b.earned).length} / {badges.length} Unlocked
          </Badge>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-neutral-200 dark:border-neutral-800">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeCategory === cat.key
                ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 bg-neutral-100/60 dark:bg-neutral-800/40"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      ) : error ? (
        <div className="p-6 text-center text-xs text-red-500 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-lg">
          {error}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Earned Badges Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Unlocked Badges ({earnedBadges.length})
            </h3>

            {!earnedBadges.length ? (
              <Card className="border-neutral-200 dark:border-neutral-800 p-6 text-center text-xs text-neutral-500">
                No badges unlocked in this category yet. Keep practicing to earn your first badge!
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {earnedBadges.map((badge) => {
                  const Icon = getBadgeIcon(badge.icon);
                  const dateStr = badge.earnedAt
                    ? new Date(badge.earnedAt).toLocaleDateString()
                    : "Unlocked";

                  return (
                    <Card
                      key={badge.id}
                      className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors flex flex-col justify-between"
                    >
                      <CardHeader className="p-5 pb-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <CardTitle className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                              {badge.name}
                            </CardTitle>
                            <Badge variant="accent" className="text-[9px] py-0 mt-0.5">
                              Earned {dateStr}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="px-5 pb-4">
                        <CardDescription className="text-xs text-neutral-600 dark:text-neutral-400">
                          {badge.description}
                        </CardDescription>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Locked Badges Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
              <Lock className="h-4 w-4 text-neutral-400" />
              Locked Badges ({lockedBadges.length})
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {lockedBadges.map((badge) => {
                const Icon = getBadgeIcon(badge.icon);
                const prog = badge.progress;
                const percent = prog ? Math.min(100, Math.round((prog.current / prog.target) * 100)) : 0;

                return (
                  <Card
                    key={badge.id}
                    className="border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 hover:opacity-100 transition-opacity flex flex-col justify-between"
                  >
                    <div>
                      <CardHeader className="p-5 pb-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-neutral-200/60 dark:bg-neutral-800 text-neutral-400">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <CardTitle className="text-sm font-bold text-neutral-700 dark:text-neutral-300">
                              {badge.name}
                            </CardTitle>
                            <Badge variant="outline" className="text-[9px] py-0 mt-0.5 text-neutral-400">
                              Locked
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="px-5 pb-3">
                        <CardDescription className="text-xs text-neutral-500">
                          {badge.description}
                        </CardDescription>
                      </CardContent>
                    </div>

                    {prog && (
                      <div className="px-5 pb-4 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500 mb-1">
                          <span>Progress</span>
                          <span>
                            {prog.current} / {prog.target} {prog.unit || ""}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                          <div
                            className="h-full bg-neutral-400 dark:bg-neutral-600 rounded-full transition-all"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
