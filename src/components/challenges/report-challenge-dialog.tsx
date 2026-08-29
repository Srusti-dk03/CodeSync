"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Flag, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { useAuth } from "@/context/auth-context";
import { ChallengeReportReason } from "@/server/services/moderation.service";

interface ReportChallengeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  challengeId: string;
  challengeTitle: string;
  onReportSubmitted?: () => void;
}

const REPORT_REASONS: { key: ChallengeReportReason; label: string; description: string }[] = [
  {
    key: "SPAM",
    label: "Spam",
    description: "Automated, promotional, or repetitive challenge content.",
  },
  {
    key: "INAPPROPRIATE",
    label: "Inappropriate content",
    description: "Contains offensive, discriminatory, or inappropriate language.",
  },
  {
    key: "MISLEADING",
    label: "Misleading challenge",
    description: "Unachievable goals, deceptive rules, or incorrect metadata.",
  },
  {
    key: "ABUSIVE",
    label: "Abusive content",
    description: "Harassment, targeted abuse, or violation of community standards.",
  },
  {
    key: "DUPLICATE",
    label: "Duplicate",
    description: "Repeated copy of an existing public challenge.",
  },
  {
    key: "OTHER",
    label: "Other",
    description: "Any other safety or rule violation not listed above.",
  },
];

export function ReportChallengeDialog({
  open,
  onOpenChange,
  challengeId,
  challengeTitle,
  onReportSubmitted,
}: ReportChallengeDialogProps) {
  const { getToken } = useAuth();
  const [reason, setReason] = useState<ChallengeReportReason>("SPAM");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleClose = () => {
    if (loading) return;
    setError(null);
    setSuccessMessage(null);
    setDescription("");
    setReason("SPAM");
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeId) return;

    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);

      const res = await api.challenges.report(
        challengeId,
        {
          reason,
          description: description.trim(),
        },
        getToken
      );

      setSuccessMessage(res.message || "Thank you for your report.");
      onReportSubmitted?.();

      setTimeout(() => {
        handleClose();
      }, 1800);
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to submit challenge report. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md" onClose={handleClose}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Flag className="h-4 w-4 text-red-600 dark:text-red-400" />
            <span>Report Public Challenge</span>
          </DialogTitle>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Reporting &ldquo;<strong className="text-slate-700 dark:text-slate-300">{challengeTitle}</strong>&rdquo;.
            Reports are reviewed by platform moderators.
          </p>
        </DialogHeader>

        {successMessage ? (
          <div className="py-6 text-center space-y-2.5">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Report Submitted
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
              {successMessage}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-lg flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Reason Selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Why are you reporting this challenge?
              </label>

              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {REPORT_REASONS.map((opt) => {
                  const isSelected = reason === opt.key;
                  return (
                    <label
                      key={opt.key}
                      className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                        isSelected
                          ? "border-blue-600 dark:border-blue-500 bg-blue-50/60 dark:bg-blue-950/40"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="reportReason"
                        value={opt.key}
                        checked={isSelected}
                        onChange={() => setReason(opt.key)}
                        className="mt-0.5 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {opt.description}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Optional Details */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <label htmlFor="report-description">Optional details</label>
                <span className="text-[10px] text-slate-400 font-normal">
                  {description.length}/500
                </span>
              </div>
              <textarea
                id="report-description"
                rows={3}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide any additional context for moderators (e.g. specific links, spam patterns)..."
                className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClose}
                disabled={loading}
                className="text-xs h-8"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={loading}
                className="text-xs h-8 gap-1.5 bg-red-600 hover:bg-red-700 text-white dark:bg-red-600 dark:hover:bg-red-700"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Report
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
