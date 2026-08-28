import { Code2, CheckCircle2, Zap, Trophy } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Connect LeetCode",
    description: "Link your LeetCode profile to automatically track your real coding submissions and problem-solving activity.",
    icon: Code2,
  },
  {
    step: "02",
    title: "Prove Understanding",
    description: "Answer contextual, AI-generated questions about problems you've solved to ensure real comprehension.",
    icon: CheckCircle2,
  },
  {
    step: "03",
    title: "Build Mastery",
    description: "Measure your growth across understanding scores, solving consistency, difficulty distribution, and challenge progress.",
    icon: Zap,
  },
  {
    step: "04",
    title: "Compete & Grow",
    description: "Join teams, participate in active community challenges, climb the leaderboard, and earn skill badges.",
    icon: Trophy,
  },
];

export function HowItWorks() {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
          How CodeSync Works
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          A structured framework designed to move you from passive solving to genuine mastery.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {STEPS.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.step}
              className="relative flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-[11px] font-mono font-bold text-slate-400 dark:text-slate-500">
                    {s.step}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {s.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {s.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
