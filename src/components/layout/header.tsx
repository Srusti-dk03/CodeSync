"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/layout/sidebar";
import { Logo } from "@/components/common/logo";
import { NotificationCenter } from "@/components/layout/notification-center";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { NAV_ITEMS } from "@/lib/constants";

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useUser();

  const currentNav = NAV_ITEMS.find((item) =>
    item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href)
  );

  return (
    <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 sm:px-6 backdrop-blur-xs transition-colors">
      <div className="flex items-center gap-3">
        {/* Mobile Sidebar Toggle Button */}
        <Button
          variant="outline"
          size="icon-sm"
          className="md:hidden h-8 w-8 shrink-0 border-slate-200 dark:border-slate-800"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>

        {/* Mobile Branding / Desktop Title */}
        <div className="flex items-center gap-2">
          <div className="flex md:hidden items-center gap-2">
            <Logo href="/app" className="text-sm" />
          </div>
          <h1 className="hidden md:inline-block text-sm font-semibold text-slate-900 dark:text-slate-100">
            {currentNav?.title || "Overview"}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {user && (
          <span className="hidden sm:inline-block text-xs text-slate-500 dark:text-slate-400 font-medium">
            {user.primaryEmailAddress?.emailAddress}
          </span>
        )}
        <ThemeToggle />
        <NotificationCenter />
        <UserButton
          appearance={{
            elements: {
              avatarBox: "h-7 w-7 rounded-full border border-slate-200 dark:border-slate-700",
            },
          }}
        />
      </div>

      {/* Mobile Navigation Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 top-14 z-50 flex md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 top-14 bg-slate-900/40 dark:bg-black/60 backdrop-blur-2xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />

          {/* Side Drawer Content */}
          <div className="relative z-50 flex h-[calc(100vh-3.5rem)] w-64 max-w-[85vw] flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-xl overflow-y-auto">
            <Sidebar onNavClick={() => setMobileOpen(false)} className="w-full border-r-0 bg-transparent" />
          </div>
        </div>
      )}
    </header>
  );
}
