/**
 * Reads backing the organization context.
 *
 * The profile-contexts read lives in `@/lib/profiles`; this file adds the two
 * `organization` reads it needs alongside — memberships, which cover the actor
 * who has no profile yet, and the organization list, which supplies names for
 * the bare UUIDs memberships carry.
 */

import api from "@/lib/api";
// Leaf import, not the barrel: `@/lib/work` re-exports `directory.ts`, which
// pulls @peppermint/ui — and with it the whole icon set — into every consumer of
// this data layer.
import { toPage } from "@/lib/work/mappers";
import type { Paginated } from "@/lib/work";
import type { MyMembership, OrgContextOrganization } from "./types";

/**
 * One page is enough: nobody holds hundreds of memberships, and the org list is
 * an institution-sized set. Matches the cap `CreateCaseModal.api.ts` already
 * uses against the same endpoints.
 */
const LIST_PAGE_SIZE = 200;

/**
 * The actor's own memberships. Self-service — no permission provisioning
 * needed.
 *
 * Filtered to `active` by default: an `invited` membership is not yet a place
 * the actor can do work, and an `ended` one would offer a context whose every
 * subsequent request fails.
 */
export async function listMyMemberships(
  status: string | null = "active",
): Promise<MyMembership[]> {
  const { data } = await api.get<Paginated<MyMembership>>(
    "/api/v1/organization/memberships/mine/",
    { params: { page_size: LIST_PAGE_SIZE, ...(status ? { status } : {}) } },
  );
  return toPage(data).items;
}

/**
 * Organizations visible to the caller, for resolving a membership's bare
 * `organization` UUID to a name.
 *
 * A membership whose organization is missing from this list is not an error —
 * it means the actor can be a member somewhere they cannot read the
 * organization record for. The context falls back to the code, then the id,
 * rather than dropping the option.
 */
export async function listOrganizations(): Promise<OrgContextOrganization[]> {
  const { data } = await api.get<Paginated<OrgContextOrganization>>(
    "/api/v1/organization/organizations/",
    { params: { page_size: LIST_PAGE_SIZE } },
  );
  return toPage(data).items;
}
