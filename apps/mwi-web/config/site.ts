/**
 * The storefront's identity for metadata: titles, canonical URLs, Open Graph,
 * the sitemap and robots.txt.
 *
 * `NEXT_PUBLIC_SITE_URL` is the public origin shoppers and crawlers use (no
 * trailing slash). Canonical and Open Graph URLs must be absolute, so set it on
 * every deploy; the localhost fallback only keeps development working.
 */

import type { Metadata } from "next";

export const SITE_NAME = "microworld";

export const SITE_TAGLINE = "your tech arsenal.";

export const SITE_DESCRIPTION =
  "Laptops, phones, audio and gaming gear from the brands you trust, with " +
  "expert advice before you buy. Shop online or visit the store in Kathmandu.";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

const ENDS_WITH_SITE_NAME = new RegExp(`[|·•:–—-]\\s*${SITE_NAME}\\s*$`, "i");

/**
 * A title authored in the admin (`meta_title`, `seo_title`) as page metadata.
 * Editors often write the brand in already ("… Price in Nepal | Microworld");
 * such a title is used whole, since the template would print the brand twice.
 * One without it gets the template's suffix like any other page.
 */
export function authoredTitle(title: string): Metadata["title"] {
  return ENDS_WITH_SITE_NAME.test(title) ? { absolute: title } : title;
}

/** An absolute URL on this site, for canonical links, the sitemap and JSON-LD. */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
