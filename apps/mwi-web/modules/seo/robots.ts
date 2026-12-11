/**
 * `/robots.txt` — everything is crawlable; the sitemap lists the pages. Search
 * result URLs are kept out of the index by their own `noindex` meta, not here,
 * so their product links are still followed.
 */

import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
