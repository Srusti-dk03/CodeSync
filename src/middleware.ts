import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const isProtectedRoute = (path: string) => path.startsWith("/app");
const isPublicAuthRoute = (path: string) =>
  path.startsWith("/sign-in") ||
  path.startsWith("/sign-up") ||
  path.startsWith("/forgot-password") ||
  path.startsWith("/reset-password");

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const { supabaseResponse, user } = await updateSession(request);

  // If user is authenticated and visits public auth pages, redirect to /app
  if (user && isPublicAuthRoute(pathname)) {
    return NextResponse.redirect(new URL("/app", request.url));
  }

  // If user is unauthenticated and attempts to access protected routes, redirect to /sign-in
  if (!user && isProtectedRoute(pathname)) {
    const redirectUrl = new URL("/sign-in", request.url);
    redirectUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static assets
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
