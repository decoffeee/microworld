import type { DualDate } from "../../workspace.types";

/**
 * The forwarding tab's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so
 * these shapes are the frontend's proposal — derived from
 * `.references/ux-flows/wireframes/workspace-forwarding.html` (UC-010), not
 * invented. When the real contract lands, run `/sync-api gunaso forwarding`
 * and reconcile; `forwarding.api.ts` is the only other place that has to move.
 *
 * These types are exported from this page's barrel because the
 * `/forwarding/[eventId]` preview/confirm/delivery routes (built separately)
 * read the same event and body shapes — keep them self-contained rather than
 * reaching back into this file directly.
 */

/**
 * Where a handoff currently sits.
 *
 * `draft` and `ready` are the two states this tab owns. `preview`,
 * `confirmed`, `sent` and `delivery_failed` are consequences of the
 * `/forwarding/{eventId}/preview` and `/confirm` steps — this tab never sets
 * them, it only reads them for the "previous handoffs" list.
 */
export type ForwardingEventStatus =
  "draft" | "ready" | "confirmed" | "sent" | "delivery_failed";

/**
 * A government body, as the destination picker reads it.
 *
 * `isSendable` is the field to filter on — **never `status`**. Both `active`
 * and `verified` bodies are sendable and the two are not ordered; `inactive`
 * is the only status that excludes a body.
 */
export interface ForwardingBody {
  id: string;
  nameEn: string;
  /**
   * The staff-directory name. Shown in the picker to help an operator
   * recognise the body — **never** used to compose the outbound message,
   * which is always English.
   */
  nameNe: string;
  isSendable: boolean;
  /**
   * Whether an administrator has configured a primary recipient for this
   * body. `false` means the body is sendable in principle but cannot receive
   * a handoff right now — closing that gap means adding a recipient in the
   * console, which is out of scope here. Surfaced on the option, never
   * silently dropped and never silently allowed through.
   */
  hasPrimaryRecipient: boolean;
}

/**
 * A file offered for reference on a handoff.
 *
 * Only ever populated with attachments that have cleared inspection — see
 * `forwarding.api.ts`. `isCertifiedClean` and `clearedByOverride` are read
 * directly, never derived from a raw `status` string at the call site.
 */
export interface ForwardableAttachment {
  id: string;
  /** The file exactly as uploaded, Devanagari included. Never transliterated. */
  filename: string;
  /** Licenses the plain "cleared" label. */
  isCertifiedClean: boolean;
  /**
   * Cleared by an administrator override rather than by ordinary inspection.
   * When true, the label must read "cleared by override" — never "clean" —
   * however `isCertifiedClean` reads.
   */
  clearedByOverride: boolean;
}

/**
 * One handoff of this complaint to one government body.
 *
 * A complaint may be handed to more than one body — this is one row of a
 * list the workspace keeps, never a single "forwarded to" field on the
 * complaint itself.
 */
export interface ForwardingEvent {
  id: string;
  complaintId: string;
  status: ForwardingEventStatus;
  bodyId: string;
  bodyNameEn: string;
  bodyNameNe: string;
  subject: string;
  message: string;
  /**
   * Attachment ids referenced on this handoff, as a record of intent only.
   * No file is physically attached to the outbound email in this release —
   * see the panel copy in `evidence-panel.tsx`.
   */
  referencedAttachmentIds: string[];
  createdAt: DualDate;
  /** `null` until the handoff actually leaves the ministry. */
  sentAt: DualDate | null;
}

/** What the draft form writes, before it is wrapped for `POST`/`PATCH`. */
export interface ForwardingDraftPayload {
  bodyId: string;
  subject: string;
  message: string;
  attachmentIds: string[];
}

/**
 * The draft form's value type.
 *
 * The index signature lives here and nowhere else in this file —
 * `FormWrapper` constrains its generic to `Record<string, unknown>`, and
 * putting it only on this alias is what keeps every other type in this file
 * a plain, typo-proof interface (CLAUDE.md → Anti-Patterns; see
 * `registry.types.ts` for the same split).
 */
export interface ForwardingDraftFormValues
  extends ForwardingDraftPayload, Record<string, unknown> {}
