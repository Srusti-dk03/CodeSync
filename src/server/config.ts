import dotenv from "dotenv";
import path from "path";

// Load environment variables from .env.local if present, then .env
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

export const config = {
  port: parseInt(process.env.PORT || "5000", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGODB_URI || "mongodb://localhost:27017/codesync",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  clientUrl:
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.CLIENT_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000",
  apiRateLimitWindowMs: parseInt(process.env.API_RATE_LIMIT_WINDOW_MS || "900000", 10),
  apiRateLimitMax: parseInt(process.env.API_RATE_LIMIT_MAX || "300", 10),
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.6-flash",
};

export function validateEnv(): void {
  const missingSecrets: string[] = [];

  if (!config.supabaseUrl) missingSecrets.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!config.supabaseAnonKey && !config.supabaseServiceRoleKey) {
    missingSecrets.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  if (!config.mongoUri) missingSecrets.push("MONGODB_URI");
  if (!config.geminiApiKey) missingSecrets.push("GEMINI_API_KEY");

  if (missingSecrets.length > 0) {
    const errorMsg = `[Config Warning] Missing server environment variables: ${missingSecrets.join(
      ", "
    )}. Some features (Auth, Database, AI) may operate in fallback mode.`;
    if (config.nodeEnv === "production") {
      console.error(errorMsg);
    } else {
      console.warn(errorMsg);
    }
  }
}
