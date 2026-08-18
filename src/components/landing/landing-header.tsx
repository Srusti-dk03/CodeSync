"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Logo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";

export function LandingHeader() {
  const { isSignedIn } = useAuth();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-3">
          {isSignedIn ? (
            <Button asChild size="sm">
              <Link href="/app">Go to App</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/sign-in">Sign In</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/sign-up">Get Started</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
