"use client";

import { useParams } from "next/navigation";
import { useState } from "react";

import {
  Box,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";

import { GROUPING_EXPLAINER } from "./duplicates.constants";
import {
  useComplaintGroup,
  useGroupEvents,
  useGroupMembers,
  useGroupSearch,
  useQueueCandidate,
  useSuggestedMatches,
  useUnlinkMembership,
} from "./duplicates.hooks";
import type { DuplicateMembership, SuggestedMatch } from "./duplicates.types";
import {
  CurrentMembersTable,
  GroupSearchPanel,
  GroupStatusCard,
  MembershipHistoryTrail,
  SuggestedMatchesPanel,
} from "./components";

/**
 * The Duplicates tab.
 *
 * **The question:** does this complaint describe the same incident as
 * another one already in the system, and if so, what is that relationship's
 * whole history?
 *
 * Reads `useParams()` directly, matching `ModuleRegistryEdit`'s and
 * `WorkspaceOverview`'s own convention — `WorkspaceShell` already fetched the
 * complaint, and this tab's own reads are keyed off the same `id`.
 *
 * ## The one rule this whole tab exists to protect
 *
 * Grouping records that two complaints describe the same incident. It NEVER
 * merges them and NEVER deletes either one — both keep their own Complaint
 * ID, complainant, attachments, timeline and tracking credential. Neither
 * "merge" nor "delete" appears anywhere on this screen, in copy, in a control,
 * or in a variable name — see `duplicates.types.ts` for the same rule
 * governing the shapes underneath it.
 *
 * ## Layout
 *
 * A main column (the group's status, and its two tables) plus a side panel
 * (search, and suggestions). The two tables sit side by side **on purpose** —
 * `CurrentMembersTable` (Table 1) shows only who is linked *right now*;
 * `MembershipHistoryTrail` (Table 2) shows *everything that has ever
 * happened*, including memberships Table 1 no longer lists. Collapsing them
 * into one table with a status column would make an unlink read as a row
 * disappearing, which is indistinguishable from a deletion — and nothing
 * here is ever deleted.
 *
 * Reopening a closed group and splitting members into a new one are
 * administrator acts, done from the console. There is no control for either
 * one on this page — they are **absent**, not disabled, because a disabled
 * control here would promise a capability this staff view was never given.
 *
 * ## Output contract
 * - **Loading** — owned per-section: `GroupStatusCard`, `CurrentMembersTable`
 *   and `MembershipHistoryTrail` each render their own skeleton while their
 *   query is in flight; the page itself never blocks on all of them at once.
 * - **Empty** — a complaint with no group renders `GroupStatusCard`'s "in no
 *   group" state, and the two tables simply do not fetch (`groupCode` stays
 *   `null`) — real content, not an error.
 * - **No-results** — `CurrentMembersTable` ("no other complaints currently
 *   linked"), `GroupSearchPanel` and `SuggestedMatchesPanel` each own their
 *   own no-results copy.
 * - **Request-failed** — each section shows its own inline failure note; one
 *   query failing does not take the others down (five independent reads).
 * - **Permission-denied** — N/A; route-level auth gates entry above this tab,
 *   exactly as `WorkspaceOverview` documents.
 * - **Read-only** — N/A; every staff member who can open this tab may unlink
 *   a membership or queue a candidate from it.
 * - **Archived** — N/A; a soft-deleted complaint 404s at `WorkspaceShell` and
 *   never reaches this tab.
 * - **Conflicting edits** — an unlink is a reason-gated mutation
 *   (`useAppMutation`); a stale write surfaces as that mutation's own error
 *   notification, and both tables re-read on success via `invalidateKeys`.
 */
export function WorkspaceDuplicates() {
  const { id } = useParams<{ id: string }>();

  const groupQuery = useComplaintGroup(id);
  const groupCode = groupQuery.data?.code ?? null;

  const membersQuery = useGroupMembers(groupCode);
  const eventsQuery = useGroupEvents(groupCode);

  const [pendingMembershipId, setPendingMembershipId] = useState<string | null>(
    null,
  );
  const unlinkMembership = useUnlinkMembership(groupCode ?? "");

  const handleUnlink = async (
    membership: DuplicateMembership,
    reason: string,
  ) => {
    setPendingMembershipId(membership.membershipId);
    try {
      await unlinkMembership.mutateAsync({
        membershipId: membership.membershipId,
        reason,
      });
    } finally {
      setPendingMembershipId(null);
    }
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const groupSearch = useGroupSearch(searchQuery);

  const [hasRequestedSuggestions, setHasRequestedSuggestions] = useState(false);
  const suggestions = useSuggestedMatches(id);

  const [pendingSuggestionId, setPendingSuggestionId] = useState<string | null>(
    null,
  );
  const queueCandidate = useQueueCandidate();

  const handleQueueCandidate = async (match: SuggestedMatch) => {
    setPendingSuggestionId(match.complaintId);
    try {
      await queueCandidate.mutateAsync({
        complaintId: id,
        suggestedComplaintId: match.complaintId,
      });
    } finally {
      setPendingSuggestionId(null);
    }
  };

  return (
    <Group align="flex-start" gap="md" wrap="nowrap">
      <Stack gap="md" style={{ flex: 1, minWidth: 0 }}>
        <GroupStatusCard
          group={groupQuery.data}
          isError={groupQuery.isError}
          isLoading={groupQuery.isLoading}
        />

        {/* Both tables are scoped to a group, so neither renders until one
            resolves — while it's still loading they show their own
            skeletons; once it resolves to `null` there is nothing here to
            fetch, and `GroupStatusCard`'s own "in no group" state above
            already says so. */}
        {groupQuery.isLoading || groupCode !== null ? (
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            <Paper component="section" p="md" radius="sm" withBorder>
              <Title mb={8} order={6}>
                Currently linked with this complaint
              </Title>
              <CurrentMembersTable
                isError={membersQuery.isError}
                isLoading={groupQuery.isLoading || membersQuery.isLoading}
                members={membersQuery.data?.filter(
                  (member) => member.complaintId !== id,
                )}
                onUnlink={handleUnlink}
                pendingMembershipId={pendingMembershipId}
              />
            </Paper>

            <Paper component="section" p="md" radius="sm" withBorder>
              <Title mb={8} order={6}>
                Everything that ever happened to this membership
              </Title>
              <MembershipHistoryTrail
                events={eventsQuery.data}
                isError={eventsQuery.isError}
                isLoading={groupQuery.isLoading || eventsQuery.isLoading}
              />
            </Paper>
          </SimpleGrid>
        ) : null}

        <Paper component="section" p="md" radius="sm" withBorder>
          <Text c="dimmed" size="xs">
            {GROUPING_EXPLAINER}
          </Text>
        </Paper>
      </Stack>

      <Box w={320}>
        <Stack gap="md">
          <Paper component="section" p="md" radius="sm" withBorder>
            <Title mb={8} order={6}>
              Search existing groups
            </Title>
            <GroupSearchPanel
              hasSearched={hasSearched}
              isError={groupSearch.isError}
              isFetching={groupSearch.isFetching}
              onQueryChange={setSearchQuery}
              onSearch={() => {
                setHasSearched(true);
                void groupSearch.refetch();
              }}
              query={searchQuery}
              results={groupSearch.data}
            />
          </Paper>

          <Paper component="section" p="md" radius="sm" withBorder>
            <Title mb={8} order={6}>
              Suggested matches
            </Title>
            <SuggestedMatchesPanel
              hasRequested={hasRequestedSuggestions}
              isError={suggestions.isError}
              isFetching={suggestions.isFetching}
              onQueue={handleQueueCandidate}
              onRequest={() => {
                setHasRequestedSuggestions(true);
                void suggestions.refetch();
              }}
              pendingComplaintId={pendingSuggestionId}
              results={suggestions.data}
            />
          </Paper>
        </Stack>
      </Box>
    </Group>
  );
}
