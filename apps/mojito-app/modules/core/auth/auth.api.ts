import { meFixture, signInFixture } from "./auth.fixtures";
import type { SessionUser, SignInResult, SignInValues } from "./auth.types";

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

/** `GET /auth/me/` */
export async function fetchMe(): Promise<SessionUser> {
  return meFixture();
}

/** `POST /auth/logout/` */
export async function signOut(): Promise<void> {
  return undefined;
}
