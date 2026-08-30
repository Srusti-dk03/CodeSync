import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    cpus: 1,
  },
  async rewrites() {
    const isProduction = process.env.NODE_ENV === "production";
    const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
    const rawUrl = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL;

    if (!rawUrl || !rawUrl.trim()) {
      if (isProduction) {
        throw new Error(
          "[next.config.ts] Missing required API URL in production: NEXT_PUBLIC_API_URL (or API_URL) must be configured with your production backend URL (e.g. Render backend) and cannot be empty."
        );
      }
      // Local development fallback only
      return [
        {
          source: "/api/backend/:path*",
          destination: "http://localhost:5000/api/:path*",
        },
        {
          source: "/health",
          destination: "http://localhost:5000/health",
        },
      ];
    }

    let backendUrl = rawUrl.trim();
    if (!backendUrl.startsWith("http://") && !backendUrl.startsWith("https://")) {
      backendUrl = `https://${backendUrl}`;
    }
    const cleanBackendUrl = backendUrl.replace(/\/+$/, "");

    if (isProduction && cleanBackendUrl.includes("localhost")) {
      if (isVercel) {
        throw new Error(
          `[next.config.ts] Invalid production rewrite destination: "${cleanBackendUrl}". In production on Vercel, NEXT_PUBLIC_API_URL cannot point to localhost.`
        );
      }
      console.warn(
        `[next.config.ts] Note: Local build using localhost backend (${cleanBackendUrl}). Ensure NEXT_PUBLIC_API_URL is configured for Vercel production.`
      );
    }

    return [
      {
        source: "/api/backend/:path*",
        destination: `${cleanBackendUrl}/api/:path*`,
      },
      {
        source: "/health",
        destination: `${cleanBackendUrl}/health`,
      },
    ];
  },
};

export default nextConfig;
