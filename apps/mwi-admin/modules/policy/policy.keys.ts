import { createQueryKeys } from "@peppermint/admin";

/**
 * One key factory per sub-resource — array form only, so `.lists()` /
 * `.details()` invalidate every variant regardless of params
 * (`taxonomy.keys.ts` carries the fuller version of this note).
 *
 * Six factories, matching the six read shapes this module renders (the apps
 * list, the app detail drawer, the tree, and the three endpoint sub-resources)
 * — everything here is a `useQuery`, never a mutation, so there is nothing to
 * invalidate against. The factories exist for cache **identity**, not
 * invalidation.
 */
export const policyAppKeys = createQueryKeys("policy-apps");
export const policyTreeKeys = createQueryKeys("policy-tree");
export const policyEndpointKeys = createQueryKeys("policy-endpoints");
export const policyDependencyKeys = createQueryKeys("policy-dependencies");
export const policyVersionKeys = createQueryKeys("policy-versions");
export const policyChangelogKeys = createQueryKeys("policy-changelog");
