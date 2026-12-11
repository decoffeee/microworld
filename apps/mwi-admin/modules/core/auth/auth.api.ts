import { api } from "@/lib/api";

import type {
  BackupCodes,
  BackupCodesRegenerateValues,
  BackupCodesStatus,
  MfaDisableValues,
  MfaEnrollment,
  ProfileValues,
  PasswordChangeValues,
  RevokeRequest,
  RevokeResult,
  Session,
  SignInResult,
  SignInValues,
  User,
} from "./auth.types";

/**
 * The auth module's API layer.
 *
 * These are the real functions the hooks call, and they now talk to the real
 * `authenticate` backend through `@/lib/api`. No mock server, no artificial
 * latency — a fake delay would make a pending state look better than it will
 * behave against a real network.
 *
 * **Trailing slashes are mandatory.** Django redirects a path without one, and
 * a redirect drops the method on a POST — see `/auth/refresh/` below.
 *
 * `auth.fixtures.ts` is gone, and so is the demo-credential line the sign-in
 * footer used to carry — **the two had to go together**, because a posted
 * credential outliving the fixture that honoured it is the failure that
 * pairing existed to prevent.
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
 * `POST /auth/login/`'s wire shape.
 *
 * The two top-level flags are in the contract and are deliberately **not**
 * read: they always equal the same fields on `user` (§4), and `SignInResult`
 * keeps only the one copy.
 */
interface LoginResponse {
  access: string;
  refresh?: string;
  must_change_password: boolean;
  mfa_enrollment_required: boolean;
  user: User;
}

/** `POST /auth/refresh/`'s wire shape — **no `user`**, which is why the boot restore needs a second call. */
interface RefreshResponse {
  access: string;
  refresh?: string;
  must_change_password: boolean;
}

/**
 * `POST /auth/login/`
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
 * password was already correct. Both are protocol steps rather than failures,
 * so nothing here catches or rewrites them: they propagate to the caller
 * unchanged.
 */
export async function signIn(
  values: SignInValues,
  device: DeviceIdentity,
): Promise<SignInResult> {
  const { data } = await api.post<LoginResponse>("/auth/login/", {
    username: values.username,
    password: values.password,
    device_id: device.id,
    device_name: device.name,
    // Omitted entirely when empty: an empty string is not "no code", and the
    // server would try to verify it. A backup code goes instead of the
    // authenticator code, never beside it.
    ...(values.backupCode
      ? { backup_code: values.backupCode }
      : values.otpCode
        ? { otp_code: values.otpCode }
        : {}),
  });

  return {
    accessToken: data.access,
    refreshToken: data.refresh,
    user: data.user,
  };
}

/** What `login` needs about this browser. See `auth.storage.ts`. */
export interface DeviceIdentity {
  id: string;
  name: string;
}

/**
 * `POST /auth/refresh/` — also the **boot-time session restore**.
 *
 * **It returns `null` rather than throwing**, because "nobody is signed in" is
 * an ordinary boot outcome and not an error. The gate branches on the answer;
 * a throw here would hang the app on its loading splash.
 *
 * **It needs a second call.** `refresh` returns only `{ access,
 * must_change_password }` — no `user` — so the restore fetches `me` to learn
 * who was signed in and which forced gate applies. Two round trips on boot is
 * the cost of not storing anything in JavaScript.
 */
export async function refreshSession(): Promise<SignInResult | null> {
  try {
    // Body is empty in production: the HttpOnly cookie carries the credential
    // and `withCredentials` on the client sends it. In development the
    // api-client's own interceptor supplies `refresh` from the store.
    const { data } = await api.post<RefreshResponse>("/auth/refresh/", {});
    // The new token is not in the store yet — the caller writes token and user
    // in one `set` — so the request interceptor has nothing to attach. Without
    // this header `me` 401s and every restore fails.
    const { data: me } = await api.get<User>("/auth/me/", {
      headers: { Authorization: `Bearer ${data.access}` },
    });
    return { accessToken: data.access, refreshToken: data.refresh, user: me };
  } catch {
    // No cookie, an expired credential, or a revoked family. All of them mean
    // the same thing here: there is no session to restore.
    return null;
  }
}

/** `GET /auth/me/` */
export async function fetchMe(): Promise<User> {
  const { data } = await api.get<User>("/auth/me/");
  return data;
}

/**
 * `POST /auth/logout/`
 *
 * The caller clears the local session **whether or not this succeeds**. A failed
 * logout that leaves somebody apparently signed in is the worse of the two
 * failures.
 */
export async function signOut(): Promise<void> {
  await api.post("/auth/logout/");
}

/**
 * `POST /auth/password/change/`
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
  await api.post("/auth/password/change/", {
    current_password: values.current_password,
    new_password: values.new_password,
    // `confirm_password` is client-only — see auth.schema.ts.
  });
}

/**
 * `POST /auth/mfa/enroll/`
 *
 * **Returns the secret once and never again.** Re-enrolling generates a new one
 * and invalidates any pending enrollment — so the screen must render both the QR
 * *and* the plain secret while it has them. Returns 200, not 201.
 *
 * **Needs the password** (1.7.0) — so it can no longer fire on mount; a wrong
 * one is `AUTH_PASSWORD_INCORRECT` and creates no pending device.
 */
export async function enrollMfa(
  currentPassword: string,
): Promise<MfaEnrollment> {
  const { data } = await api.post<MfaEnrollment>("/auth/mfa/enroll/", {
    current_password: currentPassword,
  });
  return data;
}

/**
 * Confirms the pending authenticator. Returns the **ten backup codes, once**,
 * and signs out every other session (1.7.0).
 */
export async function verifyMfa(code: string): Promise<BackupCodes> {
  const { data } = await api.post<BackupCodes>("/auth/mfa/verify/", { code });
  return data;
}

export async function disableMfa(values: MfaDisableValues): Promise<void> {
  await api.post("/auth/mfa/disable/", {
    current_password: values.current_password,
    code: values.code,
  });
}

/**
 * `GET /auth/sessions/`
 *
 * **Unpaginated, and active sessions only** — a bare array with `meta: {}`. At
 * most three rows, so there is nothing to page.
 */
export async function fetchSessions(): Promise<Session[]> {
  const { data } = await api.get<Session[]>("/auth/sessions/");
  return data;
}

/**
 * `POST /auth/sessions/revoke/`
 *
 * Three modes — see `RevokeRequest`. A revoke that includes the current session
 * ends it, and the caller must then sign out locally and redirect.
 */
export async function revokeSessions(
  body: RevokeRequest,
): Promise<RevokeResult> {
  const { data } = await api.post<RevokeResult>("/auth/sessions/revoke/", body);
  return data;
}

// ─── Backup codes (1.6.0) ────────────────────────────────────────────────────

export async function fetchBackupCodesStatus(): Promise<BackupCodesStatus> {
  const { data } = await api.get<BackupCodesStatus>("/auth/mfa/backup-codes/");
  return data;
}

/** A new set of ten. Needs a live authenticator code — a backup code is refused. */
export async function regenerateBackupCodes(
  values: BackupCodesRegenerateValues,
): Promise<BackupCodes> {
  const { data } = await api.post<BackupCodes>("/auth/mfa/backup-codes/", {
    current_password: values.current_password,
    code: values.code,
  });
  return data;
}

// ─── Own profile (1.5.0) ─────────────────────────────────────────────────────

/** `PATCH me` — name and phone only; no password is needed without `email`. */
export async function updateMe(values: ProfileValues): Promise<User> {
  const { data } = await api.patch<User>("/auth/me/", {
    display_name: values.display_name,
    full_name: values.full_name,
    phone: values.phone,
  });
  return data;
}

// ─── Forgot password (1.6.0, public) ─────────────────────────────────────────

/** Always 202 with the same answer — it never says whether the account exists. */
export async function requestPasswordReset(identifier: string): Promise<void> {
  await api.post("/auth/password/reset/", { identifier });
}

/** Sets the password and signs out every device. The token is single-use. */
export async function confirmPasswordReset(
  token: string,
  newPassword: string,
): Promise<void> {
  await api.post("/auth/password/reset/confirm/", {
    token,
    new_password: newPassword,
  });
}
