import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/theme-provider";
import { APP_NAME, APP_TAGLINE, APP_DESCRIPTION } from "@/lib/constants";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: APP_DESCRIPTION,
};

function isValidClerkKey(key?: string): boolean {
  if (!key) return false;
  if (key.includes("sample_codesync_key") || key.includes("your_clerk")) return false;
  return key.startsWith("pk_test_") || key.startsWith("pk_live_");
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const isClerkConfigured = isValidClerkKey(clerkKey);

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-white dark:bg-[#090d16] text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <ThemeProvider>
          {isClerkConfigured ? (
            <ClerkProvider>{children}</ClerkProvider>
          ) : (
            <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100">
              <div className="max-w-lg w-full p-8 rounded-xl border border-slate-800 bg-slate-900 space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs font-mono">
                    <span>⚙ Configuration Required</span>
                  </div>
                  <h1 className="text-xl font-bold tracking-tight">Valid Clerk Keys Required</h1>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    CodeSync requires valid API keys from your Clerk Dashboard to handle authentication.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-3 text-xs font-mono text-slate-300">
                  <p className="text-slate-400 font-semibold">1. Obtain keys from Clerk:</p>
                  <p className="text-amber-400">https://dashboard.clerk.com</p>
                  <p className="text-slate-400 font-semibold pt-2">2. Update .env.local:</p>
                  <pre className="text-emerald-400 overflow-x-auto text-[11px]">
                    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...{"\n"}
                    CLERK_SECRET_KEY=sk_test_...
                  </pre>
                </div>

                <div className="text-[11px] text-slate-500">
                  After saving your keys in <code className="text-slate-300 font-mono">.env.local</code>, restart the dev server with <code className="text-slate-300 font-mono">npm run dev</code>.
                </div>
              </div>
            </div>
          )}
        </ThemeProvider>
      </body>
    </html>
  );
}
