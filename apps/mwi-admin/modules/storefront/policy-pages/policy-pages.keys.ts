import { createQueryKeys } from "@peppermint/admin";

/**
 * One key factory, array form: `lists()` invalidates every filtered/paged
 * list at once, `detail(id)` is the editor's own query.
 */
export const policyPageKeys = createQueryKeys("policy-pages");
