"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            Milestone & Achievement Badges
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Earn recognition badges as you solve problems, build streaks, master topics, and complete challenges.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Badge variant="secondary" className="text-xs px-3 py-1 font-semibold">
            {badges.filter((b) => b.earned).length} / {badges.length} Unlocked
          </Badge>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeCategory === cat.key
                ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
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
        <div className="p-6 text-center text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl">
          {error}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Earned Badges Section */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 uppercase tracking-wider">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Unlocked Badges ({earnedBadges.length})
            </h2>

            {!earnedBadges.length ? (
              <Card className="border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900">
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
                      className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors shadow-2xs flex flex-col justify-between"
                    >
                      <CardHeader className="p-4 sm:p-5 pb-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <CardTitle className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {badge.name}
                            </CardTitle>
                            <Badge variant="success" className="text-[9px] py-0 mt-0.5 font-normal">
                              Earned {dateStr}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="px-4 sm:px-5 pb-4">
                        <CardDescription className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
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
            <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2 uppercase tracking-wider">
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              Locked Badges ({lockedBadges.length})
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {lockedBadges.map((badge) => {
                const Icon = getBadgeIcon(badge.icon);
                const prog = badge.progress;
                const percent = prog ? Math.min(100, Math.round((prog.current / prog.target) * 100)) : 0;

                return (
                  <Card
                    key={badge.id}
                    className="border-slate-200 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <CardHeader className="p-4 sm:p-5 pb-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <CardTitle className="text-xs font-bold text-slate-700 dark:text-slate-300">
                              {badge.name}
                            </CardTitle>
                            <Badge variant="secondary" className="text-[9px] py-0 mt-0.5 text-slate-400 dark:text-slate-500">
                              Locked
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="px-4 sm:px-5 pb-2">
                        <CardDescription className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {badge.description}
                        </CardDescription>
                      </CardContent>
                    </div>

                    {prog && (
                      <div className="px-4 sm:px-5 pb-4 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                          <span>Progress</span>
                          <span>
                            {prog.current} / {prog.target} {prog.unit || ""}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-slate-400 dark:bg-slate-600 rounded-full transition-all"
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
