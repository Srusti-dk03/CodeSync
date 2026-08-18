import { SignUp } from "@clerk/nextjs";
import { Logo } from "@/components/common/logo";
import { APP_TAGLINE } from "@/lib/constants";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-neutral-50 dark:bg-neutral-950">
      <div className="mb-6 text-center space-y-2">
        <Logo />
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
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
              card: "shadow-md rounded-xl border border-neutral-200 dark:border-neutral-800 dark:bg-neutral-900",
              headerTitle: "text-lg font-bold text-neutral-900 dark:text-white",
              headerSubtitle: "text-xs text-neutral-500 dark:text-neutral-400",
              socialButtonsBlockButton:
                "border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-sm font-medium",
              formButtonPrimary:
                "bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 text-sm font-medium",
              footerActionLink: "text-neutral-900 dark:text-white font-medium hover:underline",
            },
          }}
        />
      </div>
    </div>
  );
}
