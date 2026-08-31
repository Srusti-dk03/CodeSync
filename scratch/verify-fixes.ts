import dotenv from "dotenv";
import path from "path";
import http from "http";
import { createApp } from "../src/server/app";
import mongoose from "mongoose";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

async function verifyAllFixes() {
  console.log("===============================================================");
  console.log("    VERIFICATION SUITE: CORS & PUBLIC ROUTE AUTHORIZATION     ");
  console.log("===============================================================\n");

  const app = createApp();
  const server = http.createServer(app);

  const testPort = 5055;
  await new Promise<void>((resolve) => {
    server.listen(testPort, "127.0.0.1", () => resolve());
  });

  const baseUrl = `http://127.0.0.1:${testPort}`;
  let allPassed = true;

  function assertTest(name: string, condition: boolean, details?: string) {
    if (condition) {
      console.log(`✓ [PASS] ${name}`);
    } else {
      console.log(`❌ [FAIL] ${name} ${details ? `(${details})` : ""}`);
      allPassed = false;
    }
  }

  // --------------------------------------------------------------------------
  // SECTION 1: PUBLIC ENDPOINTS (Must allow unauthenticated access)
  // --------------------------------------------------------------------------
  console.log("[SECTION 1] Testing Public Route Authorization...");

  // 1A. GET /api/teams/public
  try {
    const res = await fetch(`${baseUrl}/api/teams/public`);
    const data = await res.json();
    assertTest(
      "GET /api/teams/public allows unauthenticated access (HTTP 200)",
      res.status === 200 && Array.isArray(data),
      `Got status ${res.status}`
    );
    // Security check: no private teams, no invite codes exposed
    const exposedInvite = Array.isArray(data) && data.some((t: any) => t.inviteCode || t.visibility !== "PUBLIC");
    assertTest(
      "GET /api/teams/public does NOT leak private teams or invite codes",
      !exposedInvite
    );
  } catch (err: any) {
    assertTest("GET /api/teams/public request", false, err.message);
  }

  // 1B. GET /api/leaderboard/global
  try {
    const res = await fetch(`${baseUrl}/api/leaderboard/global`);
    const data = await res.json();
    assertTest(
      "GET /api/leaderboard/global allows unauthenticated access (HTTP 200)",
      res.status === 200,
      `Got status ${res.status}`
    );
  } catch (err: any) {
    assertTest("GET /api/leaderboard/global request", false, err.message);
  }

  // 1C. GET /api/challenges?scope=PUBLIC
  try {
    const res = await fetch(`${baseUrl}/api/challenges?scope=PUBLIC`);
    const data = await res.json();
    assertTest(
      "GET /api/challenges?scope=PUBLIC allows unauthenticated access (HTTP 200)",
      res.status === 200 && Array.isArray(data),
      `Got status ${res.status}`
    );
    // Security check: ensure no PERSONAL / PRIVATE challenges are returned
    const leakedPersonal = Array.isArray(data) && data.some((c: any) => c.visibility === "PERSONAL" || c.visibility === "PRIVATE");
    assertTest(
      "GET /api/challenges?scope=PUBLIC does NOT leak personal/private challenges",
      !leakedPersonal
    );
  } catch (err: any) {
    assertTest("GET /api/challenges?scope=PUBLIC request", false, err.message);
  }

  // 1D. GET /api/challenges (general unauthenticated discovery)
  try {
    const res = await fetch(`${baseUrl}/api/challenges`);
    const data = await res.json();
    assertTest(
      "GET /api/challenges allows unauthenticated access for public discovery (HTTP 200)",
      res.status === 200 && Array.isArray(data),
      `Got status ${res.status}`
    );
  } catch (err: any) {
    assertTest("GET /api/challenges request", false, err.message);
  }

  // --------------------------------------------------------------------------
  // SECTION 2: PROTECTED ENDPOINTS (Must strictly reject with 401 Unauthorized)
  // --------------------------------------------------------------------------
  console.log("\n[SECTION 2] Testing Protected Endpoints (Must return 401)...");

  const protectedEndpoints = [
    { method: "GET", path: "/api/challenges?scope=my", name: "Personal Challenges (scope=my)" },
    { method: "POST", path: "/api/challenges", name: "Create Challenge" },
    { method: "GET", path: "/api/dashboard", name: "Dashboard" },
    { method: "GET", path: "/api/mastery", name: "Skill Mastery" },
    { method: "GET", path: "/api/notifications", name: "Notifications" },
    { method: "GET", path: "/api/badges", name: "Badges" },
    { method: "GET", path: "/api/activity", name: "Activity Feed" },
    { method: "GET", path: "/api/users/me", name: "Current User Profile" },
    { method: "POST", path: "/api/teams", name: "Create Team" },
    { method: "GET", path: "/api/teams", name: "User Teams List" },
    { method: "GET", path: "/api/teams/some-team-id", name: "Team Details" },
    { method: "GET", path: "/api/leaderboard/teams/some-team-id", name: "Team Leaderboard" },
    { method: "GET", path: "/api/analytics", name: "User Analytics" },
    { method: "GET", path: "/api/insights", name: "AI Insights" },
    { method: "GET", path: "/api/admin/reports", name: "Admin Reports" },
    { method: "GET", path: "/api/admin/stats", name: "Admin Stats" },
  ];

  for (const ep of protectedEndpoints) {
    try {
      const res = await fetch(`${baseUrl}${ep.path}`, { method: ep.method });
      assertTest(
        `${ep.method} ${ep.path} (${ep.name}) correctly rejected without auth (HTTP 401)`,
        res.status === 401,
        `Got status ${res.status}`
      );
    } catch (err: any) {
      assertTest(`${ep.method} ${ep.path} request`, false, err.message);
    }
  }

  // --------------------------------------------------------------------------
  // SECTION 3: LOCAL CORS BEHAVIOR
  // --------------------------------------------------------------------------
  console.log("\n[SECTION 3] Testing CORS Policy...");

  // 3A. Preflight OPTIONS from http://localhost:3001
  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:3001",
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "Authorization, Content-Type",
      },
    });
    const allowOrigin = res.headers.get("access-control-allow-origin");
    const allowCreds = res.headers.get("access-control-allow-credentials");
    assertTest(
      "Preflight OPTIONS from http://localhost:3001 succeeds (HTTP 204 or 200)",
      res.status === 204 || res.status === 200,
      `Status: ${res.status}`
    );
    assertTest(
      "Access-Control-Allow-Origin header is returned for http://localhost:3001",
      allowOrigin === "http://localhost:3001",
      `Got allowOrigin: ${allowOrigin}`
    );
    assertTest(
      "Access-Control-Allow-Credentials header is true",
      allowCreds === "true",
      `Got allowCreds: ${allowCreds}`
    );
  } catch (err: any) {
    assertTest("CORS preflight request", false, err.message);
  }

  // 3B. Direct GET request with Origin http://localhost:3001
  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      method: "GET",
      headers: {
        Origin: "http://localhost:3001",
      },
    });
    const allowOrigin = res.headers.get("access-control-allow-origin");
    assertTest(
      "GET with Origin: http://localhost:3001 succeeds with 200 and correct CORS header",
      res.status === 200 && allowOrigin === "http://localhost:3001",
      `Status: ${res.status}, allowOrigin: ${allowOrigin}`
    );
  } catch (err: any) {
    assertTest("GET with localhost:3001 origin", false, err.message);
  }

  // 3C. Direct GET request with Origin http://localhost:3000
  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      method: "GET",
      headers: {
        Origin: "http://localhost:3000",
      },
    });
    const allowOrigin = res.headers.get("access-control-allow-origin");
    assertTest(
      "GET with Origin: http://localhost:3000 succeeds with 200 and correct CORS header",
      res.status === 200 && allowOrigin === "http://localhost:3000",
      `Status: ${res.status}, allowOrigin: ${allowOrigin}`
    );
  } catch (err: any) {
    assertTest("GET with localhost:3000 origin", false, err.message);
  }

  // 3D. Request from unauthorized malicious origin
  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      method: "GET",
      headers: {
        Origin: "http://malicious-attacker-site.com",
      },
    });
    const allowOrigin = res.headers.get("access-control-allow-origin");
    assertTest(
      "Unauthorized external origin is rejected (HTTP 403 or disallowed)",
      res.status === 403 || allowOrigin !== "http://malicious-attacker-site.com",
      `Status: ${res.status}, allowOrigin: ${allowOrigin}`
    );
  } catch (err: any) {
    assertTest("Unauthorized origin request", false, err.message);
  }

  server.close();
  await mongoose.disconnect().catch(() => {});

  console.log("\n===============================================================");
  if (allPassed) {
    console.log("            ALL VERIFICATION TESTS PASSED (100%)              ");
  } else {
    console.log("         SOME VERIFICATION TESTS FAILED — CHECK ABOVE          ");
  }
  console.log("===============================================================");

  process.exit(allPassed ? 0 : 1);
}

verifyAllFixes().catch((err) => {
  console.error("Verification suite error:", err);
  process.exit(1);
});
