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
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col items-center justify-center p-4">
      <Card className="border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm max-w-lg w-full">
        <CardHeader className="text-center p-6 pb-2 space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <Badge variant="outline" className="mb-2 text-[10px] text-amber-600 border-amber-300 dark:text-amber-400">
              CodeSync Verification Token
            </Badge>
            <CardTitle className="text-lg font-bold text-neutral-900 dark:text-neutral-50">
              LeetCode Ownership Verification
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              This unique URL is used to verify LeetCode profile ownership on CodeSync.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-6 py-4">
          <div className="p-4 rounded-lg bg-neutral-100 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-center">
            <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider block mb-1">
              Verification Token
            </span>
            <code className="text-base font-mono font-bold text-neutral-900 dark:text-neutral-100 selection:bg-amber-200">
              {token}
            </code>
          </div>

          <div className="text-xs text-neutral-600 dark:text-neutral-400 space-y-2 bg-neutral-50 dark:bg-neutral-800/50 p-4 rounded-lg border border-neutral-200/60 dark:border-neutral-700/50">
            <h4 className="font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5 text-xs">
              <Code2 className="h-3.5 w-3.5 text-amber-500" />
              How to complete verification:
            </h4>
            <ol className="list-decimal pl-4 space-y-1 text-[11px]">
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
