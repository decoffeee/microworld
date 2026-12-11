/**
 * The storefront's identity for metadata: titles, canonical URLs, Open Graph,
 * the sitemap and robots.txt.
 *
 * `NEXT_PUBLIC_SITE_URL` is the public origin shoppers and crawlers use (no
 * trailing slash). Canonical and Open Graph URLs must be absolute, so set it on
 * every deploy; the localhost fallback only keeps development working.
 */

export const SITE_NAME = "microworld";

export const SITE_TAGLINE = "your tech arsenal.";

export const SITE_DESCRIPTION =
  "Laptops, phones, audio and gaming gear from the brands you trust, with " +
  "expert advice before you buy. Shop online or visit the store in Kathmandu.";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

/** An absolute URL on this site, for canonical links, the sitemap and JSON-LD. */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
