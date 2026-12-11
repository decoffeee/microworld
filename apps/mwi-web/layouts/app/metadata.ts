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
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: "/",
    locale: "en_NP",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};
