import { Card, CardContent } from "@/components/ui/card";
import { Trophy, CheckCircle, Code, Flame } from "lucide-react";
import { LeetCodeProfileResponseDto } from "@/server/services/leetcode.service";

interface StatsOverviewProps {
  profile: LeetCodeProfileResponseDto;
}

export function StatsOverview({ profile }: StatsOverviewProps) {
  const stats = profile.problemsSolved || {
    total: 0,
    easy: 0,
    medium: 0,
    hard: 0,
  };

  const streak = profile.streak || 0;

  const statItems = [
    {
      title: "Total Solved",
      value: stats.total,
      icon: CheckCircle,
      color: "text-slate-900 dark:text-slate-100",
      bgColor: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
    },
    {
      title: "Practice Streak",
      value: streak > 0 ? `${streak} Days` : "0 Days",
      icon: Flame,
      color: "text-amber-700 dark:text-amber-400",
      bgColor: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
    },
    {
      title: "Easy Solved",
      value: stats.easy,
      icon: Code,
      color: "text-emerald-700 dark:text-emerald-400",
      bgColor: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "Medium Solved",
      value: stats.medium,
      icon: Code,
      color: "text-amber-700 dark:text-amber-400",
      bgColor: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
    },
    {
      title: "Hard Solved",
      value: stats.hard,
      icon: Code,
      color: "text-red-700 dark:text-red-400",
      bgColor: "bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
      {statItems.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title} className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <CardContent className="p-3.5 flex flex-col justify-between h-full space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {item.title}
                </span>
                <div className={`p-1 rounded-md ${item.bgColor}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className={`text-xl font-bold tracking-tight ${item.color}`}>
                {item.value}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
