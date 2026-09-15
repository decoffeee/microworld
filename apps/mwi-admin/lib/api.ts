import { configureApiClient, getApiErrorMessage } from "@peppermint/api-client";
import { configureAppMutations } from "@peppermint/admin";

import { authTokens, useAuthStore } from "@/stores/authStore";

// Re-exported so a module can render a query's failure with the same message
// the mutation defaults below use, without importing the package directly —
// the ESLint rule that keeps `@peppermint/api-client` out of components holds.
export { getApiErrorMessage };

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
 * Nothing calls it yet: every module is fixtures-backed until the Phase 10
 * cutover (`.todo/implementation-admin.md`). It is configured at boot
 * regardless, so swapping a stubbed `*.api.ts` body for a real request is a
 * one-line change rather than a wiring exercise.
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

/**
 * Mutation defaults for the whole app, registered once at import time.
 *
 * `AppProviders` imports this module for exactly this side effect, so the
 * defaults are in place before any module can fire a mutation.
 *
 * ## This is a fallback, not the error handler
 *
 * `core-INTEGRATION.md` §3, verbatim:
 *
 * > **An app may replace a global code with its own — do not write a single
 * > global handler and assume it fires.** Check each app's `INTEGRATION.md` §3
 * > for the codes it actually emits, and branch on `error.code` **per app**
 * > rather than globally.
 *
 * The contract makes good on that warning. `authenticate` returns 403 as
 * `AUTH_INVALID_AUTHORITY` and `AUTH_MFA_MANDATORY` rather than as a bare
 * `PERMISSION_DENIED`, and it answers an out-of-authority *target* with a 404
 * `AUTH_USER_NOT_FOUND` rather than a 403. `inventory` splits its own codes
 * across 400 and 409 by meaning. `audit` has its own
 * `AUDIT_EVENT_NOT_FOUND`. The same status means different things per app, and
 * the same failure carries a different code per app.
 *
 * So what is registered here is only the **last resort**: a readable sentence
 * for a rejection no screen claimed. Everything that matters — an inline field
 * error, a blocking dialog naming what still references a record, a deep link
 * to the tab that blocked a publish — is passed as `errorMessage` at the call
 * site, or handled in the mutation's own `onError`, by code, by the module that
 * knows what the code means.
 *
 * Each domain's codes are tabulated in its digest under **Error codes**
 * (`docs/api-contracts/<domain>.md`).
 *
 * `getApiErrorMessage` resolves the envelope's `error.message`, which
 * `core-INTEGRATION.md` §3 calls *"informative, never contractual"*. Fine for a
 * fallback; never the basis of a branch.
 */
configureAppMutations({
  getErrorMessage: (error) => getApiErrorMessage(error),
  errorTitle: "Couldn't complete that",
  successTitle: "Done",
});
