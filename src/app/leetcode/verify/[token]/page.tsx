import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, ExternalLink, Code2 } from "lucide-react";

interface VerificationTokenPageProps {
  params: Promise<{ token: string }>;
}

export default async function VerificationTokenPage({ params }: VerificationTokenPageProps) {
  const { token } = await params;

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#090d16] flex flex-col items-center justify-center p-4 transition-colors">
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs max-w-lg w-full">
        <CardHeader className="text-center p-6 pb-2 space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <Badge variant="accent" className="mb-2 text-[10px]">
              CodeSync Verification Token
            </Badge>
            <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
              LeetCode Ownership Verification
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              This unique URL is used to verify LeetCode profile ownership on CodeSync.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-6 py-4">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
              Verification Token
            </span>
            <code className="text-base font-mono font-bold text-slate-900 dark:text-slate-100 selection:bg-blue-100 dark:selection:bg-blue-950">
              {token}
            </code>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-800">
            <h4 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-xs">
              <Code2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              How to complete verification:
            </h4>
            <ol className="list-decimal pl-4 space-y-1 text-[11px] leading-relaxed">
              <li>Keep this URL added in the <strong>Websites</strong> section of your LeetCode profile.</li>
              <li>Return to your CodeSync dashboard.</li>
              <li>Click <strong>&quot;Verify Profile&quot;</strong> to confirm profile ownership.</li>
            </ol>
          </div>
        </CardContent>

        <CardFooter className="p-6 pt-2 flex justify-center">
          <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
            <Link href="/app">
              Return to CodeSync Dashboard
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
