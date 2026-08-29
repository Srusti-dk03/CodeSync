/**
 * Environment-aware helper to resolve the base Site URL for auth redirects, email verification, callbacks, and sharing.
 *
 * Resolution Hierarchy:
 * 1. `process.env.NEXT_PUBLIC_SITE_URL` (preferred explicit production / custom domain)
 * 2. In Browser: `window.location.origin` (current browser origin, e.g. https://your-app.vercel.app)
 * 3. `process.env.NEXT_PUBLIC_APP_URL` (existing project app URL variable if not localhost in production)
 * 4. `process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL` (Vercel canonical production domain)
 * 5. `process.env.NEXT_PUBLIC_VERCEL_URL` / `process.env.VERCEL_URL` (Vercel deployment URL)
 * 6. Fallback: "http://localhost:3000" (for local development)
 */
export function getSiteUrl(path: string = ""): string {
  let siteUrl = "";

  // 1. Explicit production / custom site URL
  if (process.env.NEXT_PUBLIC_SITE_URL && process.env.NEXT_PUBLIC_SITE_URL.trim()) {
    siteUrl = process.env.NEXT_PUBLIC_SITE_URL.trim();
  }
  // 2. Browser runtime: window.location.origin is always accurate for the active user session
  else if (typeof window !== "undefined" && window.location?.origin) {
    siteUrl = window.location.origin;
  }
  // 3. Existing project NEXT_PUBLIC_APP_URL variable
  else if (process.env.NEXT_PUBLIC_APP_URL && process.env.NEXT_PUBLIC_APP_URL.trim()) {
    const candidate = process.env.NEXT_PUBLIC_APP_URL.trim();
    if (process.env.NODE_ENV === "production" && candidate.includes("localhost")) {
      if (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL) {
        siteUrl = `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`;
      } else if (process.env.NEXT_PUBLIC_VERCEL_URL || process.env.VERCEL_URL) {
        const vUrl = process.env.NEXT_PUBLIC_VERCEL_URL || process.env.VERCEL_URL;
        siteUrl = `https://${vUrl}`;
      } else {
        siteUrl = candidate;
      }
    } else {
      siteUrl = candidate;
    }
  }
  // 4. Vercel System Variables
  else if (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL) {
    siteUrl = `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`;
  } else if (process.env.NEXT_PUBLIC_VERCEL_URL || process.env.VERCEL_URL) {
    const vUrl = process.env.NEXT_PUBLIC_VERCEL_URL || process.env.VERCEL_URL;
    siteUrl = `https://${vUrl}`;
  }
  // 5. Fallback for local development
  else {
    siteUrl = "http://localhost:3000";
  }

  // Ensure protocol prefix
  if (!siteUrl.startsWith("http://") && !siteUrl.startsWith("https://")) {
    siteUrl = `https://${siteUrl}`;
  }

  // Strip trailing slashes
  siteUrl = siteUrl.replace(/\/+$/, "");

  // Attach path if provided
  if (!path) return siteUrl;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl}${cleanPath}`;
}
