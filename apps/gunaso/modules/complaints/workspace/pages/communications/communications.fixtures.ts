import { findSeedComplaint } from "@/lib/fixtures";

import type {
  Feedback,
  InternalNote,
  NoteFormValues,
  PublicResponse,
  ResponseFormValues,
  Supplement,
} from "./communications.types";

/**
 * Dummy communications data, seeded against the shared complaint fixtures.
 * `communications.api.ts` is the only importer — delete this file once
 * `/api/v1/communications/...` is wired.
 *
 * Held in module-level maps, exactly the pattern `registry.fixtures.ts` uses
 * for its draft content: mutations persist for the session so a note written
 * a moment ago is still there on refetch, but a reload starts over. That is
 * the honest behaviour for a stub, and it is what lets the transition rules
 * below (draft → active, pending_publish → published, …) be demonstrated at
 * all rather than always snapping back to the seed.
 */

let nextNoteSeq = 100;
let nextResponseSeq = 100;
let nextFeedbackSeq = 100;

const NOTES = new Map<string, InternalNote[]>([
  [
    "cmp-010",
    [
      {
        id: "note-10-1",
        complaintId: "cmp-010",
        body: "Third unannounced closure reported at this post since Jestha. The two earlier call logs are cited in the referral.",
        author: "R. Shrestha",
        writtenAt: "2083-04-23",
        status: "active",
        revisionCount: 0,
      },
      {
        id: "note-10-2",
        complaintId: "cmp-010",
        body: "DHO acknowledged receipt by phone. Asked for the staff roster; nothing in writing yet.",
        author: "B. Thapa",
        writtenAt: "today 10:40",
        status: "active",
        revisionCount: 2,
      },
      {
        id: "note-10-3",
        complaintId: "cmp-010",
        body: "Check whether the ward office was told before the post closed.",
        author: "R. Shrestha",
        writtenAt: "today 11:05",
        status: "draft",
        revisionCount: 0,
      },
    ],
  ],
  [
    "cmp-001",
    [
      {
        id: "note-1",
        complaintId: "cmp-001",
        body: "Ward office says the pumping station repair is scheduled but unfunded. Worth escalating.",
        author: "B. Thapa",
        writtenAt: "today 09:12",
        status: "active",
        revisionCount: 1,
      },
      {
        id: "note-2",
        complaintId: "cmp-001",
        body: "Called back to confirm the tanker schedule.",
        author: "R. Shrestha",
        writtenAt: "yesterday",
        status: "draft",
        revisionCount: 0,
      },
    ],
  ],
]);

const RESPONSES = new Map<string, PublicResponse[]>([
  [
    "cmp-010",
    [
      {
        id: "resp-10-1",
        complaintId: "cmp-010",
        title: "Your complaint has been referred",
        body: "This matter has been referred to the District Health Office, Kathmandu. They have been asked to explain the closure and confirm the posted hours.",
        author: "B. Thapa",
        publishedAt: "2083-04-24",
        status: "published",
        isPubliclyVisible: true,
      },
      {
        id: "resp-10-2",
        complaintId: "cmp-010",
        title: "Update — staff roster requested",
        body: "Draft. Do not publish until the DHO replies in writing…",
        author: "R. Shrestha",
        publishedAt: null,
        status: "pending_publish",
        isPubliclyVisible: false,
      },
    ],
  ],
  [
    "cmp-001",
    [
      {
        id: "resp-1",
        complaintId: "cmp-001",
        title: "Your complaint has been forwarded",
        body: "We have referred this matter to the responsible body and will update you when we hear back.",
        author: "B. Thapa",
        publishedAt: "2083-04-20",
        status: "published",
        isPubliclyVisible: true,
      },
      {
        id: "resp-2",
        complaintId: "cmp-001",
        title: "Update on the pumping station",
        body: "Draft text…",
        author: "R. Shrestha",
        publishedAt: null,
        status: "draft",
        isPubliclyVisible: false,
      },
      {
        id: "resp-3",
        complaintId: "cmp-001",
        title: "Earlier reply",
        body: "Withdrawn by an administrator.",
        author: "B. Thapa",
        publishedAt: "2083-04-11",
        // Still `published` — an administrator withdrew it from view, which
        // is a moderation act this tab has no controls for. The chip below
        // must read `isPubliclyVisible`, never this field.
        status: "published",
        isPubliclyVisible: false,
      },
    ],
  ],
]);

const SUPPLEMENTS = new Map<string, Supplement[]>([
  [
    "cmp-010",
    [
      {
        id: "supp-10-1",
        complaintId: "cmp-010",
        quotedText:
          "It was shut again on Sunday. I waited outside until noon and nobody came.",
        receivedAt: "2083-04-24",
        receivedChannel: "phone",
        typedAt: "2083-04-24",
        typedBy: "R. Shrestha",
        moderationDecision: "visible",
      },
      {
        id: "supp-10-2",
        complaintId: "cmp-010",
        quotedText:
          "A neighbour said the same thing happened to her last month.",
        receivedAt: "2083-04-25",
        receivedChannel: "counter",
        typedAt: "2083-04-25",
        typedBy: "B. Thapa",
        moderationDecision: "pending",
      },
    ],
  ],
  [
    "cmp-001",
    [
      {
        id: "supp-1",
        complaintId: "cmp-001",
        quotedText: "Still no water. The tanker came once on Saturday.",
        receivedAt: "2083-04-19",
        receivedChannel: "phone",
        typedAt: "2083-04-21",
        typedBy: "R. Shrestha",
        moderationDecision: "pending",
      },
    ],
  ],
]);

const FEEDBACK = new Map<string, Feedback>([
  [
    "cmp-010",
    {
      id: "fb-10-1",
      complaintId: "cmp-010",
      body: "Someone rang back within two days, which I did not expect. Still waiting to hear what the health office says.",
      submittedAt: "2083-04-25",
      status: "recorded",
    },
  ],
]);

function requireSeed(id: string) {
  const seed = findSeedComplaint(id);
  if (!seed) throw new Error(`No complaint with the id ${id}.`);
  return seed;
}

// ── Notes ────────────────────────────────────────────────────────────────

export function listNotesFixture(complaintId: string): InternalNote[] {
  requireSeed(complaintId);
  return NOTES.get(complaintId) ?? [];
}

export function createNoteFixture(
  complaintId: string,
  values: NoteFormValues,
): InternalNote {
  requireSeed(complaintId);
  nextNoteSeq += 1;
  const note: InternalNote = {
    id: `note-${nextNoteSeq}`,
    complaintId,
    body: values.body,
    author: "R. Shrestha",
    writtenAt: "just now",
    status: "draft",
    revisionCount: 0,
  };
  NOTES.set(complaintId, [note, ...(NOTES.get(complaintId) ?? [])]);
  return note;
}

/** `draft → active`. The only manual move a note has. */
export function activateNoteFixture(
  complaintId: string,
  noteId: string,
): InternalNote {
  const rows = NOTES.get(complaintId) ?? [];
  const note = rows.find((row) => row.id === noteId);
  if (!note) throw new Error(`No note with the id ${noteId}.`);
  if (note.status !== "draft") {
    throw new Error("NOTE_NOT_DRAFT");
  }
  note.status = "active";
  return note;
}

// ── Responses ────────────────────────────────────────────────────────────

export function listResponsesFixture(complaintId: string): PublicResponse[] {
  requireSeed(complaintId);
  return RESPONSES.get(complaintId) ?? [];
}

export function createResponseFixture(
  complaintId: string,
  values: ResponseFormValues,
): PublicResponse {
  requireSeed(complaintId);
  nextResponseSeq += 1;
  const response: PublicResponse = {
    id: `resp-${nextResponseSeq}`,
    complaintId,
    title: values.title,
    body: values.body,
    author: "R. Shrestha",
    publishedAt: null,
    status: "draft",
    isPubliclyVisible: false,
  };
  RESPONSES.set(complaintId, [response, ...(RESPONSES.get(complaintId) ?? [])]);
  return response;
}

function findResponse(complaintId: string, responseId: string): PublicResponse {
  const response = (RESPONSES.get(complaintId) ?? []).find(
    (row) => row.id === responseId,
  );
  if (!response) throw new Error(`No response with the id ${responseId}.`);
  return response;
}

/** `draft → pending_publish`. */
export function readyResponseFixture(
  complaintId: string,
  responseId: string,
): PublicResponse {
  const response = findResponse(complaintId, responseId);
  if (response.status !== "draft") throw new Error("RESPONSE_NOT_DRAFT");
  response.status = "pending_publish";
  return response;
}

/**
 * `pending_publish → published`. The only door into `published` — there is
 * no publish-from-draft shortcut.
 */
export function publishResponseFixture(
  complaintId: string,
  responseId: string,
): PublicResponse {
  const response = findResponse(complaintId, responseId);
  if (response.status !== "pending_publish") {
    throw new Error("RESPONSE_NOT_PENDING_PUBLISH");
  }
  response.status = "published";
  response.publishedAt = "2083-04-21";
  // Publishing makes it visible on this side of the axis — but this is
  // still the response's own field moving, not a separate moderation act.
  response.isPubliclyVisible = true;
  return response;
}

/** `pending_publish → draft`. Sends the wording back for more work. */
export function returnResponseToDraftFixture(
  complaintId: string,
  responseId: string,
): PublicResponse {
  const response = findResponse(complaintId, responseId);
  if (response.status !== "pending_publish") {
    throw new Error("RESPONSE_NOT_PENDING_PUBLISH");
  }
  response.status = "draft";
  return response;
}

/**
 * Corrects the wording of a `published` or `revised` response, moving it to
 * `revised`. Deliberately leaves `isPubliclyVisible` untouched — a wording
 * fix on a response an administrator withdrew does not put it back in front
 * of the complainant, and it must not.
 */
export function correctResponseFixture(
  complaintId: string,
  responseId: string,
  values: ResponseFormValues,
): PublicResponse {
  const response = findResponse(complaintId, responseId);
  if (response.status !== "published" && response.status !== "revised") {
    throw new Error("RESPONSE_NOT_CORRECTABLE");
  }
  response.title = values.title;
  response.body = values.body;
  response.status = "revised";
  return response;
}

/** `published` or `revised` → `archived`. Terminal — no action list references `archived`. */
export function archiveResponseFixture(
  complaintId: string,
  responseId: string,
): PublicResponse {
  const response = findResponse(complaintId, responseId);
  if (response.status !== "published" && response.status !== "revised") {
    throw new Error("RESPONSE_NOT_ARCHIVABLE");
  }
  response.status = "archived";
  return response;
}

// ── Supplements ──────────────────────────────────────────────────────────

export function listSupplementsFixture(complaintId: string): Supplement[] {
  requireSeed(complaintId);
  return SUPPLEMENTS.get(complaintId) ?? [];
}

// ── Feedback ─────────────────────────────────────────────────────────────

/** `null` means "not yet recorded" — never render this the same as loading or removed. */
export function getFeedbackFixture(complaintId: string): Feedback | null {
  requireSeed(complaintId);
  return FEEDBACK.get(complaintId) ?? null;
}

/**
 * One feedback per complaint, ever. A second attempt is refused outright —
 * not merged into the first, not overwritten.
 */
export function createFeedbackFixture(
  complaintId: string,
  body: string,
): Feedback {
  requireSeed(complaintId);
  if (FEEDBACK.has(complaintId)) {
    throw new Error("FEEDBACK_ALREADY_RECORDED");
  }
  nextFeedbackSeq += 1;
  const feedback: Feedback = {
    id: `feedback-${nextFeedbackSeq}`,
    complaintId,
    body,
    submittedAt: "2083-04-21",
    status: "submitted",
  };
  FEEDBACK.set(complaintId, feedback);
  return feedback;
}
