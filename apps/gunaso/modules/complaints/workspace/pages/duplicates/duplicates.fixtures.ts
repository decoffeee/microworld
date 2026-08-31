import { findSeedComplaint, seedPersonName, SEED_ACTOR } from "@/lib/fixtures";

import type {
  DuplicateGroupSummary,
  GroupSearchResult,
  MatchFactor,
  MembershipEvent,
  DuplicateMembership,
  SuggestedMatch,
} from "./duplicates.types";

/**
 * Dummy data for the Duplicates tab. **Delete this file when the endpoints
 * land** — see `duplicates.api.ts`.
 *
 * Projected from the shared seed, not invented (CLAUDE.md → fixtures). Every
 * complaint referenced below is a real `SEED_COMPLAINTS` entry.
 *
 * ## The Ward 6 water group
 *
 * `cmp-001`, `cmp-002` and `cmp-003` are the seed's one deliberately-grouped
 * incident, `DG-2083-02W5AT` ("Ward 6 water interruption, Bhadra 2083"). This
 * file adds one more membership on top of what the seed encodes:
 * `cmp-011` ("Drinking water tested unsafe at the community tap", also Ward
 * 6/Kirtipur) was linked into the group on 04-18 and unlinked again on 04-19.
 * `cmp-011`'s own seed record still carries `groupCode: null` — the seed only
 * describes a complaint's *current* state, so a membership this fixture later
 * undoes is invisible to the seed by design. It resurfaces below as a
 * suggested match, which is the intended, coherent story: unlinked once,
 * eligible to be proposed again.
 *
 * ## Membership id, not complaint id
 *
 * `MEMBERSHIPS` is keyed on `membershipId`. `unlinkMembershipFixture` flips a
 * membership's `active` flag rather than deleting the row — deleting it would
 * make the append-only events table lie about its own history. This fixture
 * never re-links a membership in place, matching the real rule: a later
 * re-link is a **new** membership row with a **new** id, never this one
 * revived (`duplicates.types.ts`).
 */

interface SeedMembership {
  membershipId: string;
  groupCode: string;
  complaintId: string;
  linkedAtLabel: string;
  linkedBy: string;
  active: boolean;
  unlinkedAtLabel: string | null;
  unlinkedBy: string | null;
  unlinkedReason: string | null;
}

const GROUP: DuplicateGroupSummary = {
  code: "DG-2083-02W5AT",
  title: "Ward 6 water interruption, Bhadra 2083",
  memberCount: 3,
  status: "active",
};

/**
 * In-memory, and mutated in place by `unlinkMembershipFixture` so an unlink
 * survives the query invalidation that follows it, for the length of the
 * browser session — the same bookkeeping choice `candidates.fixtures.ts`
 * makes for accept/reject. A real endpoint persists this server-side instead.
 */
const MEMBERSHIPS: SeedMembership[] = [
  {
    membershipId: "mem-001",
    groupCode: GROUP.code,
    complaintId: "cmp-003",
    linkedAtLabel: "04-18",
    linkedBy: seedPersonName("r.shrestha"),
    active: true,
    unlinkedAtLabel: null,
    unlinkedBy: null,
    unlinkedReason: null,
  },
  {
    membershipId: "mem-002",
    groupCode: GROUP.code,
    complaintId: "cmp-011",
    linkedAtLabel: "04-18",
    linkedBy: seedPersonName("b.thapa"),
    active: false,
    unlinkedAtLabel: "04-19",
    unlinkedBy: seedPersonName("b.thapa"),
    unlinkedReason:
      "Lab report came back naming a different tap; treating as its own water-quality matter rather than the supply outage.",
  },
  {
    membershipId: "mem-003",
    groupCode: GROUP.code,
    complaintId: "cmp-002",
    linkedAtLabel: "04-19",
    linkedBy: seedPersonName("b.thapa"),
    active: true,
    unlinkedAtLabel: null,
    unlinkedBy: null,
    unlinkedReason: null,
  },
  {
    membershipId: "mem-004",
    groupCode: GROUP.code,
    complaintId: "cmp-001",
    linkedAtLabel: "04-21",
    linkedBy: seedPersonName("r.shrestha"),
    active: true,
    unlinkedAtLabel: null,
    unlinkedBy: null,
    unlinkedReason: null,
  },
];

/** A weak-to-strong pool the suggestion panel filters live against current membership. */
const SUGGESTION_POOL: Array<{
  complaintId: string;
  matchFactors: MatchFactor[];
  score: number;
}> = [
  {
    complaintId: "cmp-011",
    matchFactors: ["same_district", "same_category", "within_7_days"],
    score: 8,
  },
  {
    // A weak, plausibly-wrong proposal, kept deliberately — mirrors
    // candidates.fixtures.ts's own weak entry so this panel does not only
    // ever show confident matches.
    complaintId: "cmp-013",
    matchFactors: ["same_district"],
    score: 4,
  },
];

function seedComplaintOrThrow(complaintId: string) {
  const complaint = findSeedComplaint(complaintId);
  if (!complaint) {
    throw new Error(`duplicates.fixtures: no seed complaint "${complaintId}"`);
  }
  return complaint;
}

function membershipOrThrow(membershipId: string): SeedMembership {
  const membership = MEMBERSHIPS.find((m) => m.membershipId === membershipId);
  if (!membership) {
    throw new Error(`duplicates.fixtures: no membership "${membershipId}"`);
  }
  return membership;
}

/** Whether a complaint is, right now, an active member of any group — live state, not the seed's static field. */
function isCurrentlyGrouped(complaintId: string): boolean {
  return MEMBERSHIPS.some((m) => m.complaintId === complaintId && m.active);
}

function toMembership(seedMembership: SeedMembership): DuplicateMembership {
  const complaint = seedComplaintOrThrow(seedMembership.complaintId);
  return {
    membershipId: seedMembership.membershipId,
    complaintId: complaint.id,
    publicId: complaint.publicId,
    title: complaint.title,
  };
}

/** `GET /duplicates/complaints/{id}/` — the group a complaint belongs to, or `null`. */
export function getComplaintGroupFixture(
  complaintId: string,
): DuplicateGroupSummary | null {
  seedComplaintOrThrow(complaintId);
  const membership = MEMBERSHIPS.find(
    (m) => m.complaintId === complaintId && m.active,
  );
  if (!membership) return null;
  return { ...GROUP };
}

/** `GET /duplicates/groups/{id}/members/` — Table 1's rows, active memberships only. */
export function listGroupMembersFixture(
  groupCode: string,
): DuplicateMembership[] {
  return MEMBERSHIPS.filter((m) => m.groupCode === groupCode && m.active).map(
    toMembership,
  );
}

/**
 * `GET /duplicates/groups/{id}/events/` — Table 2's rows.
 *
 * Every membership contributes its `"linked"` event, active or not; an
 * unlinked membership additionally contributes the `"unlinked"` event that
 * followed it. Nothing here is filtered by current state — that is the whole
 * point of an append-only trail.
 */
export function listGroupEventsFixture(groupCode: string): MembershipEvent[] {
  const events: MembershipEvent[] = [];

  for (const seedMembership of MEMBERSHIPS) {
    if (seedMembership.groupCode !== groupCode) continue;
    const complaint = seedComplaintOrThrow(seedMembership.complaintId);

    events.push({
      id: `${seedMembership.membershipId}-linked`,
      membershipId: seedMembership.membershipId,
      kind: "linked",
      complaintId: complaint.id,
      publicId: complaint.publicId,
      title: complaint.title,
      atLabel: seedMembership.linkedAtLabel,
      actor: seedMembership.linkedBy,
      reason: null,
    });

    if (!seedMembership.active && seedMembership.unlinkedAtLabel) {
      events.push({
        id: `${seedMembership.membershipId}-unlinked`,
        membershipId: seedMembership.membershipId,
        kind: "unlinked",
        complaintId: complaint.id,
        publicId: complaint.publicId,
        title: complaint.title,
        atLabel: seedMembership.unlinkedAtLabel,
        actor: seedMembership.unlinkedBy,
        reason: seedMembership.unlinkedReason,
      });
    }
  }

  return events;
}

/**
 * `POST /duplicates/memberships/{id}/unlink/`
 *
 * Flips `active` to `false` and records the unlink event. The row is never
 * removed from `MEMBERSHIPS` — Table 2 reads it forever after.
 */
export function unlinkMembershipFixture(
  membershipId: string,
  reason: string,
): void {
  const membership = membershipOrThrow(membershipId);
  if (!membership.active) {
    throw new Error(
      `duplicates.fixtures: membership "${membershipId}" is already unlinked`,
    );
  }
  membership.active = false;
  membership.unlinkedAtLabel = "just now";
  membership.unlinkedBy = SEED_ACTOR.displayName;
  membership.unlinkedReason = reason;

  if (membership.groupCode === GROUP.code) {
    GROUP.memberCount = MEMBERSHIPS.filter(
      (m) => m.groupCode === GROUP.code && m.active,
    ).length;
  }
}

/**
 * `GET /duplicates/suggestions/?complaintId={id}`
 *
 * Filters `SUGGESTION_POOL` against **live** membership state
 * (`isCurrentlyGrouped`), not the seed's static `groupCode` — so a complaint
 * unlinked mid-session becomes eligible again, and a complaint linked
 * mid-session would stop being offered. Sorted strongest match first.
 */
export function listSuggestedMatchesFixture(
  complaintId: string,
): SuggestedMatch[] {
  seedComplaintOrThrow(complaintId);
  return SUGGESTION_POOL.filter(
    (entry) => !isCurrentlyGrouped(entry.complaintId),
  )
    .map((entry) => {
      const complaint = seedComplaintOrThrow(entry.complaintId);
      return {
        complaintId: complaint.id,
        publicId: complaint.publicId,
        title: complaint.title,
        matchFactors: entry.matchFactors,
        score: entry.score,
      };
    })
    .sort((a, b) => b.score - a.score);
}

/** `GET /duplicates/groups/?search={query}` — this fixture seed has exactly one group to find. */
export function searchGroupsFixture(query: string): GroupSearchResult[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  const groups = [GROUP];
  return groups
    .filter(
      (group) =>
        group.code.toLowerCase().includes(needle) ||
        group.title.toLowerCase().includes(needle),
    )
    .map((group) => ({ ...group }));
}

/**
 * `POST /duplicates/candidates/`
 *
 * Deliberately does not append to `candidates.fixtures.ts`'s own in-memory
 * queue — that module owns its array, and a fixture writing across module
 * boundaries would recreate, on the frontend, exactly the kind of shared
 * mutable state a real backend table exists to own instead. Once the real
 * endpoint exists both surfaces read the same row and this gap disappears on
 * its own.
 */
export function queueCandidateFixture(
  complaintId: string,
  suggestedComplaintId: string,
): { queued: true } {
  seedComplaintOrThrow(complaintId);
  seedComplaintOrThrow(suggestedComplaintId);
  return { queued: true };
}
