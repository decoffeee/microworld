/**
 * Reference-data fetchers for the New Case form. Work create needs two required
 * UUIDs — `organization` and `responsible_unit` — from the `organization` read
 * surface, never from the `work` domain. The proposed-owner picker's fetcher
 * (`useAssignableActorOptions`) lives in `@/lib/work/directory.ts` instead —
 * shared with the Assign feature in Tasks/Cases, not duplicated here.
 *
 * Both org endpoints are paginated list endpoints, so the api-client
 * interceptor keeps the `{ data, meta }` envelope — read `data.data`, not the
 * bare body.
 */

import api from "@/lib/api";

/** Minimal organization shape needed to render an org option. */
export interface RefOrganization {
  id: string;
  name_np: string;
  name_en: string;
  code: string;
}

/** Minimal unit shape needed to render a responsible-unit / target-unit option. */
export interface RefUnit {
  id: string;
  name_np: string;
  name_en: string;
  code: string;
}

/** Paginated list envelope preserved by the interceptor (`meta.count` present). */
interface ListEnvelope<T> {
  data: T[];
  meta: { count: number };
}

const LIST_PAGE_SIZE = 200;

/** All organizations the caller can see (first page, capped). */
export async function fetchOrganizations(): Promise<RefOrganization[]> {
  const { data } = await api.get<ListEnvelope<RefOrganization>>(
    "/api/v1/organization/organizations/",
    { params: { page_size: LIST_PAGE_SIZE } },
  );
  return data.data;
}

/** Flat unit list for one organization — same collection the structure builder reads. */
export async function fetchUnitsForOrg(orgId: string): Promise<RefUnit[]> {
  const { data } = await api.get<ListEnvelope<RefUnit>>(
    `/api/v1/organization/organizations/${orgId}/units/`,
    { params: { page_size: LIST_PAGE_SIZE } },
  );
  return data.data;
}
