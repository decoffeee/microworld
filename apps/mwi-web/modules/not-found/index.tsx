import type { Metadata } from "next";

import { LayoutSite } from "@/layouts/site";

import { NotFoundView } from "./NotFoundView";

export const metadata: Metadata = { title: "Page not found" };

/**
 * The storefront 404, re-exported by the root `app/not-found.tsx`.
 *
 * The root file handles both unmatched URLs and every `notFound()` (unknown
 * product, post), and renders under the root layout only — outside
 * `app/(site)/layout.tsx` — so it brings the site's nav and footer itself.
 * Next keeps the 404 status and adds `noindex`.
 *
 * Server HTML: an unmatched URL is served this page fully rendered. A thrown
 * `notFound()` (unknown product or post) is not: React's server renderer has
 * no error boundaries, so Next 16 answers with the 404 status, title and
 * `noindex` over an empty `__next_error__` document, and the browser renders
 * this page from the RSC payload. Crawlers still get the 404; a reader
 * without JavaScript sees a blank page.
 */
export function ModuleNotFound() {
  return (
    <LayoutSite>
      <NotFoundView />
    </LayoutSite>
  );
}
