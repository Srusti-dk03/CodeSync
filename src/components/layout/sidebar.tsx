"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/common/logo";
import { NAV_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SidebarProps {
  onNavClick?: () => void;
  className?: string;
}

export function Sidebar({ onNavClick, className }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "flex h-full w-64 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 select-none transition-colors",
        className
      )}
    >
      <div className="flex h-10 items-center px-2 mb-4">
        <Logo href="/app" />
      </div>

      <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-2.5 mb-2">
        Platform
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/app"
              ? pathname === "/app"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavClick}
              className={cn(
                "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                isActive
                  ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100"
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500")} />
                <span className="truncate">{item.title}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-slate-200 dark:border-slate-800 pt-3 px-1">
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-2.5 text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
          <p className="font-semibold text-slate-700 dark:text-slate-300 text-[11px]">
            CodeSync Platform
          </p>
          <p className="text-[10px] text-slate-400 dark:text-slate-500">LeetCode Sync & Verification</p>
        </div>
      </div>
    </aside>
  );
}
