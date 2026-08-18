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
    <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Difficulty Distribution
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Visual Multi-segment Progress Bar */}
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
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
        <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
          <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/20 p-2 border border-emerald-100 dark:border-emerald-900/30">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 block">
              Easy
            </span>
            <span className="text-neutral-700 dark:text-neutral-300 font-bold text-sm">
              {stats.easy}
            </span>
            <span className="text-[10px] text-neutral-500 block mt-0.5">
              {easyPct}%
            </span>
          </div>

          <div className="rounded-md bg-amber-50 dark:bg-amber-950/20 p-2 border border-amber-100 dark:border-amber-900/30">
            <span className="font-semibold text-amber-700 dark:text-amber-400 block">
              Medium
            </span>
            <span className="text-neutral-700 dark:text-neutral-300 font-bold text-sm">
              {stats.medium}
            </span>
            <span className="text-[10px] text-neutral-500 block mt-0.5">
              {mediumPct}%
            </span>
          </div>

          <div className="rounded-md bg-red-50 dark:bg-red-950/20 p-2 border border-red-100 dark:border-red-900/30">
            <span className="font-semibold text-red-700 dark:text-red-400 block">
              Hard
            </span>
            <span className="text-neutral-700 dark:text-neutral-300 font-bold text-sm">
              {stats.hard}
            </span>
            <span className="text-[10px] text-neutral-500 block mt-0.5">
              {hardPct}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
