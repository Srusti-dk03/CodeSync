import Link from "next/link";
import { Code2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/constants";

interface LogoProps {
  className?: string;
  showTagline?: boolean;
  href?: string;
}

export function Logo({ className, href = "/" }: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 font-bold tracking-tight text-slate-900 transition-opacity hover:opacity-90",
        className
      )}
    >
      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
        <Code2 className="h-4 w-4" />
      </div>
      <span className="text-base font-semibold tracking-tight text-slate-900">{APP_NAME}</span>
    </Link>
  );
}
