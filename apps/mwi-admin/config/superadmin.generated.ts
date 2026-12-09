/**
 * GENERATED FILE — do not edit.
 *
 * Written by `scripts/generate-superadmin.mjs` from
 * `docs/backend/_project/registry_export.json` (schema 1.0.0,
 * 254 endpoints). Re-run after re-copying the registry:
 *
 *   pnpm --filter mwi-admin generate:superadmin
 *
 * These are every endpoint whose `requires_superadmin` is true. An `admin`
 * receives 403 from each, and per `inventory` §3 *"should not be shown the
 * control at all"* — which is what `lib/superadmin.ts` enforces.
 */

export const SUPERADMIN_PERMISSION_KEYS = [
  "authenticate.user.block",
  "authenticate.user.create",
  "authenticate.user.list",
  "authenticate.user.list_events",
  "authenticate.user.list_sessions",
  "authenticate.user.read",
  "authenticate.user.reset_mfa",
  "authenticate.user.reset_password",
  "authenticate.user.restore",
  "authenticate.user.revoke_sessions",
  "authenticate.user.update",
  "backups.backup_run.create",
  "backups.backup_run.list",
  "backups.backup_run.read",
  "inventory.attribute.delete",
  "inventory.attribute_value.delete",
  "inventory.brand.delete",
  "inventory.category.delete",
  "inventory.department.delete",
  "inventory.product.delete",
  "inventory.product_type.delete",
  "inventory.variant.delete",
  "notifications.outbound_email.send_test",
] as const;

export type SuperadminPermissionKey =
  (typeof SUPERADMIN_PERMISSION_KEYS)[number];
