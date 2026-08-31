/**
 * Typed, array-form React Query keys.
 *
 * Array form matters: it lets `invalidateQueries({ queryKey: keys.lists() })`
 * match every list variant by prefix. Never build stringly-typed keys like
 * `"grants.list"` and never `.split(".")` a key (CLAUDE.md, Framework Primitives).
 */

export interface QueryKeys<TResource extends string> {
  /** Every key for the resource — the widest invalidation. */
  all: readonly [TResource];
  /** All list variants, ignoring params. */
  lists: () => readonly [TResource, "list"];
  /** One list variant, identified by its params. */
  list: (
    params?: Record<string, unknown>,
  ) => readonly [TResource, "list", Record<string, unknown>];
  /** All detail variants. */
  details: () => readonly [TResource, "detail"];
  /** One record. */
  detail: (
    id: string | number,
  ) => readonly [TResource, "detail", string | number];
}

/**
 * Builds the key factory for one resource.
 *
 * ```ts
 * export const grantKeys = createQueryKeys("grants");
 *
 * useQuery({ queryKey: grantKeys.list({ page }), queryFn: () => grantApi.list({ page }) });
 * queryClient.invalidateQueries({ queryKey: grantKeys.lists() });
 * ```
 */
export function createQueryKeys<TResource extends string>(
  resource: TResource,
): QueryKeys<TResource> {
  const all = [resource] as const;

  return {
    all,
    lists: () => [resource, "list"] as const,
    list: (params = {}) => [resource, "list", params] as const,
    details: () => [resource, "detail"] as const,
    detail: (id) => [resource, "detail", id] as const,
  };
}
