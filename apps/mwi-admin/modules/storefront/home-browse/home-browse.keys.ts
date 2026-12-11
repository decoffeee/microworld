import { createQueryKeys } from "@peppermint/admin";

/**
 * Array-form keys for the home Browse sections. `homeSectionKeys.lists()` is
 * what the shell's `queryKey`, this module's own list query and every
 * invalidation share — the shell runs in client mode, so its cache key is
 * exactly that array.
 */
export const homeSectionKeys = createQueryKeys("home-sections");

/** The storefront's public read, kept apart so it never feeds the shell. */
export const publicHomeSectionKeys = createQueryKeys("home-sections-public");
