import { createQueryKeys } from "@peppermint/admin";

/**
 * Array-form keys for the hero slides. `heroKeys.lists()` is what the shell's
 * `queryKey`, this module's own list query and every invalidation share — the
 * shell runs in client mode, so its cache key is exactly that array.
 */
export const heroKeys = createQueryKeys("hero-slides");
