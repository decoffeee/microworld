/**
 * `/robots.txt` — everything is crawlable except free-text search results; the
 * sitemap lists the pages.
 *
 * Search URLs are unbounded (`?q=a`, `?q=b`, …) and each one is an uncached
 * backend read from the server's single IP, so a crawler walking them would
 * spend the shared `storefront_read` throttle every other page renders from.
 * They are also `noindex` (`modules/explore`) for crawlers that ignore this.
 * Category, department and brand listings stay crawlable.
 */

import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/explore?q=", "/explore?*&q="],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
