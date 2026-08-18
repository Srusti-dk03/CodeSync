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
    <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
          <Tag className="h-4 w-4 text-neutral-500" />
          Top Topics & Skills
        </CardTitle>
      </CardHeader>
      <CardContent>
        {topics.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {topics.map((t) => (
              <div
                key={t.name}
                className="flex items-center gap-2 rounded-md bg-neutral-100 dark:bg-neutral-800 px-3 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700"
              >
                <span className="font-medium text-neutral-800 dark:text-neutral-200">
                  {t.name}
                </span>
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                  {t.solvedCount}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-neutral-500 py-2">
            Topic data is not available for this profile.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
