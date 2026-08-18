import { SignUp } from "@clerk/nextjs";
import { Logo } from "@/components/common/logo";
import { APP_TAGLINE } from "@/lib/constants";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50/70 dark:bg-[#090d16] transition-colors">
      <div className="mb-6 text-center space-y-1.5">
        <Logo />
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {APP_TAGLINE}
        </p>
      </div>

      <div className="w-full max-w-md flex justify-center">
        <SignUp
          fallbackRedirectUrl="/app"
          signInFallbackRedirectUrl="/app"
          appearance={{
            elements: {
              rootBox: "w-full flex justify-center",
              card: "shadow-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900",
              headerTitle: "text-lg font-bold text-slate-900 dark:text-slate-100",
              headerSubtitle: "text-xs text-slate-500 dark:text-slate-400",
              socialButtonsBlockButton:
                "border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200",
              formFieldInput:
                "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100",
              formFieldLabel:
                "text-xs font-medium text-slate-700 dark:text-slate-300",
              formButtonPrimary:
                "bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-xs",
              footerActionLink: "text-blue-600 dark:text-blue-400 font-medium hover:underline",
            },
          }}
        />
      </div>
    </div>
  );
}
