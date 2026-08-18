import {
  LineChart,
  Users2,
  Trophy,
  CheckCircle2,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const FEATURES = [
  {
    icon: LineChart,
    title: "Track Progress",
    description:
      "Keep an authentic record of your problem-solving consistency, problem categories, and practice streaks.",
  },
  {
    icon: Users2,
    title: "Practice in Teams",
    description:
      "Form small accountability groups with peers to share progress and keep each other motivated.",
  },
  {
    icon: Trophy,
    title: "Compete in Challenges",
    description:
      "Participate in curated coding challenges and team battles to test your speed and accuracy.",
  },
  {
    icon: CheckCircle2,
    title: "Prove Understanding",
    description:
      "Demonstrate deep comprehension of solutions through structured verification rather than memorizing answers.",
  },
];

export function LandingFeatures() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
      <div className="text-center mb-10 space-y-2">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          Built for Developers Who Value Mastery
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
          A structured framework to move from memorizing solutions to true conceptual clarity.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {FEATURES.map((feature) => (
          <Card
            key={feature.title}
            className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            <CardHeader className="p-5 sm:p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60 mb-3">
                <feature.icon className="h-5 w-5" />
              </div>
              <CardTitle className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {feature.title}
              </CardTitle>
              <CardDescription className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {feature.description}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  );
}
