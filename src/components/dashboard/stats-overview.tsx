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
      color: "text-neutral-900 dark:text-neutral-100",
      bgColor: "bg-neutral-100 dark:bg-neutral-800",
    },
    {
      title: "Practice Streak",
      value: streak > 0 ? `${streak} Days` : "0 Days",
      icon: Flame,
      color: "text-orange-500",
      bgColor: "bg-orange-50 dark:bg-orange-950/30",
    },
    {
      title: "Easy",
      value: stats.easy,
      icon: Code,
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      title: "Medium",
      value: stats.medium,
      icon: Code,
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-50 dark:bg-amber-950/30",
    },
    {
      title: "Hard",
      value: stats.hard,
      icon: Code,
      color: "text-red-600 dark:text-red-400",
      bgColor: "bg-red-50 dark:bg-red-950/30",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {statItems.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title} className="border-neutral-200 dark:border-neutral-800">
            <CardContent className="p-4 flex flex-col justify-between h-full space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  {item.title}
                </span>
                <div className={`p-1.5 rounded-md ${item.bgColor} ${item.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className={`text-2xl font-bold tracking-tight ${item.color}`}>
                {item.value}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
