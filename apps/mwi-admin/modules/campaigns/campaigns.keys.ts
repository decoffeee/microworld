import { createQueryKeys } from "@peppermint/admin";

/**
 * Two factories, array form only. Items are their own resource so that a list
 * invalidation on campaigns does not refetch every items page, and the reverse:
 * an item write invalidates both on purpose (`item_count` is on the campaign).
 *
 * `campaignItemKeys.list({ campaignId, page })` carries the campaign in the key,
 * so two campaigns never share a cache entry.
 */
export const campaignKeys = createQueryKeys("campaigns");
export const campaignItemKeys = createQueryKeys("campaign-items");
