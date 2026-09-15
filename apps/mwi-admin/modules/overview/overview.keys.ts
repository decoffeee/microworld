import { createQueryKeys } from "@peppermint/admin";

/**
 * The dashboard's own keys, separate from the modules it counts.
 *
 * A count taken with `?page_size=1` is **not** the same query as the list the
 * operator opens — same endpoint, different params, different answer shape. If
 * the two shared a key, opening `/orders` would overwrite the dashboard's cached
 * count with a page of rows, and refreshing a tile would evict the queue.
 *
 * Keys under `overview` are also why the tiles do **not** get invalidated by a
 * sibling module's mutation: the dashboard is a reading taken at a moment, and
 * `FRESHNESS_NOTE` says so. Silently re-counting behind the operator would make
 * the stated caveat a lie in the other direction.
 */
export const overviewKeys = createQueryKeys("overview");
