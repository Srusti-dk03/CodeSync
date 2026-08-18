import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

// Define routes that require authentication
const isProtectedRoute = createRouteMatcher(["/app(.*)"]);
const isPublicAuthRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

function isValidClerkPublishableKey(key?: string): boolean {
  if (!key) return false;
  if (key.includes("sample_codesync_key") || key.includes("your_clerk")) return false;
  return key.startsWith("pk_test_") || key.startsWith("pk_live_");
}

function isValidClerkSecretKey(key?: string): boolean {
  if (!key) return false;
  if (key.includes("sample_codesync_key") || key.includes("your_clerk")) return false;
  return key.startsWith("sk_test_") || key.startsWith("sk_live_");
}

function hasValidClerkKeys(): boolean {
  const pubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!pubKey || !secretKey) return false;
  return isValidClerkPublishableKey(pubKey) && isValidClerkSecretKey(secretKey);
}

const clerkHandler = clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();
  if (userId && isPublicAuthRoute(req)) {
    return NextResponse.redirect(new URL("/app", req.url));
  }
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export default function middleware(req: NextRequest, event: any) {
  if (!hasValidClerkKeys()) {
    return NextResponse.next();
  }
  return clerkHandler(req, event);
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|json|webmanifest|ttf|woff2?|png|jpg|jpeg|gif|svg|svgz|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};

