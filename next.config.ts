import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Business photos live in Supabase Storage (public bucket)
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
  experimental: {
    // Business photos are resized in the browser first; this leaves room for a few at once
    serverActions: { bodySizeLimit: "6mb" },
    // Build hosts report dozens of CPUs (Render: 39) and every build worker queries
    // the database; Supabase's free pooler only serves a few at once, so keep it small
    cpus: 2,
    staticGenerationMaxConcurrency: 4,
    staticGenerationRetryCount: 2,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
