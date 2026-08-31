"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@peppermint/ui";

import { useOrgContext } from "@/lib/orgContext";
import {
  getMyCompletion,
  getMyProfile,
  isProfileNotFound,
  isProfilesPermissionDenied,
  isProfileWritable,
  listSection,
  profileKeys,
  toSubjectCompletion,
  type SectionSegment,
} from "@/lib/profiles";
import { SECTION_BY_SEGMENT, type SectionDefinition } from "./profile.sections";
import type { SectionRecord } from "./profileView";
import type { ProfileState, SectionData } from "./Profile.types";

/** The profile itself, its completion, and the states neither is. */
export function useProfile(): ProfileState {
  const org = useOrgContext();
  const organizationId = org.organizationId;
  const enabled = !org.isLoading && !org.needsSelection;

  const profileQuery = useQuery({
    queryKey: profileKeys.meProfile(organizationId ?? undefined),
    queryFn: () => getMyProfile(organizationId ?? undefined),
    enabled,
    retry: false,
  });

  const completionQuery = useQuery({
    queryKey: profileKeys.meCompletion(organizationId ?? undefined),
    queryFn: () => getMyCompletion(organizationId ?? undefined),
    enabled: enabled && Boolean(profileQuery.data),
    retry: false,
  });

  const refetch = useCallback(() => {
    void profileQuery.refetch();
    void completionQuery.refetch();
  }, [profileQuery, completionQuery]);

  const hasNoProfile =
    profileQuery.isError && isProfileNotFound(profileQuery.error);

  const completion = completionQuery.data ?? null;

  return {
    profile: profileQuery.data ?? null,
    completion,
    subjectCompletion: completion ? toSubjectCompletion(completion) : null,
    organizationId,
    isLoading: org.isLoading || profileQuery.isLoading,
    isError: profileQuery.isError && !hasNoProfile,
    hasNoProfile,
    needsOrganization: org.needsSelection,
    isWritable: profileQuery.data
      ? isProfileWritable(profileQuery.data)
      : false,
    refetch,
  };
}

/**
 * One section's rows.
 *
 * Two behaviours worth stating, because both are the point rather than
 * incidental:
 *
 * - **Embedded sections are not re-fetched.** Eight of the thirteen already
 *   arrive on the profile payload; asking for them again would be a wasted
 *   round trip per section on every page load.
 * - **Audited sections do not load until asked for.** Every read of the
 *   emergency-contacts list appends a `restricted_view` event naming the
 *   viewer. Loading it on mount would mean opening your own profile
 *   manufactures an audit record every time.
 */
export function useSection(
  segment: SectionSegment,
  profileId: string | null,
  organizationId: string | null,
  embeddedRows: SectionRecord[] | undefined,
): SectionData {
  const definition = SECTION_BY_SEGMENT.get(segment) as SectionDefinition;
  const [disclosed, setDisclosed] = useState(false);

  const needsFetch = !definition.embedded;
  const isUndisclosed = definition.audited && !disclosed;

  const query = useQuery({
    queryKey: profileKeys.section(profileId ?? "", segment),
    queryFn: () =>
      listSection(profileId as string, segment, organizationId as string),
    enabled: Boolean(
      needsFetch && profileId && organizationId && !isUndisclosed,
    ),
    retry: false,
  });

  const rows = useMemo(() => {
    if (!needsFetch) return embeddedRows ?? [];
    return query.data?.items ?? [];
  }, [needsFetch, embeddedRows, query.data]);

  return {
    definition,
    rows,
    isLoading: needsFetch && !isUndisclosed && query.isLoading,
    isDenied: query.isError && isProfilesPermissionDenied(query.error),
    isError: query.isError && !isProfilesPermissionDenied(query.error),
    isUndisclosed,
    disclose: () => setDisclosed(true),
    refetch: () => void query.refetch(),
  };
}
