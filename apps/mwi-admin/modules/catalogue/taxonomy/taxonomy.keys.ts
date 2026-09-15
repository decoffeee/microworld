import { createQueryKeys } from "@peppermint/admin";

/**
 * One key factory per resource — **array form only**.
 *
 * `createQueryKeys` returns typed array keys (`["departments", "list"]`), which
 * is what makes a partial invalidation possible: `departmentKeys.lists()`
 * invalidates every list variant whatever its params. A stringly-typed
 * `"departments.list"` cannot be matched partially, and CLAUDE.md names it as an
 * anti-pattern for exactly that reason.
 *
 * Six factories rather than one namespaced factory, because the six invalidate
 * independently: creating an attribute value must not refetch the department
 * list.
 *
 * The two filtered lists take their filter in the key — `attributeKeys.list({
 * product_type })` — so switching the selected type is a cache hit on the way
 * back rather than a refetch.
 */
export const departmentKeys = createQueryKeys("departments");
export const categoryKeys = createQueryKeys("categories");
export const brandKeys = createQueryKeys("brands");
export const productTypeKeys = createQueryKeys("product-types");
export const attributeKeys = createQueryKeys("attributes");
export const attributeValueKeys = createQueryKeys("attribute-values");
