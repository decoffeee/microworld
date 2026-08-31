import {
  archiveAttachmentFixture,
  getAccessEventsFixture,
  getAttachmentFixture,
  getAttachmentIntegrityFixture,
  getAttachmentUsageFixture,
} from "./attachment-detail.fixtures";
import type {
  AccessEvent,
  AccessToken,
  AccessTokenPurpose,
  AttachmentIntegrity,
  AttachmentRecord,
  AttachmentUsageEntry,
} from "./attachment-detail.types";

/**
 * The attachment detail page's API layer — and the whole integration seam.
 *
 * This is the real function each hook calls; only the body is stubbed. There
 * is deliberately **no mock server and no artificial latency**, matching
 * every other `.api.ts` in this app (see `registry.api.ts`) — a fake delay
 * would make the loading states look better than they will behave.
 *
 * ## Going live
 *
 * This is a REST resource, so `createResourceApi` from `@peppermint/admin`
 * covers `fetchAttachment` and `archiveAttachment` directly. The other three
 * — integrity, access events, and usage — are sub-resources without their own
 * CRUD surface, so they stay as hand-written functions even after the switch.
 * Delete `attachment-detail.fixtures.ts` once all five are wired.
 */

/** `GET /api/v1/attachments/attachments/{id}/` */
export async function fetchAttachment(id: string): Promise<AttachmentRecord> {
  return getAttachmentFixture(id);
}

/** `GET /api/v1/attachments/attachments/{id}/integrity/` */
export async function fetchAttachmentIntegrity(
  id: string,
): Promise<AttachmentIntegrity> {
  return getAttachmentIntegrityFixture(id);
}

/**
 * `GET /api/v1/attachments/attachments/{id}/access-events/`
 *
 * Append-only. Every preview and download shows up here too, including ones
 * that failed halfway — see the `download_failed` row in the fixtures. There
 * is no client-side sort: the API returns them in the order they happened and
 * `AppendOnlyTrail` renders exactly that order.
 */
export async function fetchAccessEvents(id: string): Promise<AccessEvent[]> {
  return getAccessEventsFixture(id);
}

/**
 * `POST /api/v1/attachments/attachments/{id}/access-token/`
 *
 * Mint a fresh token for one purpose. **Never reuse a token across calls** —
 * a download token is single-use and an aborted transfer spends it exactly
 * like a completed one, so a retried download always mints again rather than
 * resending the same token. A preview token tolerates reuse (120s, range
 * requests) but minting fresh each time it's needed is still correct and
 * simpler than tracking its remaining lifetime client-side.
 */
export async function mintAccessToken(
  id: string,
  purpose: AccessTokenPurpose,
): Promise<AccessToken> {
  const expiresAt = new Date(
    Date.now() + (purpose === "preview" ? 120_000 : 30_000),
  ).toISOString();

  return {
    token: `${purpose}-${id}-${Date.now().toString(36)}`,
    purpose,
    expiresAt,
    singleUse: purpose === "download",
  };
}

/**
 * `POST /api/v1/attachments/attachments/{id}/archive/`
 *
 * An administrator action. Permanent in the sense that there is no restore —
 * the response never claims the bytes are gone, only that `isArchived` is now
 * true and both action flags are false.
 */
export async function archiveAttachment(id: string): Promise<AttachmentRecord> {
  return archiveAttachmentFixture(id);
}

/**
 * `GET /attachments/complaints/{complaintId}/attachment-usage/`
 *
 * Keyed by **complaint**, not attachment — see `AttachmentUsageEntry` for why
 * the hook filters this down to one attachment's entry.
 */
export async function fetchAttachmentUsage(
  complaintId: string,
): Promise<AttachmentUsageEntry[]> {
  return getAttachmentUsageFixture(complaintId);
}
