import type { NextConfig } from "next";

/**
 * Every image URL the API returns is a relative, origin-less path — the media
 * streams live behind the same API host (`/api/v1/inventory/images/<id>/file/`,
 * `/api/v1/inventory/brands/<id>/logo/`, `/api/v1/company/media/<field>/`), so
 * `next/image` needs that origin allow-listed.
 *
 * The origin is read from the same env var `lib/api.ts` uses, so a deploy only
 * ever sets one value. There are no derivatives or resize params on the API side
 * (`inventory` §9) — the stream serves the uploaded original, which is exactly
 * why routing it through `next/image` is worth the config.
 */
function apiRemotePattern() {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (!raw) return [];

  try {
    const url = new URL(raw);
    return [
      {
        protocol: url.protocol.replace(":", "") as "http" | "https",
        hostname: url.hostname,
        port: url.port,
        pathname: "/**",
      },
    ];
  } catch {
    // A malformed value is the env's problem, not the build's — lib/api.ts
    // throws on it at boot with a message that names the variable.
    return [];
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      ...apiRemotePattern(),
      // Editorial imagery in the home/featured surfaces is still externally hosted.
      { protocol: "https", hostname: "images.pexels.com", pathname: "/**" },
    ],
  },
};

export default nextConfig;
