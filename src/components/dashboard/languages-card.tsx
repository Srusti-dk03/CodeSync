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
    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <CardHeader className="p-4 sm:p-5 pb-3">
        <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-slate-400" />
          Languages Used
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-5 pb-5">
        {languages.length > 0 ? (
          <div className="space-y-2.5">
            {languages.map((l) => {
              const pct = totalLangSolved > 0 ? Math.round((l.solvedCount / totalLangSolved) * 100) : 0;
              return (
                <div key={l.name} className="space-y-1 text-xs">
                  <div className="flex justify-between font-medium">
                    <span className="text-slate-800 dark:text-slate-200 text-[11px]">{l.name}</span>
                    <span className="text-slate-500 dark:text-slate-400 text-[10px]">
                      {l.solvedCount} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-500 rounded-full"
                      style={{ width: `${Math.max(2, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-1">
            Language breakdown will populate with your solutions.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
