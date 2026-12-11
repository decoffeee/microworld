/**
 * The `audit` module's public surface.
 *
 * `auditRecordTimelineHref` is the one export every other module needs:
 * `decisions.md`'s flow-synthesis #4 — *"`/audit/events/?entity_type=&entity_id=&order=asc`
 * is a record timeline. Every record screen in the app carries that deep
 * link."* A sibling module builds it from a plain `entity_type` string and
 * the record's own id — no import of this module's internals required
 * beyond this one function, so `catalogue/products`, the storefront modules
 * and `catalogue/stock` can each add "View this record's history" without
 * knowing anything about how `/audit` itself is built.
 *
 * ```ts
 * import { auditRecordTimelineHref } from "@/modules/audit";
 * <Anchor component={Link} href={auditRecordTimelineHref("order", order.id)}>
 *   View this order's audit history
 * </Anchor>
 * ```
 */

export { ModuleAudit } from "./audit";
export { ModuleAuditView } from "./pages/view";

export { auditRecordTimelineHref } from "./audit.utils";

export type {
  AuditActorType,
  AuditChanges,
  AuditEvent,
  AuditEventQueryFilters,
  AuditFacets,
  AuditOrder,
} from "./audit.types";

/** Exposed for `modules/overview`, which shows the newest few events. */
export { listAuditEvents } from "./audit.api";
