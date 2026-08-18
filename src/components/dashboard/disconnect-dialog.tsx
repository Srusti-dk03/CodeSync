"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useState } from "react";

interface DisconnectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
  username: string;
}

export function DisconnectDialog({
  open,
  onOpenChange,
  onConfirm,
  username,
}: DisconnectDialogProps) {
  const [disconnecting, setDisconnecting] = useState(false);

  const handleDisconnect = async () => {
    try {
      setDisconnecting(true);
      await onConfirm();
      onOpenChange(false);
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)} className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Disconnect LeetCode Profile?
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-2.5 py-1 text-xs text-slate-600 dark:text-slate-400">
          <p>
            Are you sure you want to disconnect <strong className="text-slate-900 dark:text-slate-100">@{username}</strong> from CodeSync?
          </p>
          <p className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 p-2.5 rounded-lg text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Disconnecting removes this LeetCode connection from CodeSync. It does not delete your real LeetCode account or any of your problem statistics.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 mt-2 border-t border-slate-100 dark:border-slate-800">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={disconnecting}
            className="text-xs"
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDisconnect}
            disabled={disconnecting}
            className="gap-1.5 text-xs"
          >
            {disconnecting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {disconnecting ? "Disconnecting..." : "Disconnect Profile"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
