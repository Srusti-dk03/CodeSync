import Link from "next/link";
import {
  RefreshCw,
  BrainCircuit,
  Zap,
  Trophy,
  Users,
  BarChart2,
  Award,
  LineChart,
  ArrowUpRight,
} from "lucide-react";

const FEATURES = [
  {
    title: "LeetCode Sync",
    description: "Keep your coding progress and solved submissions automatically up to date.",
    href: "/app",
    icon: RefreshCw,
  },
  {
    title: "Understanding Checks",
    description: "Explain your approach and demonstrate real conceptual understanding of your solutions.",
    href: "/app/verification",
    icon: BrainCircuit,
  },
  {
    title: "Mastery",
    description: "Track your coding growth across multiple deterministic dimensions and score trends.",
    href: "/app/mastery",
    icon: Zap,
  },
  {
    title: "Challenges",
    description: "Set structured coding goals, time-bound milestones, and track completion progress.",
    href: "/app/challenges",
    icon: Trophy,
  },
  {
    title: "Teams",
    description: "Form coding squads, practice together, and compete with other developer teams.",
    href: "/app/teams",
    icon: Users,
  },
  {
    title: "Leaderboard",
    description: "See how your progress and verified problem counts compare with the global community.",
    href: "/app/leaderboard",
    icon: BarChart2,
  },
  {
    title: "Badges",
    description: "Earn recognizable milestones and achievement badges from verified coding milestones.",
    href: "/app/badges",
    icon: Award,
  },
  {
    title: "Analytics",
    description: "Understand your strengths, weak topic areas, consistency streaks, and difficulty trends.",
    href: "/app/analytics",
    icon: LineChart,
  },
];

export function FeatureOverview() {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Everything You Need to Grow
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Explore the core capabilities available in your CodeSync dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <Link
              key={f.title}
              href={f.href}
              className="group relative flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 shadow-2xs hover:border-blue-300 dark:hover:border-blue-800/80 hover:bg-blue-50/20 dark:hover:bg-blue-950/20 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/50 transition-colors">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {f.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {f.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
