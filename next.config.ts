import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  async headers() {
    const publicFiles = [
      { key: "Access-Control-Allow-Origin", value: "*" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Robots-Tag", value: "noindex" },
      { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
    ];
    return ["/r/:file*.json", "/llms/:file*.md", "/llms.txt", "/llms-full.txt"]
      .map((source) => ({ source, headers: publicFiles }));
  },
};

export default nextConfig;
