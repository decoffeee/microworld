import { findSeedComplaint, findSeedComplaintByPublicId } from "@/lib/fixtures";
import type { SeedComplaint } from "@/lib/fixtures";

import type {
  DuplicateGroup,
  GroupDetail,
  GroupEvent,
  GroupMembership,
  GroupStatus,
} from "./group-detail.types";

/**
 * Dummy data for the duplicate group screen.
 *
 * Projects the shared seed into the shape `/duplicates/groups/{id}/`,
 * `/duplicates/groups/{id}/members/` and `/duplicates/groups/{id}/events/`
 * would return. Remove this file once the backend is wired;
 * `group-detail.api.ts` is the only importer.
 *
 * **Grouping records that complaints describe one incident. Nothing here is
 * combined and nothing is removed — every membership row below keeps its
 * complaint's own id, and closing a group never touches its rows.**
 *
 * ## The two groups
 *
 * `DG-2083-02W5AT` — the Ward 6 water group the wireframe walks through.
 * `cmp-001`/`cmp-002`/`cmp-003` are its three current members (the shared
 * seed's own `groupCode`). Its history also carries two rows that are *not*
 * currently linked, so every `MembershipStatus` is reachable from this one
 * group: `cmp-004` was linked in error and reassigned to another group by an
 * administrator in the console (`superseded`, no staff reason — the operator
 * who ended it is not the one reading this screen); `cmp-008` was linked and
 * later unlinked by staff with a reason (`unlinked`).
 *
 * A second, **closed** group is added purely so that state is reachable —
 * nothing in the shared seed is itself closed at the group level. Its two
 * members (`cmp-012`, `cmp-013`) stay `linked` even though the group is
 * closed, which is the whole point of closing: it stops new members, it does
 * not touch the ones already there.
 */

interface FixtureGroupPlan {
  group: DuplicateGroup;
  memberships: GroupMembership[];
  events: GroupEvent[];
}

function seedFor(id: string): SeedComplaint {
  const seed = findSeedComplaint(id);
  if (!seed) throw new Error(`Fixture wiring error: no seed complaint ${id}`);
  return seed;
}

function membershipFor(
  membershipId: string,
  complaintId: string,
  args: {
    membershipStatus: GroupMembership["membershipStatus"];
    linkedAt: GroupMembership["linkedAt"];
    linkedBy: string;
    endedAt?: GroupMembership["endedAt"];
    unlinkReason?: string;
  },
): GroupMembership {
  const seed = seedFor(complaintId);
  return {
    membershipId,
    complaintId,
    publicId: seed.publicId,
    title: seed.title,
    complaintStatus: seed.status,
    membershipStatus: args.membershipStatus,
    linkedAt: args.linkedAt,
    linkedBy: args.linkedBy,
    endedAt: args.endedAt ?? null,
    unlinkReason: args.unlinkReason ?? null,
  };
}

const WARD_6_GROUP: FixtureGroupPlan = {
  group: {
    id: "dgrp-001",
    code: "DG-2083-02W5AT",
    title: "Ward 6 water interruption, Bhadra 2083",
    summary:
      "Three separate reports of the same Ward 6 supply outage, received by phone and at the counter within a five-day span.",
    // Active because a complaint is currently linked (cmp-001 promoted it on
    // 04-15) and it has not since been moved to review or closed — see
    // `linkMemberFixture` for the auto-promotion this status depends on.
    status: "active",
    createdAt: { bs: "2083-04-15", ad: "2026-07-30" },
    createdBy: "b.thapa",
  },
  memberships: [
    // Linked in error, then reassigned by an administrator in the console —
    // `superseded`, not `unlinked`: no staff reason, because staff did not
    // end this one.
    membershipFor("mem-004", "cmp-004", {
      membershipStatus: "superseded",
      linkedAt: { bs: "2083-04-15", ad: "2026-07-30" },
      linkedBy: "b.thapa",
      endedAt: { bs: "2083-04-16", ad: "2026-07-31" },
    }),
    // Linked, then unlinked by staff with a reason. The row stays.
    membershipFor("mem-008", "cmp-008", {
      membershipStatus: "unlinked",
      linkedAt: { bs: "2083-04-17", ad: "2026-08-01" },
      linkedBy: "r.shrestha",
      endedAt: { bs: "2083-04-19", ad: "2026-08-03" },
      unlinkReason:
        "Different incident — a waste collection report, not water.",
    }),
    // The three current members — exactly what the header's "3 complaints
    // linked" counts.
    membershipFor("mem-001", "cmp-001", {
      membershipStatus: "linked",
      linkedAt: { bs: "2083-04-15", ad: "2026-07-30" },
      linkedBy: "b.thapa",
    }),
    membershipFor("mem-002", "cmp-002", {
      membershipStatus: "linked",
      linkedAt: { bs: "2083-04-18", ad: "2026-08-02" },
      linkedBy: "r.shrestha",
    }),
    membershipFor("mem-003", "cmp-003", {
      membershipStatus: "linked",
      linkedAt: { bs: "2083-04-19", ad: "2026-08-03" },
      linkedBy: "r.shrestha",
    }),
  ],
  events: [
    {
      id: "evt-001",
      type: "created",
      timestamp: "04-15",
      summary: "Group created by B. Thapa",
      detail: null,
      actor: "B. Thapa",
    },
    {
      id: "evt-002",
      type: "linked",
      timestamp: "04-15",
      summary: "GN-2083-2HMR8VC5XW linked — group became active",
      detail: null,
      actor: "B. Thapa",
    },
    {
      id: "evt-003",
      type: "linked",
      timestamp: "04-16",
      summary: "GN-2083-2HMR8VC5XW reassigned to another group in the console",
      detail: null,
      actor: "Administrator",
    },
    {
      id: "evt-004",
      type: "linked",
      timestamp: "04-17",
      summary: "GN-2083-3JVH9WX4BP linked",
      detail: null,
      actor: "R. Shrestha",
    },
    {
      id: "evt-005",
      type: "linked",
      timestamp: "04-18",
      summary: "GN-2083-4KX92MB7QD linked",
      detail: null,
      actor: "B. Thapa",
    },
    {
      id: "evt-006",
      type: "linked",
      timestamp: "04-19",
      summary: "GN-2083-7TQ4NB2HXK linked",
      detail: null,
      actor: "R. Shrestha",
    },
    {
      id: "evt-007",
      type: "unlinked",
      timestamp: "04-19",
      summary: "GN-2083-3JVH9WX4BP unlinked",
      detail: "Different incident — a waste collection report, not water.",
      actor: "R. Shrestha",
    },
  ],
};

const REVIEWED_APART_GROUP: FixtureGroupPlan = {
  group: {
    id: "dgrp-002",
    code: "DG-2083-07QW3M",
    title: "Two reports later found unrelated",
    summary:
      "Grouped on a title match at intake; review found they describe different wards and different infrastructure.",
    status: "closed",
    createdAt: { bs: "2083-04-10", ad: "2026-07-25" },
    createdBy: "s.gurung",
  },
  memberships: [
    // Closing never touches a membership — both stay `linked` even though
    // the group itself stopped accepting new ones.
    membershipFor("mem-012", "cmp-012", {
      membershipStatus: "linked",
      linkedAt: { bs: "2083-04-10", ad: "2026-07-25" },
      linkedBy: "s.gurung",
    }),
    membershipFor("mem-013", "cmp-013", {
      membershipStatus: "linked",
      linkedAt: { bs: "2083-04-10", ad: "2026-07-25" },
      linkedBy: "s.gurung",
    }),
  ],
  events: [
    {
      id: "evt-101",
      type: "created",
      timestamp: "04-10",
      summary: "Group created by S. Gurung",
      detail: null,
      actor: "S. Gurung",
    },
    {
      id: "evt-102",
      type: "linked",
      timestamp: "04-10",
      summary: "GN-2083-2WKJ8PR5NQ linked — group became active",
      detail: null,
      actor: "S. Gurung",
    },
    {
      id: "evt-103",
      type: "linked",
      timestamp: "04-10",
      summary: "GN-2083-6HTN3XQ9BF linked",
      detail: null,
      actor: "S. Gurung",
    },
    {
      id: "evt-104",
      type: "status_changed",
      timestamp: "04-11",
      summary: "Moved to under review",
      detail: "Moving to review does not unlink members.",
      actor: "S. Gurung",
    },
    {
      id: "evt-105",
      type: "closed",
      timestamp: "04-12",
      summary: "Group closed",
      detail:
        "Different wards, different infrastructure — not the same incident. Both reports stay linked and stay open on their own.",
      actor: "S. Gurung",
    },
  ],
};

const GROUPS: Record<string, FixtureGroupPlan> = {
  [WARD_6_GROUP.group.code]: WARD_6_GROUP,
  [REVIEWED_APART_GROUP.group.code]: REVIEWED_APART_GROUP,
};

function planFor(codeOrId: string): FixtureGroupPlan {
  const byCode = GROUPS[codeOrId];
  if (byCode) return byCode;

  const byId = Object.values(GROUPS).find((plan) => plan.group.id === codeOrId);
  if (byId) return byId;

  throw new GroupNotFoundError(codeOrId);
}

export class GroupNotFoundError extends Error {
  constructor(codeOrId: string) {
    // The same message a soft-removed group would produce — see
    // `ComplaintNotFoundError` upstream for the same choice on complaints.
    super(`No duplicate group ${codeOrId}.`);
    this.name = "GroupNotFoundError";
  }
}

export function getGroupByCodeFixture(code: string): GroupDetail {
  const plan = planFor(code);
  return { ...plan.group, memberships: plan.memberships, events: plan.events };
}

export function getGroupByIdFixture(id: string): GroupDetail {
  const plan = planFor(id);
  return { ...plan.group, memberships: plan.memberships, events: plan.events };
}

export function getMembershipsFixture(groupId: string): GroupMembership[] {
  return planFor(groupId).memberships;
}

export function getEventsFixture(groupId: string): GroupEvent[] {
  return planFor(groupId).events;
}

/**
 * `PATCH /duplicates/groups/{id}/` — title and summary only.
 */
export function editGroupFixture(
  groupId: string,
  values: { title: string; summary: string },
): DuplicateGroup {
  const plan = planFor(groupId);
  plan.group = { ...plan.group, ...values };
  return plan.group;
}

/**
 * `POST /duplicates/groups/{id}/status/` — move to `under_review`.
 *
 * Deliberately narrow: this fixture (and the real endpoint it stands in for)
 * only ever accepts the one staff-reachable destination. `split` is
 * console-only and never sent from here.
 */
export function setUnderReviewFixture(groupId: string): DuplicateGroup {
  const plan = planFor(groupId);
  plan.group = { ...plan.group, status: "under_review" as GroupStatus };
  return plan.group;
}

/**
 * `POST /duplicates/groups/{id}/close/` — always with a reason.
 *
 * Closing only ever changes `status`. Every membership row is left exactly
 * as it was — this function does not touch `plan.memberships` at all, which
 * is the fixture's own proof that closing keeps members linked.
 */
export function closeGroupFixture(
  groupId: string,
  reason: string,
): DuplicateGroup {
  const plan = planFor(groupId);
  plan.group = { ...plan.group, status: "closed" as GroupStatus };
  plan.events = [
    ...plan.events,
    {
      id: `evt-close-${Date.now()}`,
      type: "closed",
      timestamp: "now",
      summary: "Group closed",
      detail: reason,
      actor: "R. Shrestha",
    },
  ];
  return plan.group;
}

/**
 * `POST /duplicates/memberships/{id}/unlink/` — always with a reason.
 *
 * **Never demotes the group.** Unlinking the last linked member leaves
 * `status` exactly where it was — `active` stays `active` with zero current
 * members, because "no one is linked right now" and "this was never a real
 * group" are different facts and only a human review (`under_review`) may
 * say which one applies.
 */
export function unlinkMembershipFixture(
  groupId: string,
  membershipId: string,
  reason: string,
): GroupMembership {
  const plan = planFor(groupId);
  const membership = plan.memberships.find(
    (row) => row.membershipId === membershipId,
  );
  if (!membership) {
    throw new Error(`No membership ${membershipId} on group ${groupId}.`);
  }

  const updated: GroupMembership = {
    ...membership,
    membershipStatus: "unlinked",
    endedAt: { bs: "2083-04-23", ad: "2026-08-07" },
    unlinkReason: reason,
  };

  plan.memberships = plan.memberships.map((row) =>
    row.membershipId === membershipId ? updated : row,
  );
  plan.events = [
    ...plan.events,
    {
      id: `evt-unlink-${Date.now()}`,
      type: "unlinked",
      timestamp: "now",
      summary: `${updated.publicId ?? updated.complaintId} unlinked`,
      detail: reason,
      actor: "R. Shrestha",
    },
  ];

  return updated;
}

/**
 * `POST /duplicates/groups/{id}/members/` — link another complaint.
 *
 * Takes the complaint's **public ID** — the credential staff actually have
 * to hand, the same way the registry and the queues identify a complaint to
 * a human. Resolving it to the internal `complaintId` happens here, exactly
 * once, the same way the real endpoint would look it up server-side.
 *
 * **Auto-promotion, not a staff toggle.** If this is the group's first
 * currently-linked membership (`open` → `active`), the group is promoted as
 * a side effect of the link. It is never promoted a second time, and a group
 * already `under_review` or `closed` is not silently reopened by a link
 * (closed groups reject the write entirely — see `group-detail.api.ts`).
 */
export function linkMemberFixture(
  groupId: string,
  publicId: string,
): GroupMembership {
  const plan = planFor(groupId);
  const seed = findSeedComplaintByPublicId(publicId.trim().toUpperCase());
  if (!seed) {
    throw new Error(`No complaint with the public ID ${publicId}.`);
  }

  const alreadyLinked = plan.memberships.some(
    (row) => row.complaintId === seed.id && row.membershipStatus === "linked",
  );
  if (alreadyLinked) {
    throw new Error(`${seed.publicId ?? seed.id} is already linked.`);
  }

  const membership: GroupMembership = {
    membershipId: `mem-${seed.id}-${Date.now()}`,
    complaintId: seed.id,
    publicId: seed.publicId,
    title: seed.title,
    complaintStatus: seed.status,
    membershipStatus: "linked",
    linkedAt: { bs: "2083-04-23", ad: "2026-08-07" },
    linkedBy: "R. Shrestha",
    endedAt: null,
    unlinkReason: null,
  };

  plan.memberships = [...plan.memberships, membership];

  const linkedCountBefore = plan.memberships.filter(
    (row) => row.membershipStatus === "linked",
  ).length;
  if (plan.group.status === "open" && linkedCountBefore >= 1) {
    plan.group = { ...plan.group, status: "active" as GroupStatus };
  }

  plan.events = [
    ...plan.events,
    {
      id: `evt-link-${Date.now()}`,
      type: "linked",
      timestamp: "now",
      summary: `${membership.publicId ?? membership.complaintId} linked`,
      detail: null,
      actor: "R. Shrestha",
    },
  ];

  return membership;
}
