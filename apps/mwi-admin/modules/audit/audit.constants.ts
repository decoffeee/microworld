import type { StatusToneMap } from "@peppermint/admin";

import type { ApiErrorDetails } from "@/lib/types";

import type {
  AuditActorType,
  AuditFilterState,
  AuditOrder,
} from "./audit.types";

/**
 * The `audit` domain's words, its tone map, its error codes, and every
 * sentence the requirements doc names as load-bearing.
 */

export const AUDIT_HEADING = "Audit log";

export const AUDIT_LEAD = "What happened, who did it, and when?";

/**
 * The single most important sentence in this module (`audit` §9, verbatim).
 * Rendered at the top of the list page, above the table — not tucked into a
 * tooltip. An operator who reads a gap in this log as proof nothing happened
 * is the exact failure this sentence exists to prevent.
 */
export const AUDIT_NOT_PROOF_NOTE =
  "A successful action may occasionally have no central audit event, even though it happened. Do not use this log as proof that an action did or did not occur — it is an aggregate, not a guarantee. Coverage is also per-app and not provably complete.";

// ─── Search ──────────────────────────────────────────────────────────────────

/** `audit` §"Three things about `?search=`": `summary` only, and often empty. */
export const SEARCH_PLACEHOLDER = "Search summaries…";
export const SEARCH_SCOPE_LABEL =
  "event summaries only — summary is often empty, so a miss here is not proof of absence";
export const SEARCH_MIN_LENGTH = 2;

// ─── Outcome ─────────────────────────────────────────────────────────────────
//
// `success` is a real boolean on the row, not a string enum — but
// `statusColumn`/`StatusBadge` key their tone map by the value at the
// accessor, and JavaScript coerces a boolean property key to `"true"`/
// `"false"` on lookup (`tones[row.success]` reads `tones["true"]`). So a
// string-keyed `StatusToneMap<"true" | "false">` drives the real boolean
// field correctly at runtime — see `audit.columns.tsx`'s Outcome column for
// the call site, and `design-system.md` §1: red is reserved for bad news, so
// only `false` gets it.

export const OUTCOME_TONES: StatusToneMap<"true" | "false"> = {
  true: { label: "Succeeded", color: "gray" },
  false: { label: "Failed", color: "red" },
};

export const OUTCOME_FILTER_OPTIONS: {
  value: "true" | "false";
  label: string;
}[] = [
  { value: "true", label: "Succeeded" },
  { value: "false", label: "Failed" },
];

// ─── Actor type ──────────────────────────────────────────────────────────────

export const ACTOR_TYPE_LABELS: Record<AuditActorType, string> = {
  superadmin: "Superadmin",
  admin: "Admin",
  staff: "Staff",
  system: "System",
  ai: "AI",
};

/** `audit` Enums: the tier was removed 2026-08-18. Render it, never offer it. */
export const STAFF_ACTOR_HISTORICAL_NOTE =
  "The staff tier was removed on 2026-08-18. This value only appears on older events.";

// ─── Order ───────────────────────────────────────────────────────────────────

export const ORDER_OPTIONS: { value: AuditOrder; label: string }[] = [
  { value: "desc", label: "Newest first" },
  { value: "asc", label: "Oldest first" },
];

// ─── Dates and fiscal year ───────────────────────────────────────────────────

/**
 * `audit` §9: date filters are Gregorian on input even though responses
 * render BS. No BS date picker — it would round-trip through a conversion
 * this app cannot verify (`lib/bs.ts`). `?fiscal_year=` is the BS-aligned
 * range filter and exists for exactly this purpose.
 */
export const DATE_FILTER_NOTE =
  "From/To are Gregorian calendar days. For a Bikram Sambat range, use Fiscal year instead.";

export const FISCAL_YEAR_PLACEHOLDER = "2082/83";

export const FISCAL_YEAR_FORMAT_ERROR =
  "Use the form YYYY/YY with consecutive years, e.g. 2082/83.";

export const DATE_RANGE_ORDER_ERROR = "From must not be after To.";

// ─── The record timeline ────────────────────────────────────────────────────

/**
 * `audit` §"A record's timeline" — the YELLOW composition (no per-record
 * history endpoint exists, but this filter combination *is* one). Every
 * record screen in the app carries this deep link; `auditRecordTimelineHref`
 * (`audit.utils.ts`) is the one function that builds it, so the URL shape
 * lives in exactly one place.
 */
export const RECORD_TIMELINE_LABEL = "This record's timeline";

export const RECORD_TIMELINE_DESCRIPTION =
  "The same log, filtered to this record and read oldest first.";

export function recordTimelinePinnedNote(entityType: string): string {
  return entityType
    ? `Showing every event for this ${entityType} record, oldest first.`
    : "Showing every event for this record, oldest first.";
}

// ─── Detail page ─────────────────────────────────────────────────────────────

export const CHANGES_TITLE = "What changed, as reported";
export const CHANGES_DESCRIPTION =
  "Only the fields the emitting app judged meaningful — not a full record snapshot.";
export const CHANGES_EMPTY_NOTE = "No changes were reported for this event.";

export const METADATA_TITLE = "Metadata";
export const METADATA_DESCRIPTION = "An open bag the emitting app attached.";
export const METADATA_EMPTY_NOTE = "No metadata was attached to this event.";

export const CONTEXT_TITLE = "Context";

export const EVENT_NOT_FOUND_TITLE = "Event not found";
export const EVENT_NOT_FOUND_NOTE =
  "This link may be stale, or the event may no longer exist.";

// ─── Permission ──────────────────────────────────────────────────────────────

/** `audit` §8: "hide the audit UI" — the module's own instruction on `PERMISSION_DENIED`. */
export const PERMISSION_DENIED_NOTE =
  "The audit log is not available to this account.";

// ─── The default, unfiltered state ──────────────────────────────────────────

export const DEFAULT_AUDIT_FILTER_STATE: AuditFilterState = {
  app: "",
  action: "",
  entityType: "",
  actorType: "",
  success: "",
  dateFrom: "",
  dateTo: "",
  fiscalYear: "",
  entityId: "",
  order: "desc",
};

// ─── Reading an error ────────────────────────────────────────────────────────

/** Every code `audit` §"Error codes" documents. */
export type AuditErrorCode =
  | "AUDIT_EVENT_NOT_FOUND"
  | "VALIDATION_ERROR"
  | "AUTHENTICATION_REQUIRED"
  | "PERMISSION_DENIED"
  | "NOT_FOUND";

interface ApiErrorShape {
  response?: {
    status?: number;
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
  status?: number;
  error?: { code?: string; details?: ApiErrorDetails };
}

/** The `error.code` from a rejection. Reads the Axios shape and the fixture shape. */
export function auditErrorCode(error: unknown): AuditErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  const code = shape?.response?.data?.error?.code ?? shape?.error?.code;
  return code as AuditErrorCode | undefined;
}

export function auditErrorDetails(error: unknown): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details ?? shape?.error?.details;
}

/** Needed for `isPageOutOfRange`, which discriminates by status **and** page. */
export function auditErrorStatus(error: unknown): number | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.status ?? shape?.status;
}

/** `audit` §"Error codes" — the status each code returns. */
const AUDIT_ERROR_STATUS: Record<AuditErrorCode, number> = {
  AUDIT_EVENT_NOT_FOUND: 404,
  VALIDATION_ERROR: 400,
  AUTHENTICATION_REQUIRED: 401,
  PERMISSION_DENIED: 403,
  NOT_FOUND: 404,
};

/** Builds a rejection in the envelope's shape — used by the fixture server. */
export function AUDIT_ERROR(
  code: AuditErrorCode,
  details: ApiErrorDetails = {},
): Error & ApiErrorShape {
  const error = new Error(code) as Error & ApiErrorShape;
  error.error = { code, details };
  error.status = AUDIT_ERROR_STATUS[code];
  return error;
}

/**
 * A generic sentence for a rejected list request. The filter bar renders the
 * per-field messages itself (`audit.utils.ts`'s `auditFilterValidation` and
 * `fieldMessages`/`fieldValue` from `@/lib/types`) wherever it can — this is
 * the fallback for whatever it cannot address to one field.
 */
export function auditRefusalFor(error: unknown): string {
  switch (auditErrorCode(error)) {
    case "VALIDATION_ERROR":
      return "One of the filters could not be applied. Check the highlighted field.";
    case "PERMISSION_DENIED":
      return PERMISSION_DENIED_NOTE;
    default:
      return "That could not be loaded.";
  }
}
