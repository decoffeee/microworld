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
 * Nothing calls it yet: sign-in is fixture-backed while there is no backend
 * (see `modules/core/auth/auth.api.ts`). It is configured at boot regardless,
 * so that swapping a fixture body for a real request is a one-line change
 * rather than a wiring exercise.
 *
 * `onAuthFailure` clears the store and sends the user to sign-in. It fires only
 * when the failure is unrecoverable: no refresh token, the refresh itself
 * failed, or a retried request came back 401 again.
 */
export const api = configureApiClient({
  baseURL,
  refreshEndpoint: "/auth/refresh/",
  getAccessToken: authTokens.getAccess,
  getRefreshToken: authTokens.getRefresh,
  onTokensRefreshed: (tokens) => useAuthStore.getState().setTokens(tokens),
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
 */
configureAppMutations({
  getErrorMessage: (error) => getApiErrorMessage(error),
  errorTitle: "Couldn't complete that",
  successTitle: "Done",
});
