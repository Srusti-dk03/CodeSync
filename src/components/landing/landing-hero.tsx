import Link from "next/link";
import { ArrowRight, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { APP_TAGLINE } from "@/lib/constants";

export function LandingHero() {
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 pt-16 pb-12 text-center sm:pt-24 sm:pb-16">
      <Badge variant="outline" className="mb-5 gap-1.5 py-1 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-2xs">
        <Code2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
        <span>Social Coding & Accountability Platform</span>
      </Badge>

      <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-5xl max-w-2xl">
        Don&apos;t just solve problems. <br className="hidden sm:inline" />
        <span className="text-blue-600 dark:text-blue-400">Prove you understand them.</span>
      </h1>

      <p className="mt-4 text-base font-semibold text-slate-700 dark:text-slate-300">
        &ldquo;{APP_TAGLINE}&rdquo;
      </p>

      <p className="mt-4 text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
        A social coding and peer accountability platform for developers who want to build genuine consistency, master Data Structures & Algorithms, and verify conceptual understanding through interactive AI interviews.
      </p>

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
        <Button asChild size="default" className="w-full sm:w-auto gap-2 text-xs font-semibold px-5">
          <Link href="/sign-up">
            Get Started Free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>

        <Button asChild variant="outline" size="default" className="w-full sm:w-auto text-xs font-semibold px-5">
          <Link href="/sign-in">Sign In</Link>
        </Button>
      </div>
    </section>
  );
}
