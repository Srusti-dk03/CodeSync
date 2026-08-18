import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    cpus: 1,
  },
  async rewrites() {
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
  },
};

export default nextConfig;
