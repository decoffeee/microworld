import { findSeedComplaint, seedPersonName } from "@/lib/fixtures";

import type { SupplementQueueItem } from "./supplements-queue.types";

/**
 * Dummy supplements-queue data. **Delete this file when the endpoint lands** —
 * see `supplements-queue.api.ts`.
 *
 * Projected from the shared seed's complaints, not invented (CLAUDE.md →
 * fixtures) — every `complaintId` below is a real `SEED_COMPLAINTS` entry, so
 * "Open the complaint" never leads to a 404. The supplement text itself is not
 * in the seed (the seed models complaints, not their communications), so it is
 * authored here, exactly as UC-008 describes: a staff member's verbatim
 * transcription of what a complainant said.
 *
 * **One entry is deliberately blunt.** UC-021's whole premise is that a
 * message may be rude or wrong about the office and must still reach this
 * queue unedited — a fixture set with only polite messages would never
 * exercise the case the screen exists to handle. It is reproduced exactly as
 * given, quotation marks and all; nothing here softens it.
 *
 * Four channels, four items — phone, walk-in, email, post. `"portal"` never
 * appears: the complainant has no interface to file one through (UC-008).
 */
const ITEMS: SupplementQueueItem[] = [
  {
    id: "sup-003",
    complaintId: "cmp-013",
    complaintPublicId: findSeedComplaint("cmp-013")!.publicId!,
    text: "The children have had no maths lessons in three weeks. When is someone going to send a teacher?",
    channel: "walk_in",
    receivedAt: { bs: "2083-04-17", ad: "2026-08-01" },
    typedAt: { bs: "2083-04-22", ad: "2026-08-06" },
    typedBy: seedPersonName("s.gurung"),
  },
  {
    id: "sup-001",
    complaintId: "cmp-001",
    complaintPublicId: findSeedComplaint("cmp-001")!.publicId!,
    text: "Still no water. The tanker came once on Saturday and left after ten minutes.",
    channel: "phone",
    receivedAt: { bs: "2083-04-19", ad: "2026-08-03" },
    typedAt: { bs: "2083-04-21", ad: "2026-08-05" },
    typedBy: seedPersonName("r.shrestha"),
  },
  {
    id: "sup-002",
    complaintId: "cmp-006",
    complaintPublicId: findSeedComplaint("cmp-006")!.publicId!,
    // Preserved exactly as given — see the module doc above.
    text: "I have sent three letters and nobody has replied. This office does nothing.",
    channel: "postal",
    receivedAt: { bs: "2083-04-20", ad: "2026-08-04" },
    typedAt: { bs: "2083-04-21", ad: "2026-08-05" },
    typedBy: seedPersonName("b.thapa"),
  },
  {
    id: "sup-004",
    complaintId: "cmp-010",
    complaintPublicId: findSeedComplaint("cmp-010")!.publicId!,
    text: "I called again this morning and the health post was still closed. Please send someone today.",
    channel: "email",
    receivedAt: { bs: "2083-04-23", ad: "2026-08-07" },
    typedAt: { bs: "2083-04-23", ad: "2026-08-07" },
    typedBy: seedPersonName("r.shrestha"),
  },
];

/** Oldest first — a queue of things waiting, not a feed of what came in (UC-008). */
const ROWS: SupplementQueueItem[] = [...ITEMS].sort((a, b) =>
  a.receivedAt.bs.localeCompare(b.receivedAt.bs),
);

/** Stands in for the endpoint: everything waiting, already sorted. */
export function buildSupplementsQueueFixture(): SupplementQueueItem[] {
  return ROWS;
}
