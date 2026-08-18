import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  message = "An error occurred while loading content. Please try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <Card className="w-full border-red-200 bg-red-50/40">
      <CardContent className="flex flex-col items-center justify-center p-6 text-center space-y-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-red-600">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h4 className="text-xs font-semibold text-slate-900">
            {title}
          </h4>
          <p className="text-[11px] text-slate-600 max-w-md leading-relaxed">
            {message}
          </p>
        </div>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
