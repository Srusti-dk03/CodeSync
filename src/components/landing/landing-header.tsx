"use client";

import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { Logo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/common/theme-toggle";

export function LandingHeader() {
  const { isSignedIn } = useAuth();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md transition-colors">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2.5">
          <ThemeToggle />
          {isSignedIn ? (
            <Button asChild size="sm" className="text-xs h-8">
              <Link href="/app">Go to Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="text-xs h-8 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">
                <Link href="/sign-in">Sign In</Link>
              </Button>
              <Button asChild size="sm" className="text-xs h-8">
                <Link href="/sign-up">Get Started</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
