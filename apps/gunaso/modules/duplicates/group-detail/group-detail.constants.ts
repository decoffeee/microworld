import type { StatusToneMap } from "@peppermint/admin";

import type { GroupStatus, MembershipStatus } from "./group-detail.types";

/** Matches `openReasonConfirmModal`'s own floor — one named constant so an
 * unlink, a close, or a future reason field never drifts from the other. */
export const REASON_MIN_LENGTH = 10;

/**
 * The group's own status vocabulary.
 *
 * `split` has a tone here for completeness — `StatusBadge` renders whatever
 * the API sends — but this screen never *sets* it; see `group-detail.types.ts`.
 */
export const GROUP_STATUS_TONES: StatusToneMap<GroupStatus> = {
  open: {
    label: "Open",
    color: "gray",
    description: "Created. No complaint has been linked yet.",
  },
  active: {
    label: "Active",
    color: "blue",
    description: "At least one complaint is currently linked.",
  },
  under_review: {
    label: "Under review",
    color: "orange",
    description: "Flagged for a second look before it is closed.",
  },
  split: {
    label: "Split",
    color: "grape",
    description:
      "An administrator separated the members in the console. Set there only.",
  },
  closed: {
    label: "Closed",
    color: "dark",
    description:
      "Stopped accepting new members. Existing memberships were not touched.",
  },
};

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  linked: "linked",
  unlinked: "unlinked",
  superseded: "reassigned in console",
};

/**
 * The console deep link shown to administrators only — reopen and split are
 * console-only acts, never controls on this screen.
 *
 * `/console/duplicates/{groupId}` is a placeholder path, matching the
 * convention `workspace/pages/overview/overview.tsx` already flagged: the
 * administrator console is a separate, not-yet-built surface, kept outside
 * this app's own route namespace so it cannot be mistaken for a real route
 * here once the console exists. Flagged for the orchestrator to confirm.
 */
export function adminConsoleUrl(groupId: string): string {
  return `/console/duplicates/${groupId}`;
}
