import { Clock, LucideIcon } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ComingSoonPlaceholderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  step: string;
}

export function ComingSoonPlaceholder({
  title,
  description,
  icon: Icon,
  step = "Step 2+",
}: ComingSoonPlaceholderProps) {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          <Badge variant="outline" className="text-[10px]">
            Planned Module
          </Badge>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {description}
        </p>
      </div>

      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <CardHeader className="text-center p-8 sm:p-12 space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            <Icon className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {title} Section
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              This module will be introduced in {step} as part of the CodeSync developer roadmap.
            </CardDescription>
          </div>
          <div className="pt-2 flex justify-center">
            <Badge variant="secondary" className="gap-1.5 py-1 px-3 text-xs">
              <Clock className="h-3.5 w-3.5" />
              Scheduled for {step}
            </Badge>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
