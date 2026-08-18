import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Terminal } from "lucide-react";
import { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";

interface LanguagesCardProps {
  profile: LeetCodeProfileResponseDto;
}

export function LanguagesCard({ profile }: LanguagesCardProps) {
  const languages = profile.languages || [];
  const totalLangSolved = languages.reduce((acc, l) => acc + (l.solvedCount || 0), 0);

  return (
    <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <Terminal className="h-4 w-4 text-neutral-500" />
          Languages Used
        </CardTitle>
      </CardHeader>
      <CardContent>
        {languages.length > 0 ? (
          <div className="space-y-3">
            {languages.map((l) => {
              const pct = totalLangSolved > 0 ? Math.round((l.solvedCount / totalLangSolved) * 100) : 0;
              return (
                <div key={l.name} className="space-y-1 text-xs">
                  <div className="flex justify-between font-medium">
                    <span className="text-neutral-800 dark:text-neutral-200">{l.name}</span>
                    <span className="text-neutral-500">
                      {l.solvedCount} problems ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-neutral-800 dark:bg-neutral-200 transition-all duration-500"
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-neutral-500 py-2">
            Language breakdown is not available for this profile.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
