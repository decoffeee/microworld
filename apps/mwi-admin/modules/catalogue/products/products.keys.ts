import { createQueryKeys } from "@peppermint/admin";

/**
 * One key factory. Array form only — see `taxonomy.keys.ts` for the full
 * reasoning (partial invalidation via `createQueryKeys`'s array keys).
 *
 * `productKeys.list({...})` carries the list filters in the key, so switching
 * a filter that was already visited is a cache hit; `productKeys.detail(id)`
 * is the workbench's own query, invalidated by every tab's mutation.
 */
export const productKeys = createQueryKeys("products");
