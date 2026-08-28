"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Brain } from "lucide-react";
import { LeetCodeConnectCard } from "@/components/dashboard/leetcode-connect-card";
import { LeetCodeHeaderCard } from "@/components/dashboard/leetcode-header-card";
import { StatsOverview } from "@/components/dashboard/stats-overview";
import { DifficultyBreakdown } from "@/components/dashboard/difficulty-breakdown";
import { RecentSubmissions } from "@/components/dashboard/recent-submissions";
import { TopicsSkills } from "@/components/dashboard/topics-skills";
import { LanguagesCard } from "@/components/dashboard/languages-card";
import { DisconnectDialog } from "@/components/dashboard/disconnect-dialog";
import { DashboardWidgets } from "@/components/dashboard/dashboard-widgets";
import { CodingInsightsCard } from "@/components/dashboard/coding-insights-card";
import { api, ApiError } from "@/lib/api/client";
import { isSyncStale, SYNC_FRESHNESS_MS } from "@/lib/utils";
import { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";
import { MasteryScoreDto } from "@/server/services/mastery.service";

export default function DashboardPage() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [profile, setProfile] = useState<LeetCodeProfileResponseDto | null>(null);
  const [mastery, setMastery] = useState<MasteryScoreDto | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disconnectOpen, setDisconnectOpen] = useState(false);

  // Single-flight execution guard for automatic sync
  const autoSyncInFlightRef = useRef(false);

  // Keep latest profile state accessible in callbacks without triggering re-subscriptions
  const profileRef = useRef<LeetCodeProfileResponseDto | null>(null);
  profileRef.current = profile;

  // Single source of truth for automatic synchronization checks
  const maybeAutoSync = useCallback(
    async (profileToEvaluate?: LeetCodeProfileResponseDto | null) => {
      const targetProfile =
        profileToEvaluate !== undefined ? profileToEvaluate : profileRef.current;

      // 1. Assert connected & verified profile
      if (!targetProfile || !targetProfile.isVerified) {
        return;
      }

      // 2. Single-flight guard: prevent concurrent sync operations
      if (autoSyncInFlightRef.current) {
        if (process.env.NODE_ENV === "development") {
          console.log("[AUTO-SYNC] Sync operation already in flight, skipping.");
        }
        return;
      }

      // 3. Data freshness check (stale if > 15 mins)
      const stale = isSyncStale(targetProfile.lastSynced);
      if (!stale) {
        if (process.env.NODE_ENV === "development") {
          console.log("[AUTO-SYNC] Profile data is fresh, skipping auto-sync.");
        }
        return;
      }

      // Set in-flight guard BEFORE initiating async request
      autoSyncInFlightRef.current = true;

      if (process.env.NODE_ENV === "development") {
        console.log("[AUTO-SYNC] Initiating single-flight automatic sync...");
      }

      setProfile((prev) => (prev ? { ...prev, syncStatus: "SYNCING" } : null));

      try {
        const summary = await api.leetcode.sync(getToken);

        if (process.env.NODE_ENV === "development") {
          console.log("[AUTO-SYNC] Sync successful. New lastSynced:", summary.profile.lastSynced);
        }

        setProfile(summary.profile);
        api.mastery.getScore(getToken).then(setMastery).catch(() => null);
      } catch (err: unknown) {
        const is429 = err instanceof ApiError && err.status === 429;
        const message =
          err instanceof ApiError
            ? is429
              ? "LeetCode sync is temporarily unavailable (rate limited). Showing cached data."
              : err.message
            : err instanceof Error
            ? err.message
            : "Sync failed. Showing cached data.";

        if (process.env.NODE_ENV === "development") {
          console.warn("[AUTO-SYNC] Auto-sync failed:", message);
        }

        setProfile((prev) =>
          prev
            ? {
                ...prev,
                syncStatus: "SYNC_FAILED",
                syncError: message,
              }
            : null
        );
      } finally {
        autoSyncInFlightRef.current = false;
      }
    },
    [getToken]
  );

  const loadDashboard = useCallback(async () => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [res, mRes] = await Promise.all([
        api.dashboard.get(getToken),
        api.mastery.getScore(getToken).catch(() => null),
      ]);

      setMastery(mRes);

      if ("syncStatus" in res.leetcode && res.leetcode.syncStatus === "NOT_CONNECTED") {
        setProfile(null);
      } else {
        const loadedProfile = res.leetcode as LeetCodeProfileResponseDto;
        setProfile(loadedProfile);

        // Evaluate auto-sync on initial dashboard load
        if (loadedProfile.isVerified) {
          maybeAutoSync(loadedProfile);
        }
      }
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to load dashboard";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, getToken, maybeAutoSync]);

  useEffect(() => {
    if (isLoaded) {
      loadDashboard();
    }
  }, [isLoaded, loadDashboard]);

  // Tab visibility and focus listener: single event handler routing to maybeAutoSync
  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        maybeAutoSync();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [maybeAutoSync]);

  // Safe periodic stale check timer (default 5 minutes / SYNC_FRESHNESS_MS)
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        maybeAutoSync();
      }
    }, SYNC_FRESHNESS_MS);

    return () => clearInterval(intervalId);
  }, [maybeAutoSync]);

  const handleStartVerification = async (username: string) => {
    return await api.leetcode.startVerification(username, getToken);
  };

  const handleCheckStatus = async () => {
    return await api.leetcode.getVerificationStatus(getToken);
  };

  const handleRegenerateProblem = async () => {
    return await api.leetcode.regenerateProblem(getToken);
  };

  const handleCancelVerification = async () => {
    await api.leetcode.cancelVerification(getToken);
  };

  const handleVerificationSuccess = (verifiedProfile: LeetCodeProfileResponseDto) => {
    setProfile(verifiedProfile);
    api.mastery.getScore(getToken).then(setMastery).catch(() => null);
  };

  // Manual Sync Now button handler
  const handleSync = async () => {
    if (autoSyncInFlightRef.current || profile?.syncStatus === "SYNCING") {
      if (process.env.NODE_ENV === "development") {
        console.log("[MANUAL-SYNC] Sync already in flight, ignoring request.");
      }
      return;
    }

    autoSyncInFlightRef.current = true;
    setProfile((prev) => (prev ? { ...prev, syncStatus: "SYNCING" } : null));

    try {
      const summary = await api.leetcode.sync(getToken);
      setProfile(summary.profile);
      api.mastery.getScore(getToken).then(setMastery).catch(() => null);
    } catch (err: unknown) {
      const is429 = err instanceof ApiError && err.status === 429;
      const message =
        err instanceof ApiError
          ? is429
            ? "LeetCode sync is temporarily unavailable (rate limited). Showing cached data."
            : err.message
          : err instanceof Error
          ? err.message
          : "Sync failed. Showing cached data.";

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              syncStatus: "SYNC_FAILED",
              syncError: message,
            }
          : null
      );
    } finally {
      autoSyncInFlightRef.current = false;
    }
  };

  const handleDisconnectConfirm = async () => {
    await api.leetcode.disconnect(getToken);
    setProfile(null);
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl p-6 text-center text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl">
        <p className="font-semibold text-slate-900 dark:text-slate-100">Unable to load dashboard</p>
        <p className="mt-1 text-slate-600 dark:text-slate-400">{error}</p>
      </div>
    );
  }

  const isFullyConnected = profile && profile.isVerified;

  return (
    <div className="space-y-6 max-w-5xl pb-10">
      {/* Top Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-1 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Dashboard</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track your LeetCode progress, understanding, consistency, and growth.
          </p>
        </div>

        {mastery && mastery.score > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Mastery Score</span>
            <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{mastery.score}%</span>
          </div>
        )}
      </div>

      {/* Header Card */}
      {!isFullyConnected || !profile ? (
        <LeetCodeConnectCard
          onStartVerification={handleStartVerification}
          onCheckStatus={handleCheckStatus}
          onRegenerateProblem={handleRegenerateProblem}
          onCancelVerification={handleCancelVerification}
          onVerificationSuccess={handleVerificationSuccess}
          initialPendingProfile={profile}
        />
      ) : (
        <LeetCodeHeaderCard
          profile={profile}
          onSync={handleSync}
          onDisconnectClick={() => setDisconnectOpen(true)}
        />
      )}

      {/* Overview Stats */}
      {isFullyConnected && profile && <StatsOverview profile={profile} />}

      {/* Main Dashboard Grid */}
      {isFullyConnected && profile && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 space-y-6">
              <DifficultyBreakdown profile={profile} />
              <RecentSubmissions profile={profile} />
            </div>

            <div className="space-y-6">
              <CodingInsightsCard />
              <TopicsSkills profile={profile} />
              <LanguagesCard profile={profile} />
            </div>
          </div>

          {/* Activity & Verification History Widgets */}
          <DashboardWidgets />
        </>
      )}

      {/* Disconnect Confirmation Dialog */}
      <DisconnectDialog
        open={disconnectOpen}
        onOpenChange={setDisconnectOpen}
        onConfirm={handleDisconnectConfirm}
        username={profile?.username || ""}
      />
    </div>
  );
}
