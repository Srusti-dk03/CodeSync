import Link from "next/link";
import { ArrowRight, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { APP_TAGLINE } from "@/lib/constants";

export function LandingHero() {
  return (
    <section className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 pt-16 pb-12 text-center sm:pt-24 sm:pb-16">
      <Badge variant="outline" className="mb-6 gap-1.5 py-1 px-3 text-xs font-normal">
        <Code2 className="h-3.5 w-3.5 text-neutral-500" />
        <span>Social Coding & Accountability</span>
      </Badge>

      <h1 className="text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-50 sm:text-6xl max-w-3xl">
        CodeSync
      </h1>

      <p className="mt-4 text-xl font-medium text-neutral-700 dark:text-neutral-300">
        &ldquo;{APP_TAGLINE}&rdquo;
      </p>

      <p className="mt-6 text-base text-neutral-600 dark:text-neutral-400 max-w-2xl leading-relaxed">
        A social coding and accountability platform for people who want to stay
        consistent with coding practice and actually understand the solutions
        they write.
      </p>

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
        <Button asChild size="lg" className="w-full sm:w-auto gap-2">
          <Link href="/sign-up">
            Get Started
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>

        <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
          <Link href="/sign-in">Sign In</Link>
        </Button>
      </div>
    </section>
  );
}
