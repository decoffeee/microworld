import type { NextConfig } from "next";

/**
 * One header, for one route.
 *
 * `/reset-password` receives a single-use token in its URL fragment
 * (`#token=…`, `authenticate` 1.6.0). The page clears it from the address bar,
 * but the contract also asks that the page **send no referrer** — so nothing it
 * links to or loads can learn the URL it was opened at.
 */
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/reset-password",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
};

export default nextConfig;
