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
          <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            {title}
          </h2>
          <Badge variant="outline" className="text-xs font-normal">
            Planned Feature
          </Badge>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          {description}
        </p>
      </div>

      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50">
        <CardHeader className="text-center p-8 sm:p-12 space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
            <Icon className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold">
              {title} Section
            </CardTitle>
            <CardDescription className="text-sm max-w-md mx-auto">
              This module will be introduced in {step} as part of the CodeSync roadmap.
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
