import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";

interface DifficultyBreakdownProps {
  profile: LeetCodeProfileResponseDto;
}

export function DifficultyBreakdown({ profile }: DifficultyBreakdownProps) {
  const stats = profile.problemsSolved || {
    total: 0,
    easy: 0,
    medium: 0,
    hard: 0,
  };

  const total = Math.max(1, stats.total);
  const easyPct = Math.round((stats.easy / total) * 100);
  const mediumPct = Math.round((stats.medium / total) * 100);
  const hardPct = Math.max(0, 100 - easyPct - mediumPct);

  return (
    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <CardHeader className="p-4 sm:p-5 pb-3">
        <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Difficulty Distribution
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-5 pb-5 space-y-3.5">
        {/* Visual Multi-segment Progress Bar */}
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            style={{ width: `${easyPct}%` }}
            className="bg-emerald-500 transition-all duration-500"
            title={`Easy: ${stats.easy} (${easyPct}%)`}
          />
          <div
            style={{ width: `${mediumPct}%` }}
            className="bg-amber-500 transition-all duration-500"
            title={`Medium: ${stats.medium} (${mediumPct}%)`}
          />
          <div
            style={{ width: `${hardPct}%` }}
            className="bg-red-500 transition-all duration-500"
            title={`Hard: ${stats.hard} (${hardPct}%)`}
          />
        </div>

        {/* Breakdown Legend Table */}
        <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
          <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 p-2.5 border border-emerald-100 dark:border-emerald-900/60">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 block text-[11px]">
              Easy
            </span>
            <span className="text-slate-900 dark:text-slate-100 font-bold text-sm">
              {stats.easy}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
              {easyPct}%
            </span>
          </div>

          <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/40 p-2.5 border border-amber-100 dark:border-amber-900/60">
            <span className="font-semibold text-amber-700 dark:text-amber-400 block text-[11px]">
              Medium
            </span>
            <span className="text-slate-900 dark:text-slate-100 font-bold text-sm">
              {stats.medium}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
              {mediumPct}%
            </span>
          </div>

          <div className="rounded-lg bg-red-50/70 dark:bg-red-950/40 p-2.5 border border-red-100 dark:border-red-900/60">
            <span className="font-semibold text-red-700 dark:text-red-400 block text-[11px]">
              Hard
            </span>
            <span className="text-slate-900 dark:text-slate-100 font-bold text-sm">
              {stats.hard}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
              {hardPct}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
