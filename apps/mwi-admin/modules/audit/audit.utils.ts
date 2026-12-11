import { nepalDay } from "@/lib/bs";
import type { BsDate } from "@/lib/types";

import {
  DATE_RANGE_ORDER_ERROR,
  DEFAULT_AUDIT_FILTER_STATE,
  FISCAL_YEAR_FORMAT_ERROR,
} from "./audit.constants";
import type {
  AuditActorType,
  AuditEventQueryFilters,
  AuditFilterState,
} from "./audit.types";

/**
 * The translation layer between the screen's own filter state
 * (`AuditFilterState`) and the wire (`AuditEventQueryFilters`), plus the two
 * pieces of arithmetic the fixture needs that are **not** a BS↔AD conversion —
 * `lib/bs.ts` converts nothing on purpose, and neither does this file.
 */

// ─── Building the wire filters ──────────────────────────────────────────────

/**
 * `AuditFilterState` → the exact params `GET /audit/events/` accepts.
 * Invalid values (a malformed fiscal year, an inverted date range) are
 * **dropped, not sent** — `auditFilterValidation` is what tells the filter
 * bar to show the inline message instead.
 */
export function buildAuditQueryFilters(
  state: AuditFilterState,
): AuditEventQueryFilters {
  const validation = auditFilterValidation(state);
  const filters: AuditEventQueryFilters = {};

  if (state.app) filters.app = state.app;
  if (state.action) filters.action = state.action;
  if (state.entityType) filters.entity_type = state.entityType;
  if (state.actorType) filters.actor_type = state.actorType;
  if (state.entityId) filters.entity_id = state.entityId;
  if (state.success) filters.success = state.success === "true";
  if (!validation.dateRangeError) {
    if (state.dateFrom) filters.date_from = state.dateFrom;
    if (state.dateTo) filters.date_to = state.dateTo;
  }
  if (state.fiscalYear && !validation.fiscalYearError) {
    filters.fiscal_year = state.fiscalYear;
  }
  // `desc` is the API's own default — omitted rather than sent, so the
  // request a fresh screen makes is indistinguishable from one that never
  // touched the order control.
  if (state.order === "asc") filters.order = "asc";

  return filters;
}

export interface AuditFilterValidation {
  fiscalYearError?: string;
  dateRangeError?: string;
}

/** `YYYY/YY` — `audit` §Filters' `?fiscal_year=` shape. */
const FISCAL_YEAR_PATTERN = /^(\d{4})\/(\d{2})$/;

/**
 * `YYYY/YY` **and** `YY` is the year after `YYYY`, zero-padded (`audit` 1.2.1:
 * `2082/99` is a `VALIDATION_ERROR`; `2099/00` is fine).
 */
export function isFiscalYear(value: string): boolean {
  const match = FISCAL_YEAR_PATTERN.exec(value);
  if (!match) return false;
  const start = Number(match[1]);
  return match[2] === String((start + 1) % 100).padStart(2, "0");
}

/**
 * The two things a typed filter can get wrong that a dropdown or a date
 * picker cannot (`audit` §"Error codes"'s `VALIDATION_ERROR` row). Every
 * other malformed-filter case it lists — a bad UUID, a non-boolean
 * `success`, an unparseable date, an unknown `order` — is structurally
 * unreachable from this screen's controls, because those are all a facet
 * select, a tri-state select, a date picker, or a fixed select.
 */
export function auditFilterValidation(
  state: AuditFilterState,
): AuditFilterValidation {
  const validation: AuditFilterValidation = {};

  if (state.fiscalYear && !isFiscalYear(state.fiscalYear)) {
    validation.fiscalYearError = FISCAL_YEAR_FORMAT_ERROR;
  }
  if (state.dateFrom && state.dateTo && state.dateFrom > state.dateTo) {
    validation.dateRangeError = DATE_RANGE_ORDER_ERROR;
  }

  return validation;
}

export function hasActiveAuditFilters(state: AuditFilterState): boolean {
  return (Object.entries(state) as [keyof AuditFilterState, string][]).some(
    ([key, value]) => key !== "order" && value !== "",
  );
}

// ─── Reading the deep link ───────────────────────────────────────────────────

/**
 * Seeds the filter bar from `?entity_type=&entity_id=&order=` — the record
 * timeline deep link (`audit` §"A record's timeline"). Read once, at mount,
 * as a list seeds its initial search from the address: after this the
 * operator owns the controls.
 */
export function initialAuditFilterState(
  searchParams: URLSearchParams,
): AuditFilterState {
  const entityType = searchParams.get("entity_type") ?? "";
  const entityId = searchParams.get("entity_id") ?? "";
  // An explicit `?order=` always wins. Otherwise a pinned record defaults to
  // `asc` — chronological reading is the point of a timeline — and a normal
  // visit keeps the API's own `desc` default.
  const orderParam = searchParams.get("order");
  const order: AuditFilterState["order"] =
    orderParam === "asc" || orderParam === "desc"
      ? orderParam
      : entityId
        ? "asc"
        : "desc";

  return {
    ...DEFAULT_AUDIT_FILTER_STATE,
    entityType,
    entityId,
    order,
  };
}

/**
 * The record-timeline deep link — `audit` §"A record's timeline": no
 * per-record history endpoint exists, but `?entity_type=&entity_id=&order=asc`
 * on this same list **is** one. Exported from the module barrel so another
 * module's record screen can link here without importing anything internal.
 */
export function auditRecordTimelineHref(
  entityType: string,
  entityId: string,
): string {
  const params = new URLSearchParams({
    entity_type: entityType,
    entity_id: entityId,
    order: "asc",
  });
  return `/audit?${params.toString()}`;
}

// ─── Actor type ──────────────────────────────────────────────────────────────

/**
 * The facet-returned closed enum, minus `"staff"` — `audit` Enums: *"the tier
 * was removed 2026-08-18. Render it, never offer it."* Facets sends the full
 * five-value enum regardless of data, so this is the one place that narrows
 * it for a **filter control** specifically; `audit.constants.ts`'s
 * `ACTOR_TYPE_LABELS` still renders `staff` wherever an event carries it.
 */
export function offerableActorTypes(
  actorTypes: AuditActorType[] | undefined,
): AuditActorType[] {
  return (actorTypes ?? []).filter((type) => type !== "staff");
}

// ─── Dates ───────────────────────────────────────────────────────────────────

/**
 * The calendar day an ISO instant falls on in Nepal.
 *
 * `?date_from=`/`?date_to=` name **NPT calendar days** (`audit` §Filters), and
 * the fixture has to honour that to be a faithful stand-in. Aliased from
 * `lib/bs.ts`'s `nepalDay` rather than reimplemented — `overview` needs the
 * same thing, and two copies of a timezone conversion is how they drift.
 */
export const nptDay = nepalDay;

/** A `Date` the picker can show, from a `YYYY-MM-DD` filter value. Local midnight, not UTC. */
export function parseDateParam(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The reverse — a picker's `Date` back to `YYYY-MM-DD`, read from local getters, never `toISOString`. */
export function formatDateParam(date: Date | null): string {
  if (!date) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * The BS fiscal year a **fixture** event's own hand-authored BS date falls
 * in. This reads `created_at_bs` — never converts a Gregorian date — because
 * `lib/bs.ts` is explicit that BS↔AD is a published lookup table, not
 * something this app computes. The fiscal year opens at Shrawan, BS month 4.
 * Fixture-only: a real backend derives `?fiscal_year=` from its own
 * authoritative BS calendar, not from this arithmetic.
 */
export function fiscalYearOf(bs: BsDate): string {
  const startYear = bs.month >= 4 ? bs.year : bs.year - 1;
  const endYearShort = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}/${endYearShort}`;
}

/** A permissive UUID check — used only by the fixture server, to validate `actor_id`/`entity_id`. */
export function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

/**
 * Renders an arbitrary JSON value (`AuditChanges`' `from`/`to`, or a
 * `metadata` value) generically — there is no schema to type against, and
 * inventing one breaks the first time an app adds a key (`audit` §Models).
 * Safe against a nested object.
 */
export function formatJsonValue(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "—";
  if (typeof value === "string") return value === "" ? '""' : value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
