/**
 * The `authenticate` domain, typed from `docs/api-contracts/authenticate.md` §4
 * — which is itself `authenticate/INTEGRATION.md` §4, the only authority on a
 * payload shape. **Nothing here is typed from `openapi.json`**, whose bodies are
 * generic by design.
 */

/**
 * The authority tier a staff account carries.
 *
 * Two values, and **`superadmin` is not a superset of `admin`**
 * (`core-INTEGRATION.md` §10). The owner holds superadmin and manages accounts;
 * an admin runs the store and manages no one. `lib/superadmin.ts` is the only
 * place that compares them, and there is deliberately no `hasAtLeast`.
 *
 * A third tier, `staff`, was removed from the backend on 2026-08-18. It is not
 * in this union because no account can carry it — but historical `audit` rows
 * still do, which is why that domain's actor enum keeps it.
 *
 * `authenticate` §9 asks that an unknown value be treated defensively if the
 * enum is later extended: render it as itself rather than mapping it to `admin`.
 */
export type AuthorityType = "superadmin" | "admin";

/**
 * The signed-in user.
 *
 * **`login` and `me` return the identical object** (§4), which is why the store
 * can hold the one from sign-in and the `me` query only fires when it is empty.
 */
export interface User {
  id: string;
  username: string;
  authority_type: AuthorityType;
  display_name: string;
  /** Distinct from `display_name`. Both free text; neither derives from the other. */
  full_name: string;
  email: string;
  /** True once proven by a link. Only a verified address gets security mail or can reset. */
  email_verified: boolean;
  /** A proposed new address awaiting its link, or `""`. */
  pending_email: string;
  /** Empty string, not null, when unset. */
  phone: string;
  is_active: boolean;
  /** `true` on a freshly provisioned or reset account, until the first change. */
  must_change_password: boolean;
  /** `true` once a TOTP device is confirmed. */
  mfa_enabled: boolean;
  /** `true` for a superadmin who has not yet enrolled. Mandatory for that tier. */
  mfa_enrollment_required: boolean;
  /** `null` before the first login. */
  last_login: string | null;
  created_at: string;
}

/**
 * The session the app holds, mapped from the login response.
 *
 * Not the wire shape: `login` returns `{ access, refresh?, must_change_password,
 * mfa_enrollment_required, user }` and the two flags **always equal the user's
 * own fields** (§4). So the API layer drops the duplicates and the app reads
 * them from `user` — one copy, and no screen can branch on a stale one.
 */
export interface SignInResult {
  accessToken: string;
  /**
   * **Development only.** In production the refresh credential is a
   * `Secure; HttpOnly; SameSite` cookie (`microworld_refresh`, path
   * `/api/v1/auth/`) that JavaScript cannot read, and it is absent from the
   * body. Both transports have to work.
   */
  refreshToken?: string;
  user: User;
}

/** `POST /auth/mfa/enroll/`. Returned **once** — never again. */
export interface MfaEnrollment {
  /** base32, for manual entry into an authenticator. */
  secret: string;
  /**
   * `otpauth://totp/<issuer>:<username>?secret=…&issuer=…&algorithm=SHA1&digits=6&period=30`
   *
   * Rendered as a QR code. The parameters are the standard TOTP defaults, so no
   * authenticator needs configuring.
   */
  otpauth_url: string;
}

/**
 * One device session.
 *
 * > **`is_active`, `revoked_reason` and `revoked_at` are constants in every
 * > response this app can see.** §3: both session lists return **active
 * > sessions only**. So `is_active` is always `true`, `revoked_reason` always
 * > `""`, and `revoked_at` always `null` — the model documents nine revoke
 * > reasons and no endpoint ever returns one.
 * >
 * > They are typed because they are in the contract, and they are **not
 * > rendered**: a column of one value implies a history that is not there. See
 * > open question 36.
 */
export interface Session {
  id: string;
  /** The client-generated string this browser persists. See `auth.storage.ts`. */
  device_id: string;
  device_name: string;
  ip_address: string | null;
  user_agent: string;
  is_active: boolean;
  revoked_reason: SessionRevokedReason | "";
  revoked_at: string | null;
  last_used_at: string;
  idle_expires_at: string;
  expires_at: string;
  created_at: string;
}

/** Nine reasons, none of them reachable today — see the note on `Session`. */
export type SessionRevokedReason =
  | "logout"
  | "password_change"
  | "replaced_same_device"
  | "rotated"
  | "rotated_reuse"
  | "device_limit"
  | "blocked"
  | "admin_revoked"
  | "mfa_change";

/** `GET /auth/users/<id>/events/` — append-only, and never contains secrets. */
export interface AuthEvent {
  id: string;
  event_type: AuthEventType;
  /** `null` for a system actor. */
  actor_username: string | null;
  subject_username: string;
  success: boolean;
  reason: string;
  ip_address: string | null;
  device_id: string;
  created_at: string;
}

/** Seventeen values. Rendered on an account's activity tab in Phase 7. */
export type AuthEventType =
  | "superadmin_bootstrap"
  | "login_success"
  | "login_failure"
  | "forced_password_change"
  | "password_change"
  | "logout"
  | "session_refreshed"
  | "session_revoked"
  | "account_created"
  | "account_updated"
  | "account_blocked"
  | "account_restored"
  | "admin_password_reset"
  | "mfa_enabled"
  | "mfa_disabled"
  | "mfa_verification_failure"
  | "mfa_reset"
  | "password_reset_requested"
  | "password_reset"
  | "email_change_requested"
  | "email_verified"
  | "email_change_reverted"
  | "backup_codes_issued"
  | "backup_code_used"
  | "mfa_locked";

/** `POST mfa/verify/` and `POST mfa/backup-codes/` — ten codes, shown once. */
export interface BackupCodes {
  backup_codes: string[];
}

/** `GET mfa/backup-codes/` — `{ remaining: 0 }` without MFA. */
export interface BackupCodesStatus {
  remaining: number;
}

/** `POST /auth/sessions/revoke/` and the admin variant. */
export interface RevokeResult {
  revoked: number;
}

/**
 * What a revoke asks for. **Three modes from one endpoint**, and the plan named
 * only the first:
 *
 * | Body | Effect |
 * | --- | --- |
 * | `{ session_id }` | that one device |
 * | `{ others_only: true }` | every session **except this one** |
 * | `{}` | **all** of them, this one included |
 *
 * `others_only` is the "sign out everywhere else" control, and it is the one a
 * person reaches for after losing a laptop.
 */
export interface RevokeRequest {
  session_id?: string;
  others_only?: boolean;
}

// ─── Form value shapes ───────────────────────────────────────────────────────
//
// Each carries `Record<string, unknown>` because `FormWrapper`'s generic is
// constrained to it. This is the one place the repo's "no index signature on a
// domain type" rule gives way, and it applies to *form values* only — which is
// why `User` and `Session` above are plain interfaces.

export interface SignInValues extends Record<string, unknown> {
  username: string;
  password: string;
  /**
   * Sent as **`otp_code`** at `login`.
   *
   * Empty on the first attempt. §3: *"you may send `otp_code` on the FIRST
   * `login` and succeed in one call"* — so this field is revealed **in place**
   * after `AUTH_MFA_REQUIRED` rather than on a route of its own, and a returning
   * user whose browser autofills a code never sees a second screen.
   *
   * **The field name changes per endpoint**: `otp_code` here, **`code`** at
   * `mfa/verify` and `mfa/disable`. The API layer owns that difference.
   */
  otpCode: string;
  /** `xxxxx-xxxxx`; sent as `backup_code` instead of `otpCode` when chosen. */
  backupCode: string;
}

/** `mfa/enroll/` needs the password first (1.7.0). */
export interface MfaPasswordValues extends Record<string, unknown> {
  current_password: string;
}

/** Regenerate takes the password and a live authenticator code — not a backup code. */
export interface BackupCodesRegenerateValues extends Record<string, unknown> {
  current_password: string;
  code: string;
}

/** `PATCH me` — the three fields `/security` edits. Email is not editable here. */
export interface ProfileValues extends Record<string, unknown> {
  display_name: string;
  full_name: string;
  phone: string;
}

export interface ForgotPasswordValues extends Record<string, unknown> {
  identifier: string;
}

export interface ResetPasswordValues extends Record<string, unknown> {
  new_password: string;
  confirm_password: string;
}

export interface PasswordChangeValues extends Record<string, unknown> {
  current_password: string;
  new_password: string;
  /**
   * Client-only. Never sent — the endpoint takes two fields.
   *
   * It exists because a mistyped new password on a form whose success
   * **revokes every session** locks the person out of the app with a credential
   * they cannot see. The server has no way to catch that; a confirm field is
   * the only place it can be caught.
   */
  confirm_password: string;
}

/** `mfa/verify`. One field, and it is **`code`**, not `otp_code`. */
export interface MfaCodeValues extends Record<string, unknown> {
  code: string;
}

/** `mfa/disable`. Needs the password **and** a current code. */
export interface MfaDisableValues extends Record<string, unknown> {
  current_password: string;
  code: string;
}
