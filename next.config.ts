import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // File lý thuyết được đọc lúc chạy (src/lib/theory-data.ts) nên phải đi kèm bản build.
  outputFileTracingIncludes: {
    "/subjects/**": ["./data/theory/*.json"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [{ source: "/", destination: "/dashboard", permanent: false }];
  },
};

export default nextConfig;
