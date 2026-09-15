import { configureApiClient, getApiErrorMessage } from "@peppermint/api-client";

import { authTokens, useAuthStore } from "@/stores/authStore";

// Re-exported so a module can render a query's failure with the same message
// the mutation defaults below use, without importing the package directly —
// the ESLint rule that keeps `@peppermint/api-client` out of components holds.
export { getApiErrorMessage };

/**
 * The unwrapped response shape, re-exported for the same reason.
 *
 * Every paginated `*.api.ts` needs it to read `meta.count` off a list response,
 * and `no-restricted-imports` bans `@peppermint/api-client` across
 * `modules/**` — the base rule, so `import type` is banned too. Re-exporting
 * here is the pattern the rule's own message prescribes ("import … from
 * @/lib/api"), and it keeps the one place that knows about the package the one
 * place that names it.
 */
export type { ApiResponse } from "@peppermint/api-client";

const baseURL = process.env.NEXT_PUBLIC_API_URL;

if (!baseURL) {
  // Fail loudly at boot rather than sending every request to a relative path
  // and getting 404s from Next itself.
  throw new Error(
    "NEXT_PUBLIC_API_URL is not set. Copy .env.example to .env.local and set it.",
  );
}

/**
 * The app's single Axios instance.
 *
 * Import this — never `@peppermint/api-client` — from anywhere else in the app.
 * The base URL, the `{ success, data, meta }` envelope unwrap, and the
 * single-flight 401 refresh all live in this one call; importing the package
 * directly bypasses every one of them. The app's ESLint config enforces it.
 *
 * ## This module must stay server-safe
 *
 * Since the cutover, **every `*.api.ts` imports `api` from here**, and several
 * module barrels re-export those functions for the dashboard — so Next now
 * evaluates this file in the *server* graph while collecting page data. That
 * makes it a hard rule: nothing at module scope here may touch a `"use client"`
 * export. `configureAppMutations` did, and moved to `app-providers.tsx`, which
 * is the client boundary; the build failed with *"Attempted to call
 * configureAppMutations() from the server"* until it did.
 *
 * `configureApiClient` below is safe — it builds an Axios instance and touches
 * no React.
 *
 * **Every module calls it.** The Phase 10 cutover replaced all 98 stubbed
 * `*.api.ts` bodies with real requests and deleted every `*.fixtures.ts` —
 * with one exception, recorded in `catalogue/stock/stock.api.ts`:
 * `getVariantSummary` has no endpoint in the contract (open question 43) and
 * is still fixture-backed.
 *
 * ## `baseURL` carries the `/v1`
 *
 * `NEXT_PUBLIC_API_URL` is `…/api/v1`, so a module writes `/auth/login/` and
 * not `/api/v1/auth/login/`. Every path in the contract is relative to that
 * prefix, and the prefix is a deployment fact (a v2 would be a different value,
 * not a different call site).
 *
 * ## The refresh flow, and the two transports it has to survive
 *
 * `refreshEndpoint: "/auth/refresh/"` — the trailing slash matters; Django
 * redirects without it.
 *
 * **The refresh credential is opaque and not a JWT** (`authenticate` §3), and it
 * arrives two different ways:
 *
 * - **development** — in the response body as `data.refresh`, which is what
 *   `getRefreshToken` reads out of the store.
 * - **production** — a `Secure; HttpOnly; SameSite` cookie (`microworld_refresh`,
 *   path `/api/v1/auth/`), **never readable by JavaScript**, sent back
 *   automatically by the browser.
 *
 * So in production `getRefreshToken()` returns `null` and there is nothing in the
 * body to send — the cookie does the work. `withCredentials: true` is what makes
 * the browser attach it on a cross-origin call, and it is the difference between
 * refresh working in production and every session ending after 15 minutes.
 * `authStore.setTokens` already treats an absent `refresh` as "the old one
 * stays valid", which is the same code path both transports need.
 *
 * **Exact production behaviour is open question 33** — confirm it before the
 * cutover rather than after.
 *
 * ## Why nothing here decodes a token
 *
 * Access tokens are **session-bound**: the server re-validates the underlying
 * session row on every request, so a block, a logout, a password change or an
 * MFA change revokes access *immediately*, regardless of what the token's `exp`
 * says. A client that scheduled a refresh off `exp` would hold a token it
 * believes is live and the server has already rejected.
 *
 * **The only authority is a 401.** That is also why a single-flight refresh is
 * the right shape: several queries failing at once share one refresh instead of
 * racing to rotate a credential that has reuse detection on it — replaying a
 * retired refresh token revokes the whole device family (`AUTH_REFRESH_REUSED`).
 */
export const api = configureApiClient({
  baseURL,
  refreshEndpoint: "/auth/refresh/",
  getAccessToken: authTokens.getAccess,
  getRefreshToken: authTokens.getRefresh,
  onTokensRefreshed: (tokens) => useAuthStore.getState().setTokens(tokens),
  // Required for the production HttpOnly refresh cookie to be sent on a
  // cross-origin request. Harmless in development, where the credential is in
  // the body instead.
  withCredentials: true,
  onAuthFailure: () => {
    useAuthStore.getState().signOut();
    if (typeof window !== "undefined") {
      // The lint rule wants a router push. There is no router here — this runs
      // inside an Axios interceptor, outside React entirely — and a hard
      // navigation is the behaviour we want anyway: an ended session should
      // tear down every cached query and every piece of component state, not
      // soft-navigate with them intact.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/sign-in";
    }
  },
});
