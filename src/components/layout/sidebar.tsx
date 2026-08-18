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
        "flex h-full w-64 flex-col border-r border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950 p-4",
        className
      )}
    >
      <div className="flex h-12 items-center px-2 mb-4">
        <Logo href="/app" />
      </div>

      <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider px-3 mb-2">
        Platform Navigation
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto">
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
                "flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-900 hover:text-neutral-900 dark:hover:text-neutral-100"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.title}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-neutral-200 dark:border-neutral-800 pt-4 px-2">
        <div className="rounded-lg bg-neutral-100 dark:bg-neutral-900 p-3 text-xs text-neutral-500 dark:text-neutral-400">
          <p className="font-semibold text-neutral-700 dark:text-neutral-300">
            CodeSync v0.1.0
          </p>
          <p className="mt-0.5 text-[11px]">Step 1: Foundation & Auth</p>
        </div>
      </div>
    </aside>
  );
}
