import type { DuplicateMembership } from "../../duplicates.types";

export interface CurrentMembersTableProps {
  members: DuplicateMembership[] | undefined;
  isLoading: boolean;
  isError: boolean;
  /** Fires once `openReasonConfirmModal` has collected a valid reason. */
  onUnlink: (
    membership: DuplicateMembership,
    reason: string,
  ) => Promise<unknown>;
  /** The `membershipId` currently being unlinked, or `null` — never the complaint id, see `duplicates.types.ts`. */
  pendingMembershipId: string | null;
}
