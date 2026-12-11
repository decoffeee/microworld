import { createQueryKeys } from "@peppermint/admin";

/**
 * One key factory, array form — `collectionKeys.lists()` invalidates every list
 * variant, `collectionKeys.detail(id)` is prefix of the item list below.
 */
export const collectionKeys = createQueryKeys("collections");

/**
 * A collection's items — nested under its detail key, so invalidating the
 * detail (publish, an image, an add) refreshes the items and counts together.
 */
export function collectionItemsKey(id: string) {
  return [...collectionKeys.detail(id), "items"] as const;
}

/** The complete ordered list the ↑/↓ buttons plan their moves against. */
export const collectionOrderKey = collectionKeys.list({ scope: "all" });
