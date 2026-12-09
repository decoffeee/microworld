import { createQueryKeys } from "@peppermint/admin";

/**
 * One key factory, array form: `blogKeys.lists()` invalidates every list page
 * and search, `blogKeys.detail(id)` is the editor's own query, `blogKeys.all`
 * is both.
 */
export const blogKeys = createQueryKeys("blog");
