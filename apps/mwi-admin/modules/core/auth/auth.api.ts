import {
  changePasswordFixture,
  disableMfaFixture,
  enrollMfaFixture,
  meFixture,
  refreshFixture,
  revokeSessionsFixture,
  sessionsFixture,
  signInFixture,
  verifyMfaFixture,
} from "./auth.fixtures";
import type {
  MfaDisableValues,
  MfaEnrollment,
  PasswordChangeValues,
  RevokeRequest,
  RevokeResult,
  Session,
  SignInResult,
  SignInValues,
  User,
} from "./auth.types";

/**
 * The auth module's API layer — and its integration seam.
 *
 * These are the real functions the hooks call; **only their bodies are
 * stubbed.** Nothing above this file knows the data is fabricated. No mock
 * server, no artificial latency — a fake delay would make a pending state look
 * better than it will behave against a real network.
 *
 * ## Going live (Phase 10)
 *
 * Swap each body for the `api` call in its docblock, then **delete
 * `auth.fixtures.ts` and the demo-credential line from the sign-in footer in
 * the same commit.** A posted credential outliving the fixture is the failure
 * this note exists to prevent.
 *
 * ## Two things this layer owns, so no screen has to
 *
 * **The duplicated flags.** `login` returns `must_change_password` and
 * `mfa_enrollment_required` at the top level *and* inside `user`, and §4 says
 * they always agree. The top-level pair is dropped here so the app has one copy
 * and no screen can branch on a stale one.
 *
 * **The field-name split.** The authenticator code is `otp_code` at `login` and
 * **`code`** at `mfa/verify` / `mfa/disable` — §3 calls that "by design". The
 * mapping lives here; a form field is named once.
 */

/**
 * `POST /auth/login/`
 *
 * ```ts
 * export async function signIn(values: SignInValues, device: DeviceIdentity) {
 *   const { data } = await api.post("/auth/login/", {
 *     username: values.username,
 *     password: values.password,
 *     device_id: device.id,
 *     device_name: device.name,
 *     // Omitted entirely when empty: an empty string is not "no code", and the
 *     // server would try to verify it.
 *     ...(values.otpCode ? { otp_code: values.otpCode } : {}),
 *   });
 *   return { accessToken: data.access, refreshToken: data.refresh, user: data.user };
 * }
 * ```
 *
 * **Never surface the server's reason for a refusal.** A wrong password, an
 * unknown username, a blocked account and a lockout all return the same
 * `AUTH_CREDENTIALS_INVALID`, and the screen must not distinguish them either —
 * doing so is a free account-enumeration oracle. Let it throw, and let the
 * screen show `SIGN_IN_REFUSAL`.
 *
 * The two codes that **must** be distinguished are `AUTH_MFA_REQUIRED` (reveal
 * the code field) and `AUTH_DEVICE_LIMIT_REACHED` (a different problem with a
 * different fix). Neither says anything about whether the account exists — the
 * password was already correct.
 */
export async function signIn(
  values: SignInValues,
  device: DeviceIdentity,
): Promise<SignInResult> {
  return signInFixture(values, device);
}

/** What `login` needs about this browser. See `auth.storage.ts`. */
export interface DeviceIdentity {
  id: string;
  name: string;
}

/**
 * `POST /auth/refresh/` — also the **boot-time session restore**.
 *
 * ```ts
 * export async function refreshSession(): Promise<SignInResult | null> {
 *   try {
 *     // Body is empty in production: the HttpOnly cookie carries the credential
 *     // and `withCredentials` on the client sends it. In development the
 *     // api-client's own interceptor supplies `refresh` from the store.
 *     const { data } = await api.post("/auth/refresh/", {});
 *     const me = await fetchMe();
 *     return { accessToken: data.access, refreshToken: data.refresh, user: me };
 *   } catch {
 *     // No cookie, an expired credential, or a revoked family. All of them mean
 *     // the same thing here: there is no session to restore.
 *     return null;
 *   }
 * }
 * ```
 *
 * **It returns `null` rather than throwing**, because "nobody is signed in" is
 * an ordinary boot outcome and not an error. The gate branches on the answer.
 *
 * **It needs a second call.** `refresh` returns only `{ access,
 * must_change_password }` — no `user` — so the restore fetches `me` to learn
 * who was signed in and which forced gate applies. Two round trips on boot is
 * the cost of not storing anything in JavaScript.
 */
export async function refreshSession(): Promise<SignInResult | null> {
  return refreshFixture();
}

/**
 * `GET /auth/me/`
 *
 * ```ts
 * export async function fetchMe(): Promise<User> {
 *   const { data } = await api.get<User>("/auth/me/");
 *   return data;
 * }
 * ```
 */
export async function fetchMe(): Promise<User> {
  return meFixture();
}

/**
 * `POST /auth/logout/`
 *
 * ```ts
 * export async function signOut(): Promise<void> {
 *   await api.post("/auth/logout/");
 * }
 * ```
 *
 * The caller clears the local session **whether or not this succeeds**. A failed
 * logout that leaves somebody apparently signed in is the worse of the two
 * failures.
 */
export async function signOut(): Promise<void> {
  return undefined;
}

/**
 * `POST /auth/password/change/`
 *
 * ```ts
 * export async function changePassword(values: PasswordChangeValues) {
 *   await api.post("/auth/password/change/", {
 *     current_password: values.current_password,
 *     new_password: values.new_password,
 *     // `confirm_password` is client-only — see auth.schema.ts.
 *   });
 * }
 * ```
 *
 * > **A 200 revokes every session, including the current one** (§7), and clears
 * > the refresh cookie. Treat success as *"now redirect to sign-in"* — never as
 * > *"continue into the app"*. Permitted while `must_change_password` is true;
 * > that is how the flag is cleared.
 *
 * On `AUTH_PASSWORD_WEAK` the offending messages are in
 * `error.details.new_password`. **Render them verbatim** — they are Django
 * validator strings and the contract does not enumerate them.
 */
export async function changePassword(
  values: PasswordChangeValues,
): Promise<void> {
  return changePasswordFixture(values);
}

/**
 * `POST /auth/mfa/enroll/`
 *
 * ```ts
 * export async function enrollMfa(): Promise<MfaEnrollment> {
 *   const { data } = await api.post<MfaEnrollment>("/auth/mfa/enroll/");
 *   return data;
 * }
 * ```
 *
 * **Returns the secret once and never again.** Re-enrolling generates a new one
 * and invalidates any pending enrollment — so the screen must render both the QR
 * *and* the plain secret while it has them. Returns 200, not 201.
 */
export async function enrollMfa(): Promise<MfaEnrollment> {
  return enrollMfaFixture();
}

/**
 * `POST /auth/mfa/verify/` — the field is **`code`**, not `otp_code`.
 *
 * ```ts
 * export async function verifyMfa(code: string): Promise<void> {
 *   await api.post("/auth/mfa/verify/", { code });
 * }
 * ```
 *
 * **Does not revoke the current session** (§7), unlike `disable` and
 * `password/change`. So enrollment lands the person *in* the app rather than
 * back at the door — which is what makes the forced-enrollment gate bearable.
 */
export async function verifyMfa(code: string): Promise<void> {
  return verifyMfaFixture(code);
}

/**
 * `POST /auth/mfa/disable/`
 *
 * ```ts
 * export async function disableMfa(values: MfaDisableValues): Promise<void> {
 *   await api.post("/auth/mfa/disable/", {
 *     current_password: values.current_password,
 *     code: values.code,
 *   });
 * }
 * ```
 *
 * **Revokes every session** and is **refused for a superadmin**
 * (`AUTH_MFA_MANDATORY`, 403) — for that tier the control is not rendered at
 * all, so this should be unreachable there.
 */
export async function disableMfa(values: MfaDisableValues): Promise<void> {
  return disableMfaFixture(values);
}

/**
 * `GET /auth/sessions/`
 *
 * ```ts
 * export async function fetchSessions(): Promise<Session[]> {
 *   const { data } = await api.get<Session[]>("/auth/sessions/");
 *   return data;
 * }
 * ```
 *
 * **Unpaginated, and active sessions only** — a bare array with `meta: {}`. At
 * most three rows, so there is nothing to page.
 */
export async function fetchSessions(): Promise<Session[]> {
  return sessionsFixture();
}

/**
 * `POST /auth/sessions/revoke/`
 *
 * ```ts
 * export async function revokeSessions(body: RevokeRequest): Promise<RevokeResult> {
 *   const { data } = await api.post<RevokeResult>("/auth/sessions/revoke/", body);
 *   return data;
 * }
 * ```
 *
 * Three modes — see `RevokeRequest`. A revoke that includes the current session
 * ends it, and the caller must then sign out locally and redirect.
 */
export async function revokeSessions(
  body: RevokeRequest,
): Promise<RevokeResult> {
  return revokeSessionsFixture(body);
}
