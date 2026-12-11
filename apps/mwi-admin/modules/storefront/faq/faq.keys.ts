import { createQueryKeys } from "@peppermint/admin";

/**
 * One factory, array form only.
 *
 * The module has exactly one list — the whole FAQ — so `faqKeys.lists()` is the
 * key the shell, the order cells, the topic suggestions and the module header
 * all read. They share one cache entry and therefore one request. Every
 * mutation invalidates `lists()`.
 */
export const faqKeys = createQueryKeys("faq");
