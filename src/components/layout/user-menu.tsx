"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useAuth, useUser } from "@/context/auth-context";
import { Avatar } from "@/components/ui/avatar";
import { User, LogOut, ShieldCheck, ChevronDown, ExternalLink } from "lucide-react";

export function UserMenu() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!user) {
    return (
      <div className="h-7 w-7 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
    );
  }

  const initials = (user.fullName || "User")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 p-0.5 rounded-full hover:ring-2 hover:ring-slate-300 dark:hover:ring-slate-700 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="User profile menu"
      >
        <Avatar
          src={user.imageUrl}
          fallback={initials}
          className="h-7 w-7 border border-slate-200 dark:border-slate-700 shadow-2xs"
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg z-50 py-1.5 text-xs animate-in fade-in zoom-in-95 duration-150">
          {/* User Details Header */}
          <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800/80">
            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {user.fullName || "Developer"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {user.email || "No email available"}
            </p>
          </div>

          {/* Navigation Links */}
          <div className="py-1">
            <Link
              href="/app/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              <User className="h-3.5 w-3.5 text-slate-400" />
              <span>Profile Settings</span>
            </Link>
            <Link
              href="/app/admin/challenges"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
              <span>Moderation Panel</span>
            </Link>
          </div>

          {/* Sign Out Button */}
          <div className="border-t border-slate-100 dark:border-slate-800/80 pt-1">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                signOut();
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
