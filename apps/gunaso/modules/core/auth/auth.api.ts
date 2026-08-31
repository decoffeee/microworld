import {
  changePasswordFixture,
  listSessionsFixture,
  meFixture,
  signInFixture,
} from "./auth.fixtures";
import type {
  AccountSession,
  PasswordChangeValues,
  SessionUser,
  SignInResult,
  SignInValues,
} from "./auth.types";

/**
 * The auth module's API layer — and its integration seam.
 *
 * These are the real functions the hooks call; only their bodies are stubbed.
 * Nothing above this file knows the data is fabricated. No mock server, no
 * artificial latency — a fake delay would make the pending states look better
 * than they will behave.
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
 *     user: toSessionUser(data.user),
 *   };
 * }
 * ```
 *
 * Then delete `auth.fixtures.ts`.
 *
 * **Two things to keep when you swap the bodies.**
 *
 * 1. `refresh` is only in the response body on development (non-cookie)
 *    transport. In production the backend sets an HttpOnly cookie and the body
 *    has no refresh token at all — at which point `getRefreshToken` in
 *    `lib/api.ts` returns `null` and the browser carries it instead. Do not
 *    "fix" a missing `refresh` by failing the sign-in.
 * 2. **Never surface the server's reason for a refusal.** The API distinguishes
 *    a wrong password from a locked account; this screen must not. Catch
 *    everything and show `SIGN_IN_REFUSAL`.
 */

/** `POST /auth/login/` */
export async function signIn(values: SignInValues): Promise<SignInResult> {
  return signInFixture(values);
}

/**
 * `POST /auth/password/change/`
 *
 * Ends every other session server-side. Throttled to 5/hour — a 429 here is a
 * real answer, not a transient failure, and must not be auto-retried.
 */
export async function changePassword(
  values: PasswordChangeValues,
): Promise<SessionUser> {
  return changePasswordFixture(values).user;
}

/** `GET /auth/me/` */
export async function fetchMe(): Promise<SessionUser> {
  return meFixture();
}

/** `GET /auth/sessions/` — this account's own sessions only. */
export async function fetchSessions(): Promise<AccountSession[]> {
  return listSessionsFixture();
}

/**
 * `DELETE /auth/sessions/{id}/`
 *
 * Ends one other session. There is deliberately no "sign out everywhere"
 * endpoint — changing the password is the only act that does that, and offering
 * a button that quietly means "change your password" would be a lie.
 */
export async function revokeSession(sessionId: string): Promise<void> {
  void sessionId;
}

/** `POST /auth/logout/` */
export async function signOut(): Promise<void> {
  return undefined;
}
