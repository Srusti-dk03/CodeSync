import { Logo } from "@/components/common/logo";
import { Separator } from "@/components/ui/separator";

export function LandingFooter() {
  return (
    <footer className="w-full border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo />
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            CodeSync &copy; {new Date().getFullYear()} — Don&apos;t just solve it. Prove you understand it.
          </p>
        </div>
      </div>
    </footer>
  );
}
