/**
 * GENERATED FILE — do not edit.
 *
 * Written by `scripts/generate-superadmin.mjs` from
 * `docs/backend/_project/registry_export.json` (schema 1.0.0,
 * 130 endpoints). Re-run after re-copying the registry:
 *
 *   pnpm --filter mwi-admin generate:superadmin
 *
 * These are every endpoint whose `requires_superadmin` is true. An `admin`
 * receives 403 from each, and per `inventory` §3 *"should not be shown the
 * control at all"* — which is what `lib/superadmin.ts` enforces.
 */

export const SUPERADMIN_PERMISSION_KEYS = [
  "inventory.attribute.delete",
  "inventory.attribute_value.delete",
  "inventory.brand.delete",
  "inventory.category.delete",
  "inventory.department.delete",
  "inventory.product.delete",
  "inventory.product_type.delete",
  "inventory.variant.delete",
] as const;

export type SuperadminPermissionKey =
  (typeof SUPERADMIN_PERMISSION_KEYS)[number];
