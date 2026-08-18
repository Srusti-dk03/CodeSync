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
    <Card className="w-full border-red-200 dark:border-red-900/50 bg-red-50/30 dark:bg-red-950/10">
      <CardContent className="flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {title}
          </h4>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-md">
            {message}
          </p>
        </div>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
