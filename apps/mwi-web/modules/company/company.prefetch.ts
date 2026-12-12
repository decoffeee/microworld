/**
 * Server-render prefetch for the store profile (nav phones, footer, FAQ
 * contact) — the same key and fetcher as `useCompanyProfile`.
 */

import type { QueryClient } from "@tanstack/react-query";

import { fetchCompanyProfile } from "./company.api";
import { companyKeys } from "./company.keys";

export function prefetchCompanyProfile(client: QueryClient) {
  return client.prefetchQuery({
    queryKey: companyKeys.profile(),
    queryFn: fetchCompanyProfile,
  });
}
