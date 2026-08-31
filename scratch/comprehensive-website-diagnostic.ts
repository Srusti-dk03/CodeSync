import dotenv from "dotenv";
import path from "path";
import mongoose from "mongoose";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

async function runComprehensiveDiagnostics() {
  console.log("===============================================================");
  console.log("          CODESYNC FULL AUDIT & DIAGNOSTIC SUITE               ");
  console.log("===============================================================\n");

  const issues: { category: string; severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW"; message: string; details?: any }[] = [];

  // --------------------------------------------------------------------------
  // 1. Environment Variable Audit
  // --------------------------------------------------------------------------
  console.log("[1] Auditing Environment Variables...");
  const rawMongoUri = process.env.MONGODB_URI || "";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const geminiApiKey = process.env.GEMINI_API_KEY || "";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";

  console.log(`- Supabase URL: ${supabaseUrl ? "Present (" + supabaseUrl + ")" : "MISSING"}`);
  console.log(`- Supabase Anon Key: ${supabaseAnonKey ? "Present (Starts with " + supabaseAnonKey.substring(0, 15) + "...)" : "MISSING"}`);
  console.log(`- Gemini API Key: ${geminiApiKey ? "Present (Starts with " + geminiApiKey.substring(0, 10) + "...)" : "MISSING"}`);
  console.log(`- App URL: ${appUrl}`);
  console.log(`- API URL: ${apiUrl}`);

  if (rawMongoUri.includes("<") || rawMongoUri.includes(">")) {
    issues.push({
      category: "Environment & Configuration",
      severity: "CRITICAL",
      message: "MONGODB_URI in .env.local contains unescaped placeholder brackets `<Srusti03062026>`. This causes all MongoDB operations to fail with 'bad auth: authentication failed'.",
      details: { rawUriSnippet: rawMongoUri.substring(0, 45) + "..." }
    });
    console.log("❌ CRITICAL: MONGODB_URI contains unescaped angle brackets `<...>`!");
  } else {
    console.log("✓ MONGODB_URI syntax is valid.");
  }

  // Test MongoDB Connection with raw vs cleaned password
  console.log("\n[2] Testing MongoDB Database Connection...");
  const cleanedMongoUri = rawMongoUri.replace(/<([^>]+)>/g, "$1");

  // Attempt raw connection
  try {
    const rawConn = await mongoose.createConnection(rawMongoUri, { serverSelectionTimeoutMS: 3000 }).asPromise();
    console.log("✓ Raw MONGODB_URI connected successfully.");
    await rawConn.close();
  } catch (err: any) {
    console.log(`❌ Raw MONGODB_URI connection failed: ${err.message}`);
  }

  // Attempt cleaned connection
  try {
    const cleanedConn = await mongoose.createConnection(cleanedMongoUri, { serverSelectionTimeoutMS: 5000 }).asPromise();
    console.log("✓ Cleaned MONGODB_URI connected successfully to Atlas!");
    const collections = await cleanedConn.db?.listCollections().toArray();
    console.log(`  Found ${collections?.length || 0} collections in Atlas database: ${(collections || []).map(c => c.name).join(", ")}`);
    await cleanedConn.close();
  } catch (err: any) {
    issues.push({
      category: "Database",
      severity: "HIGH",
      message: `Cleaned MongoDB URI failed to connect: ${err.message}`
    });
    console.log(`❌ Cleaned MONGODB_URI connection failed: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // 3. Supabase Auth Diagnostic
  // --------------------------------------------------------------------------
  console.log("\n[3] Testing Supabase Authentication Configuration...");
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    });
    if (res.ok) {
      const settings = await res.json();
      console.log(`✓ Supabase project responded (HTTP ${res.status}).`);
      console.log(`  Email auth enabled: ${settings.external?.email !== false}`);
      console.log(`  Google auth enabled: ${!!settings.external?.google}`);
    } else {
      console.log(`⚠️ Supabase settings returned HTTP ${res.status}: ${res.statusText}`);
    }
  } catch (err: any) {
    issues.push({
      category: "Authentication (Supabase)",
      severity: "HIGH",
      message: `Failed to communicate with Supabase Auth: ${err.message}`
    });
    console.log(`❌ Supabase test failed: ${err.message}`);
  }

  // --------------------------------------------------------------------------
  // 4. Testing Express Backend API Routes (Port 5000)
  // --------------------------------------------------------------------------
  console.log("\n[4] Testing Express API Endpoints (http://localhost:5000)...");
  const endpointsToTest = [
    { method: "GET", path: "/health", auth: false, expectedStatus: [200] },
    { method: "GET", path: "/api/health", auth: false, expectedStatus: [200] },
    { method: "GET", path: "/api/teams/public", auth: false, expectedStatus: [200] },
    { method: "GET", path: "/api/leaderboard/global", auth: false, expectedStatus: [200] },
    { method: "GET", path: "/api/challenges?scope=PUBLIC", auth: false, expectedStatus: [200] },
    { method: "GET", path: "/api/public/users/nonexistentuser", auth: false, expectedStatus: [404] },
    { method: "GET", path: "/api/users/me", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/dashboard", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/badges", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/activity", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/notifications", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/verifications", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/mastery", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/analytics", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/insights", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/admin/reports", auth: true, expectedStatus: [401] },
    { method: "GET", path: "/api/admin/stats", auth: true, expectedStatus: [401] },
  ];

  for (const ep of endpointsToTest) {
    try {
      const res = await fetch(`http://localhost:5000${ep.path}`, {
        method: ep.method,
      });
      const data = await res.json().catch(() => ({}));
      const ok = ep.expectedStatus.includes(res.status);
      if (ok) {
        console.log(`  ✓ ${ep.method} ${ep.path} -> HTTP ${res.status}`);
      } else {
        console.log(`  ❌ ${ep.method} ${ep.path} -> HTTP ${res.status} (Expected: ${ep.expectedStatus.join(",")})`);
        issues.push({
          category: "API Endpoint",
          severity: "MEDIUM",
          message: `Endpoint ${ep.method} ${ep.path} returned unexpected status HTTP ${res.status}`,
          details: { response: data }
        });
      }
    } catch (err: any) {
      console.log(`  ❌ ${ep.method} ${ep.path} -> FAILED: ${err.message}`);
      issues.push({
        category: "API Server",
        severity: "HIGH",
        message: `Endpoint ${ep.method} ${ep.path} connection failed: ${err.message}`
      });
    }
  }

  // --------------------------------------------------------------------------
  // 5. Testing Next.js Frontend Routes (Port 3001)
  // --------------------------------------------------------------------------
  console.log("\n[5] Testing Next.js Frontend Routes (http://localhost:3001)...");
  const nextRoutesToTest = [
    { path: "/", expectedStatus: [200], name: "Landing Page" },
    { path: "/sign-in", expectedStatus: [200], name: "Sign In Page" },
    { path: "/sign-up", expectedStatus: [200], name: "Sign Up Page" },
    { path: "/forgot-password", expectedStatus: [200], name: "Forgot Password Page" },
    { path: "/reset-password", expectedStatus: [200], name: "Reset Password Page" },
    { path: "/u/testuser", expectedStatus: [200, 404], name: "Public User Profile" },
    { path: "/app", expectedStatus: [307, 308, 302], redirect: true, name: "Dashboard (Protected Route)" },
    { path: "/app/challenges", expectedStatus: [307, 308, 302], redirect: true, name: "Challenges (Protected Route)" },
    { path: "/app/leaderboard", expectedStatus: [307, 308, 302], redirect: true, name: "Leaderboard (Protected Route)" },
    { path: "/app/teams", expectedStatus: [307, 308, 302], redirect: true, name: "Teams (Protected Route)" },
    { path: "/app/verification", expectedStatus: [307, 308, 302], redirect: true, name: "Verification (Protected Route)" },
  ];

  for (const r of nextRoutesToTest) {
    try {
      const res = await fetch(`http://localhost:3001${r.path}`, {
        redirect: "manual",
      });
      const ok = r.expectedStatus.includes(res.status);
      const loc = res.headers.get("location");
      if (ok) {
        console.log(`  ✓ ${r.name} (${r.path}) -> HTTP ${res.status}${loc ? ` (Redirects to: ${loc})` : ""}`);
      } else {
        console.log(`  ❌ ${r.name} (${r.path}) -> HTTP ${res.status} (Expected: ${r.expectedStatus.join(",")})`);
        issues.push({
          category: "Next.js Route",
          severity: "MEDIUM",
          message: `Route ${r.path} returned unexpected status HTTP ${res.status}`
        });
      }
    } catch (err: any) {
      console.log(`  ❌ ${r.name} (${r.path}) -> FAILED: ${err.message}`);
    }
  }

  // --------------------------------------------------------------------------
  // 6. External LeetCode & Gemini AI Integrations
  // --------------------------------------------------------------------------
  console.log("\n[6] Testing LeetCode GraphQL and Gemini AI Integrations...");
  // LeetCode test
  try {
    const lcRes = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query getUserProfile($username: String!) {
            matchedUser(username: $username) {
              username
              submitStatsGlobal {
                acSubmissionNum {
                  difficulty
                  count
                }
              }
            }
          }
        `,
        variables: { username: "tourist" },
      }),
    });
    const lcData = await lcRes.json();
    if (lcData?.data?.matchedUser) {
      console.log(`✓ LeetCode GraphQL API is accessible and working.`);
    } else {
      console.log(`⚠️ LeetCode GraphQL returned unexpected payload.`);
    }
  } catch (err: any) {
    console.log(`❌ LeetCode GraphQL failed: ${err.message}`);
    issues.push({
      category: "LeetCode Integration",
      severity: "HIGH",
      message: `LeetCode GraphQL connection failed: ${err.message}`
    });
  }

  // Gemini AI test
  try {
    const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Hello, reply with OK if you are working." }] }],
      }),
    });
    if (geminiRes.ok) {
      console.log(`✓ Gemini AI API is accessible and working (HTTP ${geminiRes.status}).`);
    } else {
      const geminiErr = await geminiRes.json().catch(() => ({}));
      console.log(`⚠️ Gemini AI API returned HTTP ${geminiRes.status}: ${JSON.stringify(geminiErr?.error?.message || geminiErr)}`);
      issues.push({
        category: "Gemini AI Integration",
        severity: "HIGH",
        message: `Gemini API key or model error: ${geminiErr?.error?.message || geminiRes.statusText}`
      });
    }
  } catch (err: any) {
    console.log(`❌ Gemini AI failed: ${err.message}`);
    issues.push({
      category: "Gemini AI Integration",
      severity: "HIGH",
      message: `Gemini AI fetch failed: ${err.message}`
    });
  }

  console.log("\n===============================================================");
  console.log("                     AUDIT SUMMARY                             ");
  console.log("===============================================================");
  console.log(`Total Issues Identified: ${issues.length}`);
  for (const [i, issue] of issues.entries()) {
    console.log(`[#${i + 1}] [${issue.severity}] [${issue.category}]: ${issue.message}`);
  }
}

runComprehensiveDiagnostics().catch(console.error);
