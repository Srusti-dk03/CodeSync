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
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 sm:text-3xl">
          Built for Developers Who Value Mastery
        </h2>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 max-w-xl mx-auto">
          A structured framework to move from memorizing solutions to true conceptual clarity.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {FEATURES.map((feature) => (
          <Card
            key={feature.title}
            className="border border-neutral-200 dark:border-neutral-800 bg-white/50 dark:bg-neutral-900/40"
          >
            <CardHeader className="p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 mb-3">
                <feature.icon className="h-5 w-5" />
              </div>
              <CardTitle className="text-base font-semibold">
                {feature.title}
              </CardTitle>
              <CardDescription className="mt-1 text-sm text-neutral-600 dark:text-neutral-400 leading-normal">
                {feature.description}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  );
}
