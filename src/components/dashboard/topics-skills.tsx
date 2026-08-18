import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tag } from "lucide-react";
import { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";

interface TopicsSkillsProps {
  profile: LeetCodeProfileResponseDto;
}

export function TopicsSkills({ profile }: TopicsSkillsProps) {
  const topics = profile.topics || [];

  return (
    <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <CardHeader className="p-4 sm:p-5 pb-3">
        <CardTitle className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Tag className="h-3.5 w-3.5 text-slate-400" />
          Top Topics & Skills
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-5 pb-5">
        {topics.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {topics.map((t) => (
              <div
                key={t.name}
                className="flex items-center gap-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700/60"
              >
                <span className="font-medium text-slate-700 dark:text-slate-300 text-[11px]">
                  {t.name}
                </span>
                <span className="text-[10px] font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 px-1.5 py-0.2 rounded border border-slate-200 dark:border-slate-700">
                  {t.solvedCount}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-1">
            Topic data will populate with more LeetCode practice.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
