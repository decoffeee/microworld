import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // The @peppermint/* packages ship prebuilt ESM in dist/, with their
  // "use client" directives intact, so they need no transpilation here.
  // Add a package to transpilePackages only if that ever stops being true.

  experimental: {
    // Mantine and the Peppermint packages are barrel-heavy; this keeps a single
    // `import { Button } from "@peppermint/ui"` from pulling the whole barrel
    // into the route's module graph.
    optimizePackageImports: ["@peppermint/ui", "@peppermint/admin"],
  },
};

export default nextConfig;
