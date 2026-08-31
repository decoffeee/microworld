"use client";

/**
 * `useOrgContext()` — the single answer to "which organization am I acting in".
 *
 * Every documents call and every directory call needs an organization id, and
 * the backend never infers one: omitting it is a 400 on the directory, and on
 * profiles it silently runs the permission check at `organization_id=null`,
 * which only a global-scoped grant satisfies. So this resolves once, here,
 * rather than at each call site.
 */

import { useCallback, useMemo } from "react";
import { useQuery } from "@peppermint/ui";

import { getMyProfileContexts, profileKeys } from "@/lib/profiles";
import type { EmployeeProfileSummary } from "@/lib/profiles";
import { listMyMemberships, listOrganizations } from "./api";
import { orgContextKeys } from "./queryKeys";
import { useOrgContextStore } from "./orgContext.store";
import type {
  MyMembership,
  OrgContext,
  OrgContextOrganization,
  OrgContextState,
} from "./types";

/** Org names and memberships change rarely; a stale window avoids refetching
 *  three lists on every navigation. */
const CONTEXT_STALE_TIME = 5 * 60 * 1000;

const MEMBERSHIP_STATUS_FILTER = "active";

/**
 * Merge the two sources into one list.
 *
 * Membership is the outer set: it includes the organization an actor belongs to
 * but has no profile in yet — a new employee's normal state, and precisely the
 * one that must not vanish, or they land on an empty screen with no way to
 * discover that HR has yet to create their profile.
 *
 * Profile contexts then enrich the rows they match. A profile in an
 * organization the membership list doesn't cover is still surfaced: the
 * profile is proof enough of a relationship, and dropping it would hide a
 * profile the actor can genuinely read.
 */
function buildContexts(
  memberships: MyMembership[],
  profiles: EmployeeProfileSummary[],
  organizations: OrgContextOrganization[],
): OrgContext[] {
  const orgById = new Map(organizations.map((org) => [org.id, org]));
  const profileByOrg = new Map(
    profiles.map((profile) => [profile.organization_id, profile]),
  );

  const byOrganization = new Map<string, OrgContext>();

  const upsert = (
    organizationId: string,
    membership: MyMembership | null,
  ): void => {
    const existing = byOrganization.get(organizationId);
    if (existing && !membership) return;

    const org = orgById.get(organizationId);
    const profile = profileByOrg.get(organizationId) ?? null;

    byOrganization.set(organizationId, {
      organizationId,
      // The organization record may be unreadable even where a membership
      // exists, so degrade through code to id rather than rendering "".
      label: org?.name_en || org?.name_np || org?.code || organizationId,
      nameNp: org?.name_np ?? "",
      nameEn: org?.name_en ?? "",
      code: org?.code ?? "",
      membershipId: membership?.id ?? existing?.membershipId ?? null,
      membershipStatus:
        membership?.membership_status ?? existing?.membershipStatus ?? null,
      profileId: profile?.id ?? null,
      completionPercentage: profile?.completion_percentage ?? null,
    });
  };

  memberships.forEach((membership) =>
    upsert(membership.organization, membership),
  );
  profiles.forEach((profile) => upsert(profile.organization_id, null));

  return [...byOrganization.values()].sort((a, b) =>
    a.label.localeCompare(b.label),
  );
}

export function useOrgContext(): OrgContextState {
  const membershipsQuery = useQuery({
    queryKey: orgContextKeys.memberships(MEMBERSHIP_STATUS_FILTER),
    queryFn: () => listMyMemberships(MEMBERSHIP_STATUS_FILTER),
    staleTime: CONTEXT_STALE_TIME,
  });

  const profilesQuery = useQuery({
    queryKey: profileKeys.meContexts(),
    queryFn: getMyProfileContexts,
    staleTime: CONTEXT_STALE_TIME,
  });

  const organizationsQuery = useQuery({
    queryKey: orgContextKeys.organizations(),
    queryFn: listOrganizations,
    staleTime: CONTEXT_STALE_TIME,
  });

  const { selectedOrganizationId, setSelectedOrganizationId } =
    useOrgContextStore();

  const contexts = useMemo(
    () =>
      buildContexts(
        membershipsQuery.data ?? [],
        profilesQuery.data ?? [],
        organizationsQuery.data ?? [],
      ),
    [membershipsQuery.data, profilesQuery.data, organizationsQuery.data],
  );

  /**
   * A persisted choice is only honoured while it is still one of the actor's
   * organizations — a transfer or an ended membership must not leave them
   * scoped to somewhere every request now 403s or 404s.
   */
  const active = useMemo(() => {
    const stored = contexts.find(
      (c) => c.organizationId === selectedOrganizationId,
    );
    if (stored) return stored;
    return contexts.length === 1 ? contexts[0] : null;
  }, [contexts, selectedOrganizationId]);

  const setActive = useCallback(
    (organizationId: string) => setSelectedOrganizationId(organizationId),
    [setSelectedOrganizationId],
  );

  const refetch = useCallback(() => {
    void membershipsQuery.refetch();
    void profilesQuery.refetch();
    void organizationsQuery.refetch();
  }, [membershipsQuery, profilesQuery, organizationsQuery]);

  // The organization list is naming data only. Failing to read it degrades a
  // label to a code; it is not a reason to report the whole context broken.
  const isLoading =
    membershipsQuery.isLoading ||
    profilesQuery.isLoading ||
    organizationsQuery.isLoading;
  const isError = membershipsQuery.isError && profilesQuery.isError;

  return {
    contexts,
    active,
    organizationId: active?.organizationId ?? null,
    isLoading,
    isError,
    needsSelection: !isLoading && !active && contexts.length > 1,
    isEmpty: !isLoading && contexts.length === 0,
    setActive,
    refetch,
  };
}

/**
 * The active organization id, for the many call sites that need only that.
 *
 * Returns `null` while loading or while a choice is pending — callers must gate
 * their query on it (`enabled: Boolean(organizationId)`) rather than sending a
 * request the backend will reject.
 */
export function useOrganizationId(): string | null {
  return useOrgContext().organizationId;
}
