import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/context/auth-context";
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

function isValidSupabaseConfig(url?: string, key?: string): boolean {
  if (!url || !key) return false;
  if (
    url.includes("your-project") ||
    url.includes("sample_") ||
    key.includes("sample_") ||
    key.includes("your_")
  ) {
    return false;
  }
  return url.startsWith("https://") || url.startsWith("http://");
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isConfigured = isValidSupabaseConfig(supabaseUrl, supabaseAnonKey);

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-white dark:bg-[#090d16] text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <ThemeProvider>
          {isConfigured ? (
            <AuthProvider>{children}</AuthProvider>
          ) : (
            <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100">
              <div className="max-w-lg w-full p-8 rounded-xl border border-slate-800 bg-slate-900 space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400 text-xs font-mono">
                    <span>⚙ Supabase Configuration Required</span>
                  </div>
                  <h1 className="text-xl font-bold tracking-tight">Supabase Keys Required</h1>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    CodeSync requires valid credentials from your Supabase Project Dashboard to handle authentication.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-3 text-xs font-mono text-slate-300">
                  <p className="text-slate-400 font-semibold">1. Obtain keys from Supabase:</p>
                  <p className="text-blue-400">https://supabase.com/dashboard</p>
                  <p className="text-slate-400 font-semibold pt-2">2. Update .env.local:</p>
                  <pre className="text-emerald-400 overflow-x-auto text-[11px]">
                    NEXT_PUBLIC_SUPABASE_URL=https://xyzcompany.supabase.co{"\n"}
                    NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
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
