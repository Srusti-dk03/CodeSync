import { Compass, Sparkles } from "lucide-react";

export function DiscoverHero() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 sm:p-8 shadow-xs">
      <div className="max-w-2xl space-y-3">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/40 text-[11px] font-medium text-blue-700 dark:text-blue-300">
          <Sparkles className="h-3 w-3" />
          <span>Community & Exploration</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Discover
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Explore CodeSync, discover coding communities, and find challenges that help you grow.
        </p>
      </div>
    </div>
  );
}
