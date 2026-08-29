import { getSiteUrl } from "../src/lib/utils/url";

function runSiteUrlTests() {
  console.log("=== COMPREHENSIVE SITE URL RESOLUTION & AUTH REDIRECT TESTS ===\n");

  const originalEnv = { ...process.env };

  try {
    // Test 1: Explicit NEXT_PUBLIC_SITE_URL (Production Custom Domain)
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.NEXT_PUBLIC_VERCEL_URL;
    delete process.env.VERCEL_URL;

    process.env.NEXT_PUBLIC_SITE_URL = "https://codesync.dev";
    const res1 = getSiteUrl("/auth/callback?next=/app");
    if (res1 !== "https://codesync.dev/auth/callback?next=/app") {
      throw new Error(`Test 1 Failed: Expected https://codesync.dev/auth/callback?next=/app, got ${res1}`);
    }
    console.log("✅ 1. Explicit NEXT_PUBLIC_SITE_URL resolves correctly:", res1);

    // Test 2: Trailing slash normalization
    process.env.NEXT_PUBLIC_SITE_URL = "https://codesync.dev/";
    const res2 = getSiteUrl("/auth/callback?next=/app");
    if (res2 !== "https://codesync.dev/auth/callback?next=/app") {
      throw new Error(`Test 2 Failed: Expected https://codesync.dev/auth/callback?next=/app, got ${res2}`);
    }
    console.log("✅ 2. Trailing slash normalization verified:", res2);

    // Test 3: Vercel Canonical Production Domain (NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL)
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL = "codesync-project.vercel.app";
    const res3 = getSiteUrl("/auth/callback?next=/app");
    if (res3 !== "https://codesync-project.vercel.app/auth/callback?next=/app") {
      throw new Error(`Test 3 Failed: Expected https://codesync-project.vercel.app/auth/callback?next=/app, got ${res3}`);
    }
    console.log("✅ 3. Vercel Canonical Production variable resolves correctly:", res3);

    // Test 4: Vercel Preview Deployment URL (NEXT_PUBLIC_VERCEL_URL)
    delete process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
    process.env.NEXT_PUBLIC_VERCEL_URL = "codesync-branch-123.vercel.app";
    const res4 = getSiteUrl("/auth/callback?next=/reset-password");
    if (res4 !== "https://codesync-branch-123.vercel.app/auth/callback?next=/reset-password") {
      throw new Error(`Test 4 Failed: Expected https://codesync-branch-123.vercel.app/auth/callback?next=/reset-password, got ${res4}`);
    }
    console.log("✅ 4. Vercel Preview deployment variable resolves correctly:", res4);

    // Test 5: Local Development Fallback
    delete process.env.NEXT_PUBLIC_VERCEL_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.VERCEL_URL;
    const res5 = getSiteUrl("/auth/callback?next=/app");
    if (res5 !== "http://localhost:3000/auth/callback?next=/app") {
      throw new Error(`Test 5 Failed: Expected http://localhost:3000/auth/callback?next=/app, got ${res5}`);
    }
    console.log("✅ 5. Localhost fallback verified for local development:", res5);

    // Test 6: Root base URL without path
    const res6 = getSiteUrl();
    if (res6 !== "http://localhost:3000") {
      throw new Error(`Test 6 Failed: Expected http://localhost:3000, got ${res6}`);
    }
    console.log("✅ 6. Base URL without path returns clean origin:", res6);

    console.log("\n=========================================================");
    console.log("🎉 ALL SITE URL RESOLUTION TESTS PASSED 100%! 🎉");
    console.log("=========================================================");
  } finally {
    process.env = originalEnv;
  }
}

runSiteUrlTests();
