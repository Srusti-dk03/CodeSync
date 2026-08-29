"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useAuth, useUser } from "@/context/auth-context";
import { api, ApiError } from "@/lib/api/client";
import {
  ChallengeReportDto,
  ModerationStatsDto,
} from "@/server/services/moderation.service";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ShieldAlert,
  ShieldCheck,
  Flag,
  Search,
  Eye,
  CheckCircle2,
  EyeOff,
  Trash2,
  RotateCcw,
  AlertCircle,
  Clock,
  Calendar,
  Users,
  Target,
  RefreshCw,
  ArrowLeft,
  Loader2,
  FileText,
  User,
} from "lucide-react";

export default function AdminChallengesPage() {
  const { getToken } = useAuth();
  const { user } = useUser();

  const [stats, setStats] = useState<ModerationStatsDto | null>(null);
  const [reports, setReports] = useState<ChallengeReportDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<string>("OPEN");
  const [reasonFilter, setReasonFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Inspect Modal State
  const [selectedReport, setSelectedReport] = useState<ChallengeReportDto | null>(null);

  // Action Confirmation State
  const [actionType, setActionType] = useState<"DISMISS" | "HIDE" | "REMOVE" | "RESTORE" | null>(null);
  const [targetReport, setTargetReport] = useState<ChallengeReportDto | null>(null);
  const [moderatorNote, setModeratorNote] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setUnauthorized(false);

      const [reportsData, statsData] = await Promise.all([
        api.admin.getReports(statusFilter, 1, 100, getToken),
        api.admin.getStats(getToken),
      ]);

      setReports(reportsData.reports || []);
      setStats(statsData);
    } catch (err: unknown) {
      if (err instanceof ApiError && (err.status === 403 || err.status === 401)) {
        setUnauthorized(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to load moderation data.");
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, getToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleActionClick = (
    report: ChallengeReportDto,
    action: "DISMISS" | "HIDE" | "REMOVE" | "RESTORE",
    e?: React.MouseEvent
  ) => {
    e?.stopPropagation();
    setTargetReport(report);
    setActionType(action);
    setModeratorNote("");
  };

  const handleConfirmAction = async () => {
    if (!targetReport || !actionType) return;

    try {
      setActionLoading(true);
      await api.admin.moderateChallenge(
        targetReport.challengeId,
        {
          action: actionType,
          moderatorNote: moderatorNote.trim(),
          reportId: targetReport.id,
        },
        getToken
      );

      // Refresh data
      await loadData();

      // Close modals
      setActionType(null);
      setTargetReport(null);
      setSelectedReport(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to perform moderation action.");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (reasonFilter !== "ALL" && r.reason !== reasonFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = r.challengeTitle.toLowerCase().includes(q);
        const matchReporter = r.reporterName.toLowerCase().includes(q);
        const matchCreator = r.challengeCreatorName.toLowerCase().includes(q);
        const matchDesc = r.description.toLowerCase().includes(q);
        return matchTitle || matchReporter || matchCreator || matchDesc;
      }
      return true;
    });
  }, [reports, reasonFilter, searchQuery]);

  if (unauthorized) {
    return (
      <div className="max-w-4xl space-y-4">
        <Button asChild variant="ghost" size="sm" className="gap-2 text-xs">
          <Link href="/app">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
        <Card className="border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20 p-8 text-center space-y-3">
          <ShieldAlert className="h-8 w-8 text-red-600 dark:text-red-400 mx-auto" />
          <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
            Access Restricted
          </CardTitle>
          <CardDescription className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            You do not have administrator or moderator privileges to access the CodeSync moderation panel.
          </CardDescription>
          <Button asChild size="sm" className="text-xs">
            <Link href="/app">Return to App</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const getReasonBadge = (reason: string) => {
    switch (reason) {
      case "SPAM":
        return <Badge variant="outline" className="bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800 text-[10px]">Spam</Badge>;
      case "INAPPROPRIATE":
        return <Badge variant="outline" className="bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-300 dark:border-red-800 text-[10px]">Inappropriate</Badge>;
      case "MISLEADING":
        return <Badge variant="outline" className="bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-800 text-[10px]">Misleading</Badge>;
      case "ABUSIVE":
        return <Badge variant="outline" className="bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-800 text-[10px]">Abusive</Badge>;
      case "DUPLICATE":
        return <Badge variant="outline" className="bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-800 text-[10px]">Duplicate</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px]">Other</Badge>;
    }
  };

  const getModerationStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return <Badge variant="success" className="text-[10px]">Active</Badge>;
      case "FLAGGED":
        return <Badge variant="outline" className="bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 text-[10px]">Flagged</Badge>;
      case "HIDDEN":
        return <Badge variant="outline" className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 text-[10px]">Hidden</Badge>;
      case "REMOVED":
        return <Badge variant="outline" className="bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-300 dark:border-red-700 text-[10px]">Removed</Badge>;
      default:
        return <Badge variant="secondary" className="text-[10px]">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <span>Public Challenge Moderation</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Review community reports, inspect reported challenges, and manage challenge visibility.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={loadData}
          disabled={loading}
          className="text-xs gap-1.5 h-8 shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {/* KPI Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-1">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Reports</p>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.totalReports}</p>
          </Card>

          <Card className={`border p-3.5 space-y-1 ${
            stats.openReports > 0
              ? "border-amber-300 dark:border-amber-800/80 bg-amber-50/40 dark:bg-amber-950/20"
              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          }`}>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Open Reports</p>
            <p className={`text-xl font-bold ${stats.openReports > 0 ? "text-amber-700 dark:text-amber-400" : "text-slate-900 dark:text-slate-100"}`}>
              {stats.openReports}
            </p>
          </Card>

          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-1">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Flagged</p>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.flaggedChallenges}</p>
          </Card>

          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-1">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Hidden</p>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.hiddenChallenges}</p>
          </Card>

          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-1">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Removed</p>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.removedChallenges}</p>
          </Card>

          <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-1">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Active Public</p>
            <p className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.activePublicChallenges}</p>
          </Card>
        </div>
      )}

      {/* Filter Tabs & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {[
            { key: "OPEN", label: "Open Reports" },
            { key: "REVIEWED", label: "Reviewed" },
            { key: "ACTION_TAKEN", label: "Action Taken" },
            { key: "DISMISSED", label: "Dismissed" },
            { key: "ALL", label: "All Reports" },
          ].map((st) => (
            <button
              key={st.key}
              onClick={() => setStatusFilter(st.key)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                statusFilter === st.key
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        {/* Search & Reason */}
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-52">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reports or challenges..."
              className="h-8 pl-8 text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            />
          </div>

          <select
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Reasons</option>
            <option value="SPAM">Spam</option>
            <option value="INAPPROPRIATE">Inappropriate</option>
            <option value="MISLEADING">Misleading</option>
            <option value="ABUSIVE">Abusive</option>
            <option value="DUPLICATE">Duplicate</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
      </div>

      {/* Reports Table / Card List */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : error ? (
        <div className="p-6 text-center text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl space-y-2">
          <p>{error}</p>
          <Button size="sm" variant="outline" onClick={loadData} className="text-xs">
            Try Again
          </Button>
        </div>
      ) : filteredReports.length === 0 ? (
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center p-12 space-y-3">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
            {searchQuery || reasonFilter !== "ALL"
              ? "No Matching Reports Found"
              : statusFilter === "OPEN"
              ? "No Open Reports To Review"
              : "No Reports Found"}
          </CardTitle>
          <CardDescription className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {statusFilter === "OPEN"
              ? "All community challenge reports have been reviewed and addressed."
              : "Try switching filters or search terms."}
          </CardDescription>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredReports.map((r) => {
            const reportDate = new Date(r.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <Card
                key={r.id}
                className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getReasonBadge(r.reason)}
                    {getModerationStatusBadge(r.challengeModerationStatus)}
                    <span className="text-[11px] text-slate-400 font-mono">
                      Reported {reportDate}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      Status: {r.status}
                    </Badge>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {r.challengeTitle}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {r.description ? `“${r.description}”` : "No description provided by reporter."}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
                    <span>
                      Creator: <strong className="text-slate-700 dark:text-slate-300">{r.challengeCreatorName}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Reporter: <strong className="text-slate-700 dark:text-slate-300">{r.reporterName}</strong>
                    </span>
                    <span>•</span>
                    <span>{r.challengeParticipantCount} participants</span>
                  </div>
                </div>

                {/* Moderator Action Buttons */}
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedReport(r)}
                    className="text-xs h-7 gap-1"
                  >
                    <Eye className="h-3 w-3" />
                    <span>Inspect</span>
                  </Button>

                  {r.status === "OPEN" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => handleActionClick(r, "DISMISS", e)}
                        className="text-xs h-7 gap-1 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Dismiss</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => handleActionClick(r, "HIDE", e)}
                        className="text-xs h-7 gap-1 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                      >
                        <EyeOff className="h-3 w-3" />
                        <span>Hide</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => handleActionClick(r, "REMOVE", e)}
                        className="text-xs h-7 gap-1 text-red-600 hover:text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Remove</span>
                      </Button>
                    </>
                  )}

                  {r.challengeModerationStatus === "HIDDEN" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => handleActionClick(r, "RESTORE", e)}
                      className="text-xs h-7 gap-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Restore</span>
                    </Button>
                  )}

                  {r.challengeModerationStatus === "REMOVED" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => handleActionClick(r, "RESTORE", e)}
                      className="text-xs h-7 gap-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Restore</span>
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Inspect Challenge & Report Details Dialog */}
      {selectedReport && (
        <Dialog open={!!selectedReport} onOpenChange={(op) => !op && setSelectedReport(null)}>
          <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto" onClose={() => setSelectedReport(null)}>
            <DialogHeader>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                {getReasonBadge(selectedReport.reason)}
                {getModerationStatusBadge(selectedReport.challengeModerationStatus)}
                <Badge variant="outline" className="text-[10px]">Report Status: {selectedReport.status}</Badge>
              </div>
              <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                {selectedReport.challengeTitle}
              </DialogTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Created by {selectedReport.challengeCreatorName} ({selectedReport.challengeCreatorEmail || "no email"})
              </p>
            </DialogHeader>

            <div className="space-y-4 text-xs">
              {/* Report Information Box */}
              <div className="bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Flag className="h-3.5 w-3.5" />
                    Report Reason: {selectedReport.reason}
                  </span>
                  <span className="text-[11px] text-amber-800/80 dark:text-amber-300/80 font-mono">
                    {new Date(selectedReport.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="text-slate-700 dark:text-slate-300">
                  <p className="font-medium text-[11px] text-slate-500 dark:text-slate-400">Reporter Details:</p>
                  <p className="mt-0.5">
                    {selectedReport.reporterName} ({selectedReport.reporterEmail || "no email"})
                  </p>
                  {selectedReport.description && (
                    <p className="mt-1.5 italic bg-white/60 dark:bg-slate-900/60 p-2 rounded-md border border-amber-200/60 dark:border-amber-800/40">
                      &ldquo;{selectedReport.description}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              {/* Challenge Details Box */}
              <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2.5">
                <h4 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-blue-500" />
                  Challenge Configuration
                </h4>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {selectedReport.challengeDescription || "No description provided."}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Target:</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedReport.challengeTarget} {selectedReport.challengeTargetMode || "PROBLEMS"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Points:</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedReport.challengePoints} pts
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Participants:</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedReport.challengeParticipantCount} joined
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Difficulty:</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedReport.challengeDifficulty || "Any"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Topic:</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedReport.challengeTopic || "General"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Timeframe:</span>
                    <span className="font-mono text-[10px] text-slate-700 dark:text-slate-300">
                      {new Date(selectedReport.challengeStartDate).toLocaleDateString()} - {new Date(selectedReport.challengeEndDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Moderator History / Previous Note */}
              {selectedReport.moderatorNote && (
                <div className="bg-slate-100 dark:bg-slate-800/70 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">Moderator Note:</p>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5">{selectedReport.moderatorNote}</p>
                </div>
              )}

              {/* Action Buttons in Inspect Dialog */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 flex-wrap">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedReport(null)}
                  className="text-xs"
                >
                  Close
                </Button>

                {selectedReport.status === "OPEN" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleActionClick(selectedReport, "DISMISS")}
                    className="text-xs text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    Dismiss Report
                  </Button>
                )}

                {selectedReport.challengeModerationStatus !== "HIDDEN" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleActionClick(selectedReport, "HIDE")}
                    className="text-xs text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                  >
                    Hide Challenge
                  </Button>
                )}

                {selectedReport.challengeModerationStatus !== "REMOVED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleActionClick(selectedReport, "REMOVE")}
                    className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    Remove Challenge
                  </Button>
                )}

                {(selectedReport.challengeModerationStatus === "HIDDEN" || selectedReport.challengeModerationStatus === "REMOVED") && (
                  <Button
                    size="sm"
                    onClick={() => handleActionClick(selectedReport, "RESTORE")}
                    className="text-xs"
                  >
                    Restore Challenge
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Confirmation & Moderator Note Dialog */}
      {actionType && targetReport && (
        <Dialog open={!!actionType} onOpenChange={(op) => !op && setActionType(null)}>
          <DialogContent className="max-w-md" onClose={() => setActionType(null)}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                {actionType === "DISMISS" && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                {actionType === "HIDE" && <EyeOff className="h-4 w-4 text-amber-600" />}
                {actionType === "REMOVE" && <Trash2 className="h-4 w-4 text-red-600" />}
                {actionType === "RESTORE" && <RotateCcw className="h-4 w-4 text-blue-600" />}
                <span>
                  {actionType === "DISMISS" && "Dismiss Report"}
                  {actionType === "HIDE" && "Hide Public Challenge"}
                  {actionType === "REMOVE" && "Permanently Remove Challenge"}
                  {actionType === "RESTORE" && "Restore Public Challenge"}
                </span>
              </DialogTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Challenge: &ldquo;<strong className="text-slate-700 dark:text-slate-300">{targetReport.challengeTitle}</strong>&rdquo;
              </p>
            </DialogHeader>

            <div className="space-y-3.5 text-xs">
              <p className="text-slate-600 dark:text-slate-400">
                {actionType === "DISMISS" &&
                  "Dismissing this report means no policy violation was found. If no other open reports exist, the challenge remains active."}
                {actionType === "HIDE" &&
                  "Hiding this challenge will temporarily remove it from community discovery while preserving participant progress. The creator will be notified."}
                {actionType === "REMOVE" &&
                  "Removing this challenge will permanently prevent community discovery and new participant joins. Historical user completion data will be preserved. The creator will be notified."}
                {actionType === "RESTORE" &&
                  "Restoring this challenge will make it discoverable and active for the community again. The creator will be notified."}
              </p>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                  Moderator Note (optional internal log):
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={moderatorNote}
                  onChange={(e) => setModeratorNote(e.target.value)}
                  placeholder="Reason for decision, audit log notes..."
                  className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActionType(null)}
                  disabled={actionLoading}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={actionLoading}
                  onClick={handleConfirmAction}
                  className={`text-xs gap-1.5 ${
                    actionType === "REMOVE"
                      ? "bg-red-600 hover:bg-red-700 text-white"
                      : actionType === "HIDE"
                      ? "bg-amber-600 hover:bg-amber-700 text-white"
                      : ""
                  }`}
                >
                  {actionLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                  Confirm Action
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
