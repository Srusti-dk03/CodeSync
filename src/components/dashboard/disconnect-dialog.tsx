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
          <div className="flex items-center gap-3 text-red-600">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/40">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-base font-bold">
              Disconnect LeetCode Profile?
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-2 text-xs text-neutral-600 dark:text-neutral-400">
          <p>
            Are you sure you want to disconnect <strong>@{username}</strong> from CodeSync?
          </p>
          <p className="bg-neutral-100 dark:bg-neutral-800 p-2.5 rounded-md text-[11px] text-neutral-500">
            Disconnecting removes this LeetCode connection from CodeSync. It does not delete your real LeetCode account or any of your problem statistics.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-100 dark:border-neutral-800">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={disconnecting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDisconnect}
            disabled={disconnecting}
            className="gap-2"
          >
            {disconnecting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {disconnecting ? "Disconnecting..." : "Disconnect Profile"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
