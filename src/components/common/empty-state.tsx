import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: typeof Inbox;
}

export function EmptyState({
  title = "No data found",
  description = "There is currently no information to display here.",
  actionLabel,
  onAction,
  icon: Icon = Inbox,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[180px] rounded-xl border border-dashed border-slate-200 p-6 text-center bg-slate-50/50">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400 mb-2.5">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-xs font-semibold text-slate-800">
        {title}
      </h3>
      <p className="text-[11px] text-slate-500 mt-1 max-w-sm mb-3.5 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="text-xs">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
