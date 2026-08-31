/**
 * Documents-domain DTOs, field-for-field from docs/api-contracts/documents.md
 * (backend v1.2.0) and `documents/serializers.py`. Where the backend docs and
 * the serializers disagree the serializers win — `DocumentDetail` carries five
 * fields `INTEGRATION.md` §4 omits, including `is_under_legal_hold`.
 */

import type { BikramSambatDate, Page, Paginated } from "@/lib/work";
import type {
  AccessAction,
  AccessOutcome,
  Classification,
  DocumentStatus,
  ProcessingStatus,
  ReleaseReason,
  ReleaseState,
  RetentionTrigger,
  ScanState,
  ScanTrigger,
  SourceType,
} from "./enums";

/** Same `core` envelope and BS block as `work` — one shape, one `toPage`. */
export type { BikramSambatDate, Page, Paginated };

/* ------------------------------------------------------------------------ */
/* Documents                                                                 */
/* ------------------------------------------------------------------------ */

/**
 * List shape. Deliberately omits version data — including it would cost one
 * query per row — so a list cannot tell whether a document is downloadable.
 * Anything that needs `is_retrievable` has to read the detail.
 */
export interface DocumentSummary {
  id: string;
  organization_id: string;
  owner_user_id: string;
  title_np: string;
  title_en: string;
  /** ASCII search key. Never display it. */
  title_romanized: string;
  classification: Classification;
  processing_status: ProcessingStatus;
  document_status: DocumentStatus;
  /** Always `null` today — nothing produces derived documents yet. */
  derived_from: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentDetail extends DocumentSummary {
  description: string;
  withdrawn_at: string | null;
  withdrawn_at_bs: BikramSambatDate | null;
  withdrawal_reason: string;
  /** Raw FK id, not a nested policy object. */
  retention_policy: string | null;
  /**
   * `null` is CORRECT, not missing data, for a schedule that triggers on
   * withdrawal — the clock has not started while the document still
   * circulates.
   */
  retention_due_at: string | null;
  retention_due_at_bs: BikramSambatDate | null;
  disposed_at: string | null;
  disposed_at_bs: BikramSambatDate | null;
  disposal_reason: string;
  /** Gate the Dispose control on this. */
  is_under_legal_hold: boolean;
  /**
   * **`null` on the withdraw / assign-retention / dispose responses**, whatever
   * the document's real state — those views don't put the version in the
   * serializer context (`documents/views.py:289`, `:398`, `:483`). Never seed
   * a query cache from one of those responses; invalidate and refetch.
   */
  current_version: DocumentVersion | null;
}

export interface DocumentVersion {
  id: string;
  version_number: number;
  /** As uploaded — may be Devanagari. */
  original_filename: string;
  /** ASCII romanization, used as the Content-Disposition fallback. */
  safe_filename: string;
  size_bytes: number;
  /** Server-sniffed from the bytes, never the declared type. */
  mime_type: string;
  /**
   * Of the STORED bytes. Images are re-encoded on ingest, so this will not
   * match a hash of the file that was uploaded — do not offer client-side
   * checksum verification.
   */
  checksum_sha256: string;
  scan_state: ScanState;
  source_type: SourceType;
  source_reference: string;
  release_state: ReleaseState;
  release_reason: ReleaseReason | "";
  released_at: string | null;
  released_at_bs: BikramSambatDate | null;
  /**
   * **The only truth about downloadability.** Server-computed from three
   * conditions — released, clean, and bytes not purged — the third of which is
   * undocumented. Never recompute this from `release_state` + `scan_state`.
   */
  is_retrievable: boolean;
  uploaded_by_id: string;
  created_at: string;
}

/* ------------------------------------------------------------------------ */
/* Records management                                                        */
/* ------------------------------------------------------------------------ */

/**
 * Entirely read-only after creation: there is no update endpoint, no delete,
 * and `is_active` is returned but not settable. Correcting a mistyped
 * `retention_days` means defining a new policy and reassigning every document.
 */
export interface RetentionPolicy {
  id: string;
  organization_id: string;
  key: string;
  display_name_np: string;
  display_name_en: string;
  display_name_romanized: string;
  description: string;
  retention_days: number;
  retention_trigger: RetentionTrigger;
  legal_basis: string;
  is_active: boolean;
  created_by_id: string;
  created_at: string;
  updated_at: string;
}

/**
 * A document can carry several concurrent holds. Releasing one does not free
 * it — any UI must show the count of *open* holds, not the most recent one.
 */
export interface LegalHold {
  id: string;
  document_id: string;
  reason: string;
  reference: string;
  placed_by_id: string;
  placed_at: string;
  placed_at_bs: BikramSambatDate;
  released_by_id: string | null;
  released_at: string | null;
  released_at_bs: BikramSambatDate | null;
  release_reason: string;
  is_open: boolean;
}

/**
 * Attached to BYTES (a blob), not to a document — there is no `document_id`
 * here, and one finding can concern several documents that share the same
 * bytes. A findings screen cannot say which document is affected from this
 * shape alone.
 */
export interface ScanFinding {
  id: string;
  blob_id: string;
  checksum_sha256: string;
  trigger: ScanTrigger;
  verdict: ScanState;
  signature: string;
  scanner_identifier: string;
  detail: string;
  /** Content that was clean when released and has since been flagged. */
  is_regression: boolean;
  scanned_at: string;
  scanned_at_bs: BikramSambatDate;
}

/**
 * The retrieval trail. Records authorization and stream start, **not**
 * confirmed delivery — never label a row "downloaded". Denied attempts are
 * recorded too: a refusal is as much part of the record as a success.
 */
export interface DocumentAccessEvent {
  id: string;
  actor_id: string;
  version_id: string | null;
  action: AccessAction;
  outcome: AccessOutcome;
  /** `"profiles"` when a profile-photo view brokered the retrieval. */
  consumer_app: string;
  /** The profile id, in that case. */
  consumer_object_id: string | null;
  reason: string;
  occurred_at: string;
}

/* ------------------------------------------------------------------------ */
/* Write payloads                                                            */
/* ------------------------------------------------------------------------ */

export interface DocumentUploadPayload {
  file: File;
  /** Defaults server-side to the derived `safe_filename`. */
  title_np?: string;
  /** An independent identity, not a translation of `title_np`. */
  title_en?: string;
  description?: string;
  /** Defaults to `internal`. */
  classification?: Classification;
  /** A retry with the same key returns the original version, not a second one. */
  idempotency_key?: string;
}

export interface RetentionPolicyCreatePayload {
  /** ASCII slug, max 80, unique per organization. */
  key: string;
  display_name_np: string;
  retention_days: number;
  display_name_en?: string;
  description?: string;
  retention_trigger?: RetentionTrigger;
  legal_basis?: string;
}

export interface LegalHoldCreatePayload {
  reason: string;
  reference?: string;
}

/** Every one-way action takes a mandatory, non-blank reason (max 2000). */
export interface DocumentReasonPayload {
  reason: string;
}

/* ------------------------------------------------------------------------ */
/* Query params                                                              */
/* ------------------------------------------------------------------------ */

/**
 * `organization_id` is required and read from the query string only. A
 * non-blank `q` takes over: `classification` and `include_withdrawn` are
 * ignored while searching.
 */
export interface DocumentListParams {
  organization_id: string;
  q?: string;
  classification?: Classification;
  include_withdrawn?: boolean;
  page?: number;
  page_size?: number;
}

export interface RetentionPolicyListParams {
  organization_id: string;
  include_inactive?: boolean;
  page?: number;
  page_size?: number;
}

export interface ScanFindingListParams {
  organization_id: string;
  regressions_only?: boolean;
  page?: number;
  page_size?: number;
}

export interface OrganizationScopedParams {
  organization_id: string;
  page?: number;
  page_size?: number;
}
