import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, ExternalLink, ArrowRight } from "lucide-react";

export default async function VerificationTokenPage() {
  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#090d16] flex flex-col items-center justify-center p-4 transition-colors">
      <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs max-w-lg w-full">
        <CardHeader className="text-center p-6 pb-2 space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <Badge variant="accent" className="mb-2 text-[10px]">
              CodeSync Verification
            </Badge>
            <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
              LeetCode Account Verification
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              LeetCode account ownership verification is now handled seamlessly inside your dashboard.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-6 py-4">
          <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
            <p className="leading-relaxed">
              You no longer need to edit your LeetCode profile or paste verification links.
              Head over to the CodeSync dashboard to complete verification by solving a quick assigned problem!
            </p>
          </div>
        </CardContent>

        <CardFooter className="p-6 pt-2 flex justify-center">
          <Button asChild className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white">
            <Link href="/app">
              Go to CodeSync Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
