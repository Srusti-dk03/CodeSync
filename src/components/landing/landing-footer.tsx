import { Logo } from "@/components/common/logo";
import { Separator } from "@/components/ui/separator";

export function LandingFooter() {
  return (
    <footer className="w-full border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            CodeSync &copy; {new Date().getFullYear()} — Don&apos;t just solve it. Prove you understand it.
          </p>
        </div>
      </div>
    </footer>
  );
}
