"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/layout/sidebar";
import { Logo } from "@/components/common/logo";
import { NotificationCenter } from "@/components/layout/notification-center";
import { NAV_ITEMS } from "@/lib/constants";

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useUser();

  const currentNav = NAV_ITEMS.find((item) =>
    item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href)
  );

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 px-4 sm:px-6">
      <div className="flex items-center gap-3">
        {/* Mobile Sidebar Toggle Button */}
        <Button
          variant="outline"
          size="icon"
          className="md:hidden h-9 w-9 shrink-0"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>

        {/* Mobile Branding / Desktop Title */}
        <div className="flex items-center gap-2">
          <div className="flex md:hidden items-center gap-2">
            <Logo href="/app" className="text-base" />
          </div>
          <h1 className="hidden md:inline-block text-base font-semibold text-neutral-900 dark:text-neutral-100">
            {currentNav?.title || "Application"}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {user && (
          <span className="hidden sm:inline-block text-xs text-neutral-500 dark:text-neutral-400">
            {user.primaryEmailAddress?.emailAddress}
          </span>
        )}
        <NotificationCenter />
        <UserButton
          appearance={{
            elements: {
              avatarBox: "h-8 w-8 rounded-full border border-neutral-300 dark:border-neutral-700",
            },
          }}
        />
      </div>

      {/* Mobile Navigation Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 top-16 z-50 flex md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 top-16 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />

          {/* Side Drawer Content */}
          <div className="relative z-50 flex h-[calc(100vh-4rem)] w-72 max-w-[85vw] flex-col bg-white dark:bg-neutral-950 border-r border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-y-auto">
            <Sidebar onNavClick={() => setMobileOpen(false)} className="w-full border-r-0 bg-transparent" />
          </div>
        </div>
      )}
    </header>
  );
}
