"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trophy, Loader2, AlertCircle } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { useAuth } from "@/context/auth-context";
import { ChallengeDto } from "@/server/services/challenge.service";

interface CreateChallengeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (challenge: ChallengeDto) => void;
  initialChallenge?: ChallengeDto | null;
}

export function CreateChallengeDialog({
  open,
  onOpenChange,
  onSuccess,
  initialChallenge,
}: CreateChallengeDialogProps) {
  const { getToken } = useAuth();
  const isEditing = !!initialChallenge;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"PROBLEM_SOLVING" | "DIFFICULTY" | "TOPIC" | "STREAK">(
    "PROBLEM_SOLVING"
  );
  const [targetMode, setTargetMode] = useState<"PROBLEMS" | "DAYS">("PROBLEMS");
  const [consecutiveDays, setConsecutiveDays] = useState(false);
  const [target, setTarget] = useState("10");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard" | "">("");
  const [points, setPoints] = useState("100");

  // Dates
  const todayStr = new Date().toISOString().split("T")[0];
  const nextWeekStr = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(nextWeekStr);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialChallenge) {
      setTitle(initialChallenge.title || "");
      setDescription(initialChallenge.description || "");
      setType(
        (initialChallenge.type as "PROBLEM_SOLVING" | "DIFFICULTY" | "TOPIC" | "STREAK") ||
          "PROBLEM_SOLVING"
      );
      setTargetMode(initialChallenge.targetMode || (initialChallenge.type === "STREAK" ? "DAYS" : "PROBLEMS"));
      setConsecutiveDays(initialChallenge.consecutiveDays ?? (initialChallenge.type === "STREAK"));
      setTarget(String(initialChallenge.target || 10));
      setTopic(initialChallenge.topic || "");
      setDifficulty((initialChallenge.difficulty as "Easy" | "Medium" | "Hard" | "") || "");
      setPoints(String(initialChallenge.points || 100));

      if (initialChallenge.startDate) {
        setStartDate(new Date(initialChallenge.startDate).toISOString().split("T")[0]);
      }
      if (initialChallenge.endDate) {
        setEndDate(new Date(initialChallenge.endDate).toISOString().split("T")[0]);
      }
    } else {
      setTitle("");
      setDescription("");
      setType("PROBLEM_SOLVING");
      setTargetMode("PROBLEMS");
      setConsecutiveDays(false);
      setTarget("10");
      setTopic("");
      setDifficulty("");
      setPoints("100");
      setStartDate(todayStr);
      setEndDate(nextWeekStr);
    }
  }, [initialChallenge, open, todayStr, nextWeekStr]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Challenge title is required");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        type,
        targetMode,
        consecutiveDays: targetMode === "DAYS" ? consecutiveDays : false,
        target: parseInt(target, 10) || 10,
        topic: type === "TOPIC" || topic.trim() ? topic.trim() : undefined,
        difficulty: difficulty ? (difficulty as "Easy" | "Medium" | "Hard") : undefined,
        startDate,
        endDate,
        points: parseInt(points, 10) || 100,
      };

      const result = isEditing && initialChallenge
        ? await api.challenges.update(initialChallenge.id, payload, getToken)
        : await api.challenges.create(payload, getToken);

      onSuccess(result);
      onOpenChange(false);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : isEditing
          ? "Failed to update challenge"
          : "Failed to create challenge";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)} className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
              <Trophy className="h-4 w-4" />
            </div>
            <DialogTitle className="text-base font-bold text-slate-900">
              {isEditing ? "Edit Coding Challenge" : "Create Coding Challenge"}
            </DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Challenge Title *
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 7-Day DSA Sprint"
              disabled={loading}
              maxLength={100}
              className="h-9"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Description (Optional)
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Solve problems consistently this week."
              disabled={loading}
              maxLength={500}
              className="h-9"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Challenge Type
              </label>
              <select
                value={type}
                onChange={(e) => {
                  const val = e.target.value as "PROBLEM_SOLVING" | "DIFFICULTY" | "TOPIC" | "STREAK";
                  setType(val);
                  if (val === "STREAK") {
                    setTargetMode("DAYS");
                    setConsecutiveDays(true);
                  } else if (val === "DIFFICULTY" && !difficulty) {
                    setDifficulty("Medium");
                  }
                }}
                disabled={loading}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="PROBLEM_SOLVING">Problem Solving</option>
                <option value="DIFFICULTY">Specific Difficulty</option>
                <option value="TOPIC">Specific Topic</option>
                <option value="STREAK">Practice Streak</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Target Metric Mode
              </label>
              <select
                value={targetMode}
                onChange={(e) => setTargetMode(e.target.value as "PROBLEMS" | "DAYS")}
                disabled={loading}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="PROBLEMS">Problems Solved</option>
                <option value="DAYS">Qualifying Days</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Target Count
              </label>
              <Input
                type="number"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                min={1}
                disabled={loading}
                className="h-9"
              />
            </div>

            {targetMode === "DAYS" && (
              <div className="space-y-1 flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consecutiveDays}
                    onChange={(e) => setConsecutiveDays(e.target.checked)}
                    disabled={loading}
                    className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Require Consecutive Days</span>
                </label>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Difficulty Requirement
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as "Easy" | "Medium" | "Hard" | "")}
                disabled={loading}
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="">Any Difficulty (No Restriction)</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Topic Tag (Optional)
              </label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Array, Dynamic Programming"
                disabled={loading}
                className="h-9"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Start Date
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={loading}
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                End Date
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={loading}
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Award Points
              </label>
              <Input
                type="number"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                min={10}
                disabled={loading}
                className="h-9"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 mt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={loading || !title.trim()} className="gap-2 text-xs">
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {loading ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save Changes" : "Create Challenge"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
