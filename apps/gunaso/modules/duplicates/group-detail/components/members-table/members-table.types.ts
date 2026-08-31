import type { GroupMembership } from "../../group-detail.types";

export interface MembersTableProps {
  /** Already filtered to `membershipStatus === "linked"` by the parent —
   * this component only ever renders the group's current members. */
  members: GroupMembership[];
  /** True while any unlink is in flight, disabling every row's action so a
   * second click can't race the first. */
  isUnlinking: boolean;
  onUnlink: (membership: GroupMembership) => void;
}
