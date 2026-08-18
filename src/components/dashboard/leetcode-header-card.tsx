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
    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <CardHeader className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 font-bold text-xs text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50">
              LC
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  @{profile.username}
                </h3>
                {profile.isVerified && (
                  <Badge variant="success" className="gap-1 py-0.2 px-1.5 text-[10px] shrink-0">
                    <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    Verified
                  </Badge>
                )}
                <a
                  href={`https://leetcode.com/u/${profile.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
                  title="View Public LeetCode Profile"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="flex items-center gap-2 sm:gap-2.5 mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium text-[11px]">
                  <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  {profile.streak || 0}-Day Streak
                </span>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Last synced: <span className="font-medium text-slate-700 dark:text-slate-300">{formattedTime}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {profile.syncStatus === "SYNCED" && (
              <Badge variant="success" className="gap-1 py-0.5 px-2 text-[10px]">
                <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                Synced
              </Badge>
            )}

            {profile.syncStatus === "SYNC_FAILED" && (
              <Badge variant="destructive" className="gap-1 py-0.5 px-2 text-[10px]" title={profile.syncError}>
                <AlertCircle className="h-3 w-3 text-red-600 dark:text-red-400" />
                Sync Issue
              </Badge>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={syncing}
              className="gap-1.5 text-xs h-8"
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing..." : "Sync Now"}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={onDisconnectClick}
              className="gap-1.5 text-xs h-8 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <Unlink className="h-3 w-3" />
              Disconnect
            </Button>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}
