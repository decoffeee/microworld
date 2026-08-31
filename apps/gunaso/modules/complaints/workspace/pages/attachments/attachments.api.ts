import {
  archiveAttachmentFixture,
  getAttachmentPolicyFixture,
  listAttachmentsFixture,
  mintAccessTokenFixture,
  uploadAttachmentFixture,
} from "./attachments.fixtures";
import type {
  Attachment,
  AttachmentAccessIntent,
  AttachmentAccessToken,
  AttachmentPolicy,
} from "./attachments.types";

/**
 * The Attachments tab's integration seam.
 *
 * Real function signatures, fixture bodies, no mock server and no artificial
 * latency — the same choice every other `.api.ts` in this app makes.
 *
 * ## Going live
 *
 * `list` and `create` map onto `createResourceApi<Attachment>({ client: api,
 * basePath: "/attachments/complaints/{id}/attachments/" })`. `policy` and
 * `access-token` are one-off endpoints outside that resource shape and stay
 * as hand-written calls. Delete `attachments.fixtures.ts` once all four are
 * wired.
 *
 * ## What the swap must preserve
 *
 * **`fetchAttachmentPolicy` and `fetchAttachments` are the only source for
 * every number this tab shows.** No limit, extension list, or byte count may
 * ever be hard-coded — see `attachments.types.ts` on why the policy's numbers
 * must be parsed, not compared as strings.
 *
 * **`uploadAttachment` throws `AttachmentUploadError`**, never a generic
 * error, for every refusal category UC-006 names. `attachments.hooks.ts`
 * turns that into the specific notification via
 * `attachments.utils.ts#uploadErrorMessage`.
 *
 * **`mintAccessToken`'s `intent` changes what comes back**, not just what it
 * is used for: a `"download"` token is single-use and an aborted transfer
 * still spends it (`attachments.utils.ts#downloadWithToken`); a `"preview"`
 * token survives 120 seconds and several requests. Do not cache or reuse a
 * download token across calls.
 */

/** `GET /attachments/complaints/{id}/attachments/` */
export async function fetchAttachments(
  complaintId: string,
): Promise<Attachment[]> {
  return listAttachmentsFixture(complaintId);
}

/** `GET /attachments/policy/` — the live allowlist, size, and quota limits. */
export async function fetchAttachmentPolicy(): Promise<AttachmentPolicy> {
  return getAttachmentPolicyFixture();
}

/**
 * `POST /attachments/complaints/{id}/attachments/` (multipart, one file).
 *
 * There is no bulk variant — the endpoint and this function both take
 * exactly one file, matching the picker, which never allows a multi-select.
 */
export async function uploadAttachment(
  complaintId: string,
  file: File,
): Promise<Attachment> {
  return uploadAttachmentFixture(complaintId, file);
}

/**
 * `POST /attachments/attachments/{id}/archive/`
 *
 * A filing decision an operator can make on any usable file — never a safety
 * action. It has no bearing on `isSafe`/`isDownloadable`; only `status`
 * moves.
 */
export async function archiveAttachment(
  attachmentId: string,
): Promise<Attachment> {
  return archiveAttachmentFixture(attachmentId);
}

/** `POST /attachments/attachments/{id}/access-token/` */
export async function mintAccessToken(
  attachmentId: string,
  intent: AttachmentAccessIntent,
): Promise<AttachmentAccessToken> {
  void attachmentId;
  return mintAccessTokenFixture(intent);
}
