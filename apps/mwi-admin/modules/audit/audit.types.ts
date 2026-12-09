import type { BsDate } from "@/lib/types";

/**
 * The `audit` domain, typed from `docs/api-contracts/audit.md` — the only
 * authority on these shapes. Three endpoints, all read-only over HTTP
 * (`audit` §"Endpoints"): the log, one event, and the facets that drive every
 * filter control.
 */

/**
 * The closed, 5-value actor-type enum (`audit` Enums).
 *
 * `"staff"` is **historical** — the tier was removed from the backend on
 * 2026-08-18 (`docs/AI.md` → Authority model). Existing rows may still carry
 * it, and it renders like any other value. It must never appear as a
 * **choosable filter option** — `audit.utils.ts`'s `offerableActorTypes`
 * is the one place that enforces the distinction.
 */
export type AuditActorType = "superadmin" | "admin" | "staff" | "system" | "ai";

/**
 * A before/after diff, keyed by field name. `from`/`to` are arbitrary JSON —
 * string, number, boolean, null, or a nested object — and rendered generically
 * (`audit.utils.ts`'s `formatJsonValue`), never typed further: there is no
 * schema, and the emitting app does not send every field of the changed
 * record, only the ones it judged meaningful (`audit` Models).
 */
export type AuditChanges = Record<string, { from: unknown; to: unknown }>;

/**
 * One row of the central log — and the whole of an event's detail. The list
 * and detail endpoints return the same shape, so there is no separate `Row`
 * type here.
 */
export interface AuditEvent {
  id: string;
  actor_type: AuditActorType;
  /** `null` for system/ai/unknown actors. */
  actor_id: string | null;
  /** May be empty for system/ai/unknown actors — render an empty label, not a blank cell. */
  actor_label: string;
  app_label: string;
  /** An open string. The emitting app owns its own vocabulary — never hard-code a list. */
  action: string;
  /** Open string, empty when the action is not scoped to one record. Looks like `app.model`; treat as opaque. */
  entity_type: string;
  /** `null` when the action is not scoped to one record. */
  entity_id: string | null;
  reason: string;
  /**
   * The emitting function's dotted path (`inventory.services.publish_product`),
   * set on every event since `audit` 1.2.0 — older rows may be empty. Opaque.
   */
  source: string;
  ip_address: string | null;
  success: boolean;
  /** Best-effort human label, and **often empty** — never the sole row text. */
  summary: string;
  /** Default `{}`. */
  changes: AuditChanges;
  /** Open, non-secret bag. Default `{}`. */
  metadata: Record<string, unknown>;
  created_at: string;
  /** **Never null** on a stored event, unlike every other BS twin in this app. */
  created_at_bs: BsDate;
}

/**
 * The filter-control source (`GET /audit/events/facets/`), one object, not a
 * list. `apps`/`actions`/`entity_types` have no enum a client could read them
 * from and **grow with the data** — never hard-code them. `actor_types` is
 * the one closed field here, and the facets endpoint sends the **full** enum
 * "including values not yet observed" even on an empty log.
 */
export interface AuditFacets {
  apps: string[];
  actions: string[];
  entity_types: string[];
  actor_types: AuditActorType[];
}

/** `?order=` — `desc` (newest first, the default) or `asc`. */
export type AuditOrder = "asc" | "desc";

/**
 * The exact parameter names `GET /audit/events/` accepts, all optional and
 * **AND-combined** (`audit` §Filters). This is the wire shape — the screen's
 * own filter state (`AuditFilterState` below) is a separate, friendlier shape
 * that `audit.utils.ts`'s `buildAuditQueryFilters` translates into this one.
 */
export interface AuditEventQueryFilters {
  app?: string;
  action?: string;
  entity_type?: string;
  actor_type?: AuditActorType;
  actor_id?: string;
  entity_id?: string;
  success?: boolean;
  /** `summary` only, case-insensitive substring, **≥ 2 characters**. */
  search?: string;
  /** `YYYY-MM-DD`, Gregorian, a Nepal Standard Time calendar day, inclusive. */
  date_from?: string;
  date_to?: string;
  /** `YYYY/YY`, e.g. `"2082/83"`. */
  fiscal_year?: string;
  order?: AuditOrder;
}

// ─── The screen's own filter state ─────────────────────────────────────────
//
// Everything the list page's filter bar holds — a friendlier shape than the
// wire's, with empty strings standing in for "not set" so every control has a
// single, uncontrolled-input-safe value. `audit.utils.ts` is the only place
// that translates this into `AuditEventQueryFilters`.

export interface AuditFilterState {
  app: string;
  action: string;
  entityType: string;
  actorType: AuditActorType | "";
  /** A real tri-state — `""` is "any", not "false". */
  success: "" | "true" | "false";
  /** `""` or `YYYY-MM-DD`. */
  dateFrom: string;
  dateTo: string;
  /** `""` or `YYYY/YY`, unvalidated until `audit.utils.ts`'s `auditFilterValidation` runs. */
  fiscalYear: string;
  /**
   * Set only by a record-timeline deep link (`?entity_type=&entity_id=`) —
   * there is no control for it in the filter bar, because a UUID is not
   * something an operator picks from a list. See `auditRecordTimelineHref`.
   */
  entityId: string;
  order: AuditOrder;
}
