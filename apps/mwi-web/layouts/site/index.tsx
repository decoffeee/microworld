import { Hydrate } from "@/components/Hydrate";
import { getRequestQueryClient } from "@/lib/serverQueryClient";
import { prefetchNavigation } from "@/modules/catalogue/catalogue.prefetch";
import { prefetchCompanyProfile } from "@/modules/company/company.prefetch";

import { SiteFrame } from "./SiteFrame";

/**
 * The storefront shell, rendered on the server per request.
 *
 * `getRequestQueryClient` calls `connection()`, which makes every route under it
 * dynamic: pages render at request time with live prices and stock, never from
 * a build-time snapshot (a build has no API to read anyway). The nav's departments and the store profile (nav
 * phones, footer contact) are fetched here so the first HTML carries real
 * menus and links rather than the built-in fallbacks.
 */
export async function LayoutSite({ children }: { children: React.ReactNode }) {
  const client = await getRequestQueryClient();
  await Promise.all([
    prefetchNavigation(client),
    prefetchCompanyProfile(client),
  ]);

  return (
    <Hydrate>
      <SiteFrame>{children}</SiteFrame>
    </Hydrate>
  );
}
