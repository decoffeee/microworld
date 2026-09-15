import { createQueryKeys } from "@peppermint/admin";

/**
 * One resource, one query key factory — array form only, same reasoning as
 * `stock.keys.ts`.
 *
 * `.lists()` is a prefix of every tab/page variant `DataTableShell` builds
 * internally in server mode (`DataTableShell.md`, "Server mode": *"search,
 * sort, filters, and page are part of the React Query key"*), so invalidating
 * it after a moderation clears the row from whichever tab it was moderated
 * from, regardless of which tab happens to be on screen — see
 * `reviews.hooks.ts`'s `useModerateReview`.
 */
export const reviewKeys = createQueryKeys("reviews");
