import { createQueryKeys } from "@peppermint/admin";

/**
 * Two factories, array form — same reasoning as `stock.keys.ts`.
 *
 * `customerKeys` covers the queue and the profile. `customerActivityKeys` is
 * separate because the activity timeline is a **per-customer** paginated
 * list rendered through its own `DataTableShell`, keyed as a flat string
 * tuple (`[...customerActivityKeys.lists(), id]`) rather than
 * `.list({ id })` — `DataTableShellProps.queryKey` is `string | readonly
 * string[]`, so a params object does not fit. See `customers.hooks.ts`.
 */
export const customerKeys = createQueryKeys("customers");
export const customerActivityKeys = createQueryKeys("customer-activity");
