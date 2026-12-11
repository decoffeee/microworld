import { createQueryKeys } from "@peppermint/admin";

/**
 * One key factory. Array form only — see `taxonomy.keys.ts` for the full
 * reasoning (partial invalidation via `createQueryKeys`'s array keys).
 *
 * `productKeys.list({...})` carries the list filters in the key, so switching
 * a filter that was already visited is a cache hit; `productKeys.detail(id)`
 * is the editor's own query, rewritten after every save.
 */
export const productKeys = createQueryKeys("products");
