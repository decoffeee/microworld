import {
  meFixture,
  providerSignInFixture,
  resetRequestFixture,
  signInFixture,
} from "./auth.fixtures";
import type {
  AuthProvider,
  ForgotPasswordValues,
  SessionUser,
  SignInResult,
  SignInValues,
} from "./auth.types";

/**
 * The auth module's API layer — and its integration seam.
 *
 * These are the real functions the hooks call; only their bodies are stubbed.
 * Nothing above this file knows the data is fabricated. No mock server, no
 * artificial latency.
 *
 * ## Going live
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function signIn(values: SignInValues): Promise<SignInResult> {
 *   const { data } = await api.post("/auth/login/", {
 *     username: values.username,
 *     password: values.password,
 *   });
 *   return {
 *     accessToken: data.access,
 *     refreshToken: data.refresh,
 *     user: data.user,
 *   };
 * }
 * ```
 *
 * Then delete `auth.fixtures.ts` and the demo-credential note on the screen.
 *
 * **Never surface the server's reason for a refusal.** A real API distinguishes
 * a wrong password from a locked account; this screen must not. Let it throw,
 * and let the screen show `SIGN_IN_REFUSAL`.
 */

/** `POST /auth/login/` */
export async function signIn(values: SignInValues): Promise<SignInResult> {
  return signInFixture(values);
}

/**
 * `POST /auth/oauth/<provider>/`
 *
 * The seam, not the flow. A real implementation has a browser round-trip in
 * front of this call — a redirect or a popup to the provider, which comes back
 * with an authorization code — and only then posts that code here for the
 * session it exchanges into.
 *
 * ```ts
 * export async function signInWithProvider(
 *   provider: AuthProvider,
 * ): Promise<SignInResult> {
 *   const code = await openProviderPopup(provider); // rejects if dismissed
 *   const { data } = await api.post(`/auth/oauth/${provider}/`, { code });
 *   return { accessToken: data.access, refreshToken: data.refresh, user: data.user };
 * }
 * ```
 *
 * Keep the rejection paths collapsed into one throw when you wire it. A closed
 * popup, a denied consent screen, and "no Mojito account is linked to that
 * address" are three different sentences, and the third is an enumeration oracle
 * for somebody else's directory. The screen shows `PROVIDER_REFUSAL` for all of
 * them.
 */
export async function signInWithProvider(
  provider: AuthProvider,
): Promise<SignInResult> {
  return providerSignInFixture(provider);
}

/**
 * `POST /auth/password-reset/`
 *
 * **Returns nothing, and must succeed for an unknown username.** The endpoint's
 * answer is "the request was accepted", never "that account exists" — the screen
 * shows the same acknowledgement either way. An endpoint that 404s on an unknown
 * username hands an attacker a directory listing with no password required, so
 * if the backend does that, the fix belongs on the backend and not in a `catch`
 * up here.
 *
 * ```ts
 * export async function requestPasswordReset(
 *   values: ForgotPasswordValues,
 * ): Promise<void> {
 *   await api.post("/auth/password-reset/", { username: values.username });
 * }
 * ```
 */
export async function requestPasswordReset(
  values: ForgotPasswordValues,
): Promise<void> {
  return resetRequestFixture(values);
}

/** `GET /auth/me/` */
export async function fetchMe(): Promise<SessionUser> {
  return meFixture();
}

/** `POST /auth/logout/` */
export async function signOut(): Promise<void> {
  return undefined;
}
