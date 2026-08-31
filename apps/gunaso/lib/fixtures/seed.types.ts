/**
 * The shared fixture seed's own types.
 *
 * These describe the *seed*, not the API. A module's DTOs live in its own
 * `.types.ts` and are typed on the real serializer shape; the seed is a
 * deliberately small, denormalised source that each module's `.fixtures.ts`
 * projects into whatever its endpoint would return.
 */

export type SeedComplaintStatus =
  | "draft"
  | "registered"
  | "under_classification"
  | "ready_to_forward"
  | "forwarded"
  | "forwarding_failed"
  | "awaiting_manual_update"
  | "resolved"
  | "closed"
  | "reopened";

export type SeedSourceChannel =
  | "walk_in"
  | "phone"
  | "email"
  | "postal"
  | "web_form"
  | "social_media"
  | "qr_code"
  | "referral"
  | "other";

export type SeedIdentityMode = "anonymous" | "confidential" | "identified";

/** A date in both calendars. Both strings describe one instant. */
export interface SeedDate {
  /** Bikram Sambat, `YYYY-MM-DD`. */
  bs: string;
  /** Gregorian, `YYYY-MM-DD`. */
  ad: string;
}

export interface SeedComplaint {
  id: string;
  /** `null` until registration mints it. A draft has no public ID. */
  publicId: string | null;
  title: string;
  status: SeedComplaintStatus;
  sourceChannel: SeedSourceChannel;
  sourceReference: string;
  identityMode: SeedIdentityMode;
  description: string;
  staffSummary: string;
  verificationNote: string;
  registeredAt: SeedDate | null;
  registeredBy: string;
  createdAt: SeedDate;
  createdBy: string;
  /** Days the complaint has been open. Drives the aging bands and queue waits. */
  ageDays: number;
  /** `null` when the complaint has not been classified. 404 territory. */
  classificationId: string | null;
  /** The duplicate group this complaint belongs to, if any. */
  groupCode: string | null;
}

export interface SeedPerson {
  username: string;
  displayName: string;
}

export interface SeedGovernmentBody {
  id: string;
  nameEn: string;
  nameNe: string;
  status: "active" | "verified" | "inactive";
  /**
   * Whether the body may receive a handoff.
   *
   * Read this, **never `status`** — both `active` and `verified` are sendable
   * and the two are not ordered.
   */
  isSendable: boolean;
  primaryRecipient: string | null;
  ccRecipients: string[];
}

export interface SeedVocabularyEntry {
  id: string;
  nameEn: string;
  nameNe: string;
  parentId?: string;
}
