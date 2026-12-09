import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // News images come from many publishers, so any host is allowed, but only over https.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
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

export default nextConfig;
