/**
 * Data layer primitives — the resource API factory, query-key factory, and the
 * mutation-with-notification hook. Reach for these before hand-rolling a fetch,
 * a query key, or a useMutation + notification + invalidate trio.
 */
export { createQueryKeys, type QueryKeys } from "./queryKeys.js";
export {
  createResourceApi,
  type ListParams,
  type ListResult,
  type ResourceApi,
  type ResourceApiConfig,
} from "./resourceApi.js";
export {
  useAppMutation,
  configureAppMutations,
  type AppMutationOptions,
  type AppMutationSetup,
} from "./useAppMutation.js";
