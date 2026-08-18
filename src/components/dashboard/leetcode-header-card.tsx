"use client";

import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, ExternalLink, Unlink, CheckCircle2, AlertCircle, Flame, ShieldCheck } from "lucide-react";
import { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";

interface LeetCodeHeaderCardProps {
  profile: LeetCodeProfileResponseDto;
  onSync: () => Promise<void>;
  onDisconnectClick: () => void;
}

export function LeetCodeHeaderCard({
  profile,
  onSync,
  onDisconnectClick,
}: LeetCodeHeaderCardProps) {
  const [syncing, setSyncing] = useState(false);

  const handleRefresh = async () => {
    if (syncing) return;
    try {
      setSyncing(true);
      await onSync();
    } finally {
      setSyncing(false);
    }
  };

  const formattedTime = profile.lastSynced
    ? new Date(profile.lastSynced).toLocaleString()
    : "Not synced yet";

  return (
    <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <CardHeader className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 font-bold text-lg text-amber-600 dark:text-amber-400 border border-amber-500/20">
              LC
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-neutral-900 dark:text-neutral-100 truncate">
                  @{profile.username}
                </h3>
                {profile.isVerified && (
                  <Badge variant="outline" className="gap-1 py-0.5 px-2 text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-300 shrink-0">
                    <ShieldCheck className="h-3 w-3" />
                    Verified Profile
                  </Badge>
                )}
                <a
                  href={`https://leetcode.com/u/${profile.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors shrink-0"
                  title="View Public LeetCode Profile"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 mt-1 text-xs text-neutral-500 dark:text-neutral-400 flex-wrap">
                <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                  <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  {profile.streak || 0}-Day Streak
                </span>
                <span className="hidden sm:inline">•</span>
                <span className="truncate">
                  Last synced: <span className="font-medium text-neutral-700 dark:text-neutral-300">{formattedTime}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {profile.syncStatus === "SYNCED" && (
              <Badge variant="accent" className="gap-1 py-1 px-2.5 text-[11px]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Synced
              </Badge>
            )}

            {profile.syncStatus === "SYNC_FAILED" && (
              <Badge variant="destructive" className="gap-1 py-1 px-2.5 text-[11px]" title={profile.syncError}>
                <AlertCircle className="h-3.5 w-3.5" />
                Sync Issue
              </Badge>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={syncing}
              className="gap-2"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing..." : "Sync Now"}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={onDisconnectClick}
              className="gap-2 text-neutral-500 hover:text-red-600 dark:hover:text-red-400"
            >
              <Unlink className="h-3.5 w-3.5" />
              Disconnect
            </Button>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}
