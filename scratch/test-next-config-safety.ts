import nextConfig from "../next.config";

async function runTests() {
  console.log("Testing next.config.ts safety checks...");

  // Scenario 1: Development with missing API URL -> should fallback to localhost:5000 rewrites
  (process.env as any).NODE_ENV = "development";
  delete process.env.VERCEL;
  delete process.env.VERCEL_ENV;
  delete process.env.NEXT_PUBLIC_API_URL;
  delete process.env.API_URL;

  const devRewrites = await (nextConfig.rewrites as any)();
  if (devRewrites[0].destination !== "http://localhost:5000/api/:path*") {
    throw new Error("Dev fallback test failed");
  }
  console.log("✅ 1. Development fallback to localhost:5000 works.");

  // Scenario 2: Production with missing API URL -> should throw error
  (process.env as any).NODE_ENV = "production";
  let threwOnMissingProd = false;
  try {
    await (nextConfig.rewrites as any)();
  } catch (err: any) {
    threwOnMissingProd = true;
    console.log("✅ 2. Production missing URL threw error as expected:", err.message);
  }
  if (!threwOnMissingProd) throw new Error("Expected missing production URL to throw");

  // Scenario 3: Production on Vercel with localhost URL -> should throw error
  process.env.VERCEL = "1";
  process.env.NEXT_PUBLIC_API_URL = "http://localhost:5000";
  let threwOnVercelLocalhost = false;
  try {
    await (nextConfig.rewrites as any)();
  } catch (err: any) {
    threwOnVercelLocalhost = true;
    console.log("✅ 3. Production on Vercel with localhost threw error as expected:", err.message);
  }
  if (!threwOnVercelLocalhost) throw new Error("Expected Vercel localhost to throw");

  // Scenario 4: Production on Vercel with Render URL -> should succeed with Render destination
  process.env.NEXT_PUBLIC_API_URL = "https://codesync-express.onrender.com";
  const prodRewrites = await (nextConfig.rewrites as any)();
  if (prodRewrites[0].destination !== "https://codesync-express.onrender.com/api/:path*") {
    throw new Error(`Production Render URL test failed, got: ${prodRewrites[0].destination}`);
  }
  console.log("✅ 4. Production on Vercel with Render URL correctly configured:", prodRewrites[0].destination);

  console.log("🎉 All next.config.ts safety tests passed!");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
