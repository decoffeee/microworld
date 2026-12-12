import type { Metadata } from "next";

import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from "@/config/site";

/**
 * The site-wide metadata, re-exported by `app/layout.tsx`. Every page title
 * fills the template (`Laptops | microworld`); a page without its own gets the
 * default. `metadataBase` turns every relative canonical and image URL absolute.
 *
 * No canonical here: a page inherits whatever this sets, so a root canonical of
 * `/` would mark every page whose own read failed as a copy of the home page.
 * Each page sets its own, on success and on failure alike.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    locale: "en_NP",
  },
  twitter: { card: "summary_large_image" },
  // No `robots` here: crawlers read a missing tag as "index, follow", and a
  // root value would be printed beside Next's own `noindex` on a 404 page.
  // Pages that must stay out of the index set it themselves.
};
