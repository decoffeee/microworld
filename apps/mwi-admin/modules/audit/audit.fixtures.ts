import type { ListParams } from "@peppermint/admin";

import type { BsDate } from "@/lib/types";

import { AUDIT_ERROR, SEARCH_MIN_LENGTH } from "./audit.constants";
import { fiscalYearOf, isValidUuid, nptDay } from "./audit.utils";
import type { AuditActorType, AuditEvent, AuditFacets } from "./audit.types";

/**
 * The stand-in for all three `audit` endpoints.
 *
 * **Delete in the same commit that swaps the `audit.api.ts` bodies** (Phase 10).
 *
 * ## This is the one fixture in the app whose whole job is combining filters
 *
 * Every filter `audit` §Filters documents is **AND-combined** here — not just
 * typed and ignored — because the module's entire surface is the filter bar,
 * and a fixture that accepted every value without narrowing the rows would
 * leave that untested. `listAuditEvents` below applies all twelve in
 * sequence, in the same order the digest lists them.
 *
 * `getAuditFacets` reads `apps`/`actions`/`entity_types` from the **seed
 * data itself** — never a hard-coded literal array — so the coupling
 * `audit` §5 warns about (a facet the UI cannot see because it was typed by
 * hand instead of read off the data) cannot happen here even by accident.
 *
 * ## The seed proves every documented state is reachable, not just typed
 *
 * - An empty `summary` on most rows (`audit` §4: *"often empty"*).
 * - An empty `changes` and an empty `metadata` on most rows (both default
 *   `{}`), and a real value on a few, including a nested object inside a
 *   `changes` entry.
 * - `success: false` on two rows, so `OUTCOME_TONES`'s red is exercised.
 * - All five `actor_type` values, including the historical `"staff"`.
 * - `entity_id: null` on five rows — an action not scoped to one record.
 * - Four events sharing one `entity_type`/`entity_id` (`PRODUCT_ID`), so the
 *   record timeline has something real to page through, oldest first.
 * - The dataset as a whole spans two BS fiscal years (`2082/83` and
 *   `2083/84`), so `?fiscal_year=` has something real to narrow.
 *
 * State is module-scoped and in memory: it resets on reload, which is what a
 * fixture server should do — and it is never written to, because this
 * module has no write API by design.
 */

const uuid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `fixture-${Math.random().toString(36).slice(2, 10)}`;

/**
 * A hand-authored BS twin — never derived from `created_at`. Same posture as
 * `orders.fixtures.ts`'s `bs()`: `lib/bs.ts` converts nothing on purpose, and
 * a fixture that "converted" one would be the one place in the app secretly
 * doing the thing the architecture forbids.
 */
function bsDate(
  year: number,
  month: number,
  monthName: string,
  day: number,
): BsDate {
  return {
    year,
    month,
    month_name: monthName,
    day,
    display: `${year} ${monthName} ${day}`,
  };
}

// ─── Actors ──────────────────────────────────────────────────────────────────

const ACTOR_SUPERADMIN = "a0000001-0000-4000-8000-000000000001";
const ACTOR_ADMIN = "a0000001-0000-4000-8000-000000000002";
// Historical — the staff tier was removed 2026-08-18. Still appears on older
// rows; never offered as a filter option (`audit.utils.ts`'s `offerableActorTypes`).
const ACTOR_STAFF_HISTORICAL = "a0000001-0000-4000-8000-000000000003";

// ─── Entities the seed repeats, so filters have something real to narrow ────

const PRODUCT_ID = "e0000001-0000-4000-8000-000000000001";
const CUSTOMER_ID = "e0000001-0000-4000-8000-000000000002";
const VARIANT_ID = "e0000001-0000-4000-8000-000000000003";
const ORDER_ID = "e0000001-0000-4000-8000-000000000004";

type SeedEvent = Omit<AuditEvent, "id">;

const seed: SeedEvent[] = [
  // ── authenticate — dotted entity_type, the only app that sets `source` ────
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "authenticate",
    action: "login",
    entity_type: "",
    entity_id: null,
    reason: "",
    source: "authenticate.password",
    ip_address: "203.0.113.10",
    success: true,
    summary: "",
    changes: {},
    metadata: {},
    created_at: "2026-08-02T03:12:00Z",
    created_at_bs: bsDate(2083, 4, "Shrawan", 17),
  },
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "authenticate",
    action: "login_failed",
    entity_type: "",
    entity_id: null,
    reason: "",
    source: "authenticate.password",
    ip_address: "203.0.113.10",
    success: false,
    summary: "Wrong password, third attempt today.",
    changes: {},
    metadata: {},
    created_at: "2026-08-01T23:58:00Z",
    created_at_bs: bsDate(2083, 4, "Shrawan", 17),
  },
  {
    actor_type: "superadmin",
    actor_id: ACTOR_SUPERADMIN,
    actor_label: "prakash.owner",
    app_label: "authenticate",
    action: "session_revoked",
    entity_type: "",
    entity_id: null,
    reason: "Reset after a lost device.",
    source: "authenticate.session",
    ip_address: "198.51.100.4",
    success: true,
    summary: "",
    changes: {},
    metadata: { sessions_revoked: 3 },
    created_at: "2026-06-15T09:40:00Z",
    created_at_bs: bsDate(2083, 3, "Ashadh", 1),
  },
  {
    actor_type: "system",
    actor_id: null,
    actor_label: "",
    app_label: "authenticate",
    action: "device_limit_reached",
    entity_type: "",
    entity_id: null,
    reason: "",
    source: "authenticate.session",
    ip_address: "192.0.2.21",
    success: false,
    summary: "",
    changes: {},
    metadata: {},
    created_at: "2026-01-20T06:05:00Z",
    created_at_bs: bsDate(2082, 10, "Magh", 7),
  },

  // ── inventory — bare entity_type, the record-timeline exhibit ─────────────
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "inventory",
    action: "product_published",
    entity_type: "product",
    entity_id: PRODUCT_ID,
    reason: "",
    source: "",
    ip_address: "203.0.113.10",
    success: true,
    summary: "Published on the storefront.",
    changes: { status: { from: "draft", to: "published" } },
    metadata: {},
    created_at: "2025-11-10T05:00:00Z",
    created_at_bs: bsDate(2082, 7, "Kartik", 24),
  },
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "inventory",
    action: "product_archived",
    entity_type: "product",
    entity_id: PRODUCT_ID,
    reason: "Superseded by a new model.",
    source: "",
    ip_address: "203.0.113.11",
    success: true,
    summary: "",
    changes: { status: { from: "published", to: "archived" } },
    metadata: {},
    created_at: "2026-03-02T04:30:00Z",
    created_at_bs: bsDate(2082, 11, "Falgun", 18),
  },
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "inventory",
    action: "product_published",
    entity_type: "product",
    entity_id: PRODUCT_ID,
    reason: "",
    source: "",
    ip_address: "203.0.113.11",
    success: true,
    summary: "Relisted after a pricing update.",
    changes: {
      status: { from: "archived", to: "published" },
      // A nested object inside one entry — `formatJsonValue` has to survive this.
      price: {
        from: { amount: "185000.00", currency: "NPR" },
        to: { amount: "179000.00", currency: "NPR" },
      },
    },
    metadata: {},
    created_at: "2026-07-05T04:00:00Z",
    created_at_bs: bsDate(2083, 3, "Ashadh", 21),
  },
  {
    actor_type: "ai",
    actor_id: null,
    actor_label: "",
    app_label: "inventory",
    action: "description_suggested",
    entity_type: "product",
    entity_id: PRODUCT_ID,
    reason: "",
    source: "",
    ip_address: null,
    success: true,
    summary: "",
    changes: {},
    metadata: { model: "gpt-4o-mini", prompt_version: "v3", tokens: 812 },
    created_at: "2026-07-05T03:55:00Z",
    created_at_bs: bsDate(2083, 3, "Ashadh", 21),
  },
  {
    actor_type: "system",
    actor_id: null,
    actor_label: "",
    app_label: "inventory",
    action: "stock_movement_recorded",
    entity_type: "variant",
    entity_id: VARIANT_ID,
    reason: "",
    source: "",
    ip_address: null,
    success: true,
    summary: "",
    changes: {},
    metadata: {},
    created_at: "2026-08-05T15:45:00Z",
    created_at_bs: bsDate(2083, 4, "Shrawan", 20),
  },
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "inventory",
    action: "stock_movement_recorded",
    entity_type: "variant",
    entity_id: VARIANT_ID,
    reason: "",
    source: "",
    ip_address: "203.0.113.11",
    success: false,
    summary: "Cycle count would have gone negative — refused.",
    changes: {},
    metadata: {},
    created_at: "2026-05-12T07:00:00Z",
    created_at_bs: bsDate(2083, 2, "Jestha", 29),
  },
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "inventory",
    action: "category_created",
    entity_type: "category",
    entity_id: uuid(),
    reason: "",
    source: "",
    ip_address: "203.0.113.10",
    success: true,
    summary: "",
    changes: {},
    metadata: {},
    created_at: "2025-09-01T02:00:00Z",
    created_at_bs: bsDate(2082, 5, "Bhadra", 16),
  },

  // ── orders — a system-driven placement, and a staff-driven one ────────────
  {
    actor_type: "system",
    actor_id: null,
    actor_label: "",
    app_label: "orders",
    action: "order_placed",
    entity_type: "order",
    entity_id: ORDER_ID,
    reason: "",
    source: "",
    ip_address: "198.51.100.22",
    success: true,
    summary: "",
    changes: {},
    metadata: { channel: "online" },
    created_at: "2026-07-30T06:20:00Z",
    created_at_bs: bsDate(2083, 4, "Shrawan", 14),
  },
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "orders",
    action: "order_transitioned",
    entity_type: "order",
    entity_id: ORDER_ID,
    reason: "",
    source: "",
    ip_address: "203.0.113.10",
    success: true,
    summary: "Marked as shipped.",
    changes: { status: { from: "processing", to: "shipped" } },
    metadata: {},
    created_at: "2026-08-01T08:10:00Z",
    created_at_bs: bsDate(2083, 4, "Shrawan", 16),
  },
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "orders",
    action: "payment_recorded",
    entity_type: "order",
    entity_id: ORDER_ID,
    reason: "",
    source: "",
    ip_address: "203.0.113.10",
    success: true,
    summary: "",
    changes: {},
    metadata: {},
    created_at: "2026-08-01T08:12:00Z",
    created_at_bs: bsDate(2083, 4, "Shrawan", 16),
  },

  // ── customers — the historical staff actor ─────────────────────────────────
  {
    actor_type: "staff",
    actor_id: ACTOR_STAFF_HISTORICAL,
    actor_label: "rita.staff",
    app_label: "customers",
    action: "customer_blocked",
    entity_type: "customer",
    entity_id: CUSTOMER_ID,
    reason: "Repeated failed logins reported by the customer.",
    source: "",
    ip_address: "203.0.113.40",
    success: true,
    summary: "",
    changes: { is_active: { from: true, to: false } },
    metadata: {},
    created_at: "2025-12-10T05:30:00Z",
    created_at_bs: bsDate(2082, 8, "Mangsir", 25),
  },
  {
    actor_type: "admin",
    actor_id: ACTOR_ADMIN,
    actor_label: "sunita.admin",
    app_label: "customers",
    action: "customer_restored",
    entity_type: "customer",
    entity_id: CUSTOMER_ID,
    reason: "Confirmed with the customer by phone.",
    source: "",
    ip_address: "203.0.113.10",
    success: true,
    summary: "Access restored after a phone call.",
    changes: { is_active: { from: false, to: true } },
    metadata: {},
    created_at: "2026-01-05T04:15:00Z",
    created_at_bs: bsDate(2082, 9, "Poush", 21),
  },

  // ── company — superadmin, and an entity-less action ────────────────────────
  {
    actor_type: "superadmin",
    actor_id: ACTOR_SUPERADMIN,
    actor_label: "prakash.owner",
    app_label: "company",
    action: "profile_updated",
    entity_type: "",
    entity_id: null,
    reason: "",
    source: "",
    ip_address: "198.51.100.4",
    success: true,
    summary: "Updated the contact phone number.",
    changes: {
      phone_primary: { from: "+977-1-4000000", to: "+977-1-4000001" },
    },
    metadata: {},
    created_at: "2026-04-18T05:00:00Z",
    created_at_bs: bsDate(2083, 1, "Baisakh", 5),
  },
];

// `const`, not `let`: this module has no write API by design, so the seed
// never mutates after this line — a real backend's log is append-only, and
// so is this stand-in for it.
const events: AuditEvent[] = seed.map((event) => ({ id: uuid(), ...event }));

// ─── Facets ─────────────────────────────────────────────────────────────────

/** The full closed enum — sent whole "including values not yet observed" (`audit` §"The facets endpoint"). */
const ALL_ACTOR_TYPES: AuditActorType[] = [
  "superadmin",
  "admin",
  "staff",
  "system",
  "ai",
];

function distinct(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort();
}

/** `GET /audit/events/facets/` — read from the seed data, never a literal list (`audit` §5). */
export function getAuditFacets(): AuditFacets {
  return {
    apps: distinct(events.map((event) => event.app_label)),
    actions: distinct(events.map((event) => event.action)),
    entity_types: distinct(events.map((event) => event.entity_type)),
    actor_types: ALL_ACTOR_TYPES,
  };
}

// ─── The log ────────────────────────────────────────────────────────────────

const FISCAL_YEAR_PATTERN = /^\d{4}\/\d{2}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ORDERS: string[] = ["asc", "desc"];

function readString(
  filters: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = filters[key];
  return typeof value === "string" && value !== "" ? value : undefined;
}

function readBoolean(
  filters: Record<string, unknown>,
  key: string,
): boolean | undefined {
  const value = filters[key];
  if (value === undefined || value === "") return undefined;
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  throw AUDIT_ERROR("VALIDATION_ERROR", {
    [key]: ["Must be a boolean."],
  });
}

/**
 * `GET /audit/events/` — every filter `audit` §Filters documents,
 * **AND-combined**, against the seed above.
 */
export function listAuditEvents(params: ListParams): {
  rows: AuditEvent[];
  total: number;
} {
  const filters = (params.filters ?? {}) as Record<string, unknown>;

  const app = readString(filters, "app");
  const action = readString(filters, "action");
  const entityType = readString(filters, "entity_type");
  const actorType = readString(filters, "actor_type");
  const actorId = readString(filters, "actor_id");
  const entityId = readString(filters, "entity_id");
  const success = readBoolean(filters, "success");
  const search = readString(filters, "search");
  const dateFrom = readString(filters, "date_from");
  const dateTo = readString(filters, "date_to");
  const fiscalYear = readString(filters, "fiscal_year");
  const order = readString(filters, "order") ?? "desc";

  if (actorId && !isValidUuid(actorId)) {
    throw AUDIT_ERROR("VALIDATION_ERROR", {
      actor_id: ["Enter a valid UUID."],
    });
  }
  if (entityId && !isValidUuid(entityId)) {
    throw AUDIT_ERROR("VALIDATION_ERROR", {
      entity_id: ["Enter a valid UUID."],
    });
  }
  if (search && search.length < SEARCH_MIN_LENGTH) {
    throw AUDIT_ERROR("VALIDATION_ERROR", {
      search: [`Enter at least ${SEARCH_MIN_LENGTH} characters.`],
    });
  }
  if (dateFrom && !DATE_PATTERN.test(dateFrom)) {
    throw AUDIT_ERROR("VALIDATION_ERROR", {
      date_from: ["Use the form YYYY-MM-DD."],
    });
  }
  if (dateTo && !DATE_PATTERN.test(dateTo)) {
    throw AUDIT_ERROR("VALIDATION_ERROR", {
      date_to: ["Use the form YYYY-MM-DD."],
    });
  }
  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw AUDIT_ERROR("VALIDATION_ERROR", {
      date_from: ["Must not be after date_to."],
    });
  }
  if (fiscalYear && !FISCAL_YEAR_PATTERN.test(fiscalYear)) {
    throw AUDIT_ERROR("VALIDATION_ERROR", {
      fiscal_year: ["Use the form YYYY/YY, e.g. 2082/83."],
    });
  }
  if (!ORDERS.includes(order)) {
    throw AUDIT_ERROR("VALIDATION_ERROR", { order: ["Must be asc or desc."] });
  }

  let rows = events.slice();

  if (app) rows = rows.filter((row) => row.app_label === app);
  if (action) rows = rows.filter((row) => row.action === action);
  if (entityType) rows = rows.filter((row) => row.entity_type === entityType);
  if (actorType) rows = rows.filter((row) => row.actor_type === actorType);
  if (actorId) rows = rows.filter((row) => row.actor_id === actorId);
  if (entityId) rows = rows.filter((row) => row.entity_id === entityId);
  if (success !== undefined)
    rows = rows.filter((row) => row.success === success);
  if (search) {
    // `summary` only, case-insensitive — `audit` §"Three things about `?search=`".
    const needle = search.toLowerCase();
    rows = rows.filter((row) => row.summary.toLowerCase().includes(needle));
  }
  if (dateFrom) {
    rows = rows.filter((row) => nptDay(row.created_at) >= dateFrom);
  }
  if (dateTo) {
    rows = rows.filter((row) => nptDay(row.created_at) <= dateTo);
  }
  if (fiscalYear) {
    rows = rows.filter((row) => fiscalYearOf(row.created_at_bs) === fiscalYear);
  }

  rows.sort((a, b) =>
    order === "asc"
      ? a.created_at.localeCompare(b.created_at)
      : b.created_at.localeCompare(a.created_at),
  );

  const pageSize = Number(filters.page_size ?? 20);
  const page = params.page ?? 1;
  const start = (page - 1) * pageSize;

  // An out-of-range page is a 404 on this backend, not an empty list — the
  // same DRF paginator rule `catalogue/stock` exercises.
  if (page > 1 && start >= rows.length) throw AUDIT_ERROR("NOT_FOUND");

  return { rows: rows.slice(start, start + pageSize), total: rows.length };
}

/** `GET /audit/events/<id>/` — the specific `AUDIT_EVENT_NOT_FOUND`, not the generic code. */
export function getAuditEvent(id: string): AuditEvent {
  const event = events.find((row) => row.id === id);
  if (!event) throw AUDIT_ERROR("AUDIT_EVENT_NOT_FOUND");
  return structuredClone(event);
}
