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
      <div className="space-y-3 w-full p-4">
        <Skeleton className="h-6 w-1/4" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-12 w-2/3" />
      </div>
    );
  }

  if (type === "card") {
    return (
      <Card className="w-full border border-slate-200 bg-white">
        <CardContent className="flex flex-col items-center justify-center p-8 text-center space-y-2.5">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <p className="text-xs text-slate-500 font-medium">{message}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[160px] w-full p-6 text-center space-y-2.5">
      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      <p className="text-xs text-slate-500 font-medium">
        {message}
      </p>
    </div>
  );
}
