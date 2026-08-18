import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

interface LoadingStateProps {
  message?: string;
  type?: "spinner" | "skeleton" | "card";
}

export function LoadingState({
  message = "Loading...",
  type = "spinner",
}: LoadingStateProps) {
  if (type === "skeleton") {
    return (
      <div className="space-y-4 w-full p-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-16 w-2/3" />
      </div>
    );
  }

  if (type === "card") {
    return (
      <Card className="w-full">
        <CardContent className="flex flex-col items-center justify-center p-8 text-center space-y-3">
          <Loader2 className="h-6 w-6 animate-spin text-neutral-500" />
          <p className="text-sm text-neutral-500 font-medium">{message}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[200px] w-full p-6 text-center space-y-3">
      <Loader2 className="h-6 w-6 animate-spin text-neutral-500" />
      <p className="text-sm text-neutral-500 dark:text-neutral-400 font-medium">
        {message}
      </p>
    </div>
  );
}
