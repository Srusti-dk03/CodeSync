"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserPlus, Loader2, AlertCircle } from "lucide-react";
import { api, ApiError } from "@/lib/api/client";
import { useAuth } from "@/context/auth-context";
import { TeamDto } from "@/server/services/team.service";

interface JoinTeamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (team: TeamDto) => void;
  initialCode?: string;
}

export function JoinTeamDialog({
  open,
  onOpenChange,
  onSuccess,
  initialCode = "",
}: JoinTeamDialogProps) {
  const { getToken } = useAuth();
  const [inviteCode, setInviteCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) {
      setError("Please enter a valid invite code");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const team = await api.teams.join(inviteCode.trim(), getToken);
      setInviteCode("");
      onSuccess(team);
      onOpenChange(false);
    } catch (err: unknown) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Failed to join team";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)} className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
              <UserPlus className="h-4 w-4" />
            </div>
            <DialogTitle className="text-base font-bold text-slate-900">Join Private Team</DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Team Invite Code *
            </label>
            <Input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g. CSYNC7K4P2"
              disabled={loading}
              className="font-mono uppercase tracking-wider h-9"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Ask your team owner for the 10-character private invite code or link.
            </p>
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
            <Button type="submit" size="sm" disabled={loading || !inviteCode.trim()} className="gap-2 text-xs">
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {loading ? "Joining..." : "Join Team"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
