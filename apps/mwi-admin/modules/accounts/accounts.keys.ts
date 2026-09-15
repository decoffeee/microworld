import { createQueryKeys } from "@peppermint/admin";

/**
 * Three factories, array form — same reasoning as `customers.keys.ts`.
 *
 * `accountKeys` covers the queue, the profile, and the per-account session
 * list (`.list({ scope: "sessions", id })` — a params object fits fine there
 * because it is read through a plain `useQuery`, not a `DataTableShell`).
 * `accountEventKeys` is separate because the activity timeline is a
 * **per-account** paginated list rendered through its own `DataTableShell`,
 * keyed as a flat string tuple (`[...accountEventKeys.lists(), id]`) —
 * `DataTableShellProps.queryKey` is `string | readonly string[]`, so a params
 * object does not fit there. See `accounts.hooks.ts` and
 * `pages/view/account-view.tsx`.
 */
export const accountKeys = createQueryKeys("accounts");
export const accountEventKeys = createQueryKeys("account-events");
