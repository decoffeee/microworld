import type { ComplaintStatus } from "@/modules/core/registry";

/**
 * A group's own lifecycle.
 *
 * `open` — created, nothing linked yet. `active` — at least one complaint is
 * currently linked; entered automatically the instant the first membership is
 * created, never set by hand. `under_review` — a staff act, reversible.
 * `split` — an administrator has separated the members in the console; this
 * screen never sets it and never shows a control that would. `closed` — stopped
 * accepting new members; **existing memberships are untouched by closing**.
 *
 * Reopening a closed group is an administrator act performed in the console —
 * there is no `open`-after-`closed` transition drawn here on purpose.
 */
export type GroupStatus =
  "open" | "active" | "under_review" | "split" | "closed";

/**
 * One complaint's relationship to the group, not the complaint itself.
 *
 * - `linked` — currently a member. Counted in "N complaints linked".
 * - `unlinked` — a staff member removed it, with a reason. The row is kept,
 *   never removed from the response — this status is *why* an unlink cannot
 *   read as a deletion.
 * - `superseded` — the membership ended without a staff unlink, because an
 *   administrator reassigned the complaint to a different group during a
 *   console split. No reason accompanies it — the operator who ended it is
 *   not the one who is looking at this screen.
 *
 * **Trap:** re-linking a complaint that was previously unlinked creates a
 * *new* membership row with a *new* `id` — the old row stays exactly as it
 * was, permanently `unlinked`. Client state (selection, in-flight mutations,
 * optimistic rows) must be keyed on `membershipId`, never on `complaintId`. A
 * complaint can legitimately appear more than once in the full membership
 * history.
 */
export type MembershipStatus = "linked" | "unlinked" | "superseded";

/** One event in the group's append-only trail. Purely descriptive — nothing
 * here is inferred; the API is the single source for what happened and when. */
export type GroupEventType =
  "created" | "linked" | "unlinked" | "status_changed" | "closed" | "edited";

/** A date already formatted by the API — see `SeedDate` upstream. */
export interface GroupDate {
  bs: string;
  ad: string;
}

/**
 * One membership row — a complaint's link to this group, current or past.
 *
 * Deliberately **not** called `GroupMember` alone in the singular sense of
 * "the complaint" — this is the join row, and `membershipId` is its identity.
 * The complaint's own record (title, status, id) is carried alongside for
 * display only; grouping never edits any of it.
 */
export interface GroupMembership {
  membershipId: string;
  complaintId: string;
  /** `null` only if the linked complaint were somehow still a draft — grouping
   * a draft is not a real path, but the field stays optional defensively. */
  publicId: string | null;
  title: string;
  /** The complaint's own status — grouping never changes this. */
  complaintStatus: ComplaintStatus;
  membershipStatus: MembershipStatus;
  linkedAt: GroupDate;
  linkedBy: string;
  /** Set only when `membershipStatus` is `unlinked` or `superseded`. */
  endedAt: GroupDate | null;
  /** Set only when `membershipStatus` is `unlinked` — the staff reason. */
  unlinkReason: string | null;
}

/** One row of "everything that ever happened here". */
export interface GroupEvent {
  id: string;
  type: GroupEventType;
  timestamp: string;
  summary: string;
  detail: string | null;
  actor: string | null;
}

/**
 * The group as `GET /duplicates/groups/{id}/` returns it.
 *
 * `id` is the opaque key every nested endpoint (`members/`, `events/`,
 * `close/`, `status/`) is addressed by. The route only knows `code` — the
 * human-facing credential — so the first fetch resolves `code → id`, and
 * every call after that uses `id`.
 */
export interface DuplicateGroup {
  id: string;
  code: string;
  title: string;
  summary: string;
  status: GroupStatus;
  createdAt: GroupDate;
  createdBy: string;
}

/** The full detail this screen renders — group, its live + historical
 * memberships, and its event trail, fetched as three requests that resolve
 * into one shape for the component. */
export interface GroupDetail extends DuplicateGroup {
  memberships: GroupMembership[];
  events: GroupEvent[];
}

/** The edit-title-and-summary form. `Record<string, unknown>` because
 * `FormWrapper`'s generic requires it — see `SignInValues` for precedent. */
export interface GroupEditValues extends Record<string, unknown> {
  title: string;
  summary: string;
}
