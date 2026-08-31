/**
 * @peppermint/api-client — the HTTP client factory.
 *
 * Apps call `configureApiClient` once in `src/lib/api.ts` and export the result.
 * Nothing else in an app should import from this package directly.
 */

export { configureApiClient } from "./client.js";
export { isApiError, getApiErrorStatus, getApiErrorMessage } from "./errors.js";
export type {
  ApiClient,
  ApiClientConfig,
  ApiEnvelope,
  ApiMeta,
  ApiResponse,
  AuthTokens,
} from "./types.js";
