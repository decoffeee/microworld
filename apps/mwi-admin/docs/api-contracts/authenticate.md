# API Contract — Authenticate

> Synced from: `docs/backend/authenticate/` · backend version **1.7.2**
> (2026-09-27) · synced 2026-12-09 (drift from 1.4.0)
> Global conventions: [`_conventions.md`](./_conventions.md). Read that first.
> Re-sync with `/sync-api mwi-admin authenticate` when the Change History moves
> past 1.7.2.

**Base path:** `/api/v1/auth/` · **29 endpoints** (was 21): session (3), self-service
user (3), MFA (5), recovery and email links (5), own sessions (2), account
management (11, superadmin only).
`authenticate_flows.md` is current again (2026-09-27). Field names here and in
the flow file agree.

## What changed since 1.4.0 (the drift, in one place)

| Ver   | Change                                                                                                                                                                                                                                        | Kind                  |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| 1.4.1 | The refresh cookie contract is stated: `SameSite=Lax`, host-only, `Path=/api/v1/auth/`, CORS allowlist, same-site deployment required                                                                                                         | clarified             |
| 1.5.0 | An admin gets **403 `PERMISSION_DENIED`** on every `users/*` endpoint before any lookup. It used to get 404 `AUTH_USER_NOT_FOUND` on `users/<id>/*`                                                                                           | **changed**           |
| 1.5.0 | **`PATCH /me/`**: anyone edits their own `display_name`, `full_name`, `phone`, and `email` (the email needs `current_password`)                                                                                                               | **added**             |
| 1.5.0 | **`AccountAdmin`** read shape on `users/*` = `User` + `blocked_at`, `blocked_reason`                                                                                                                                                          | **added**             |
| 1.6.0 | Self-service **forgot password**, **email verify / revert**, **resend verification** (5 endpoints, 4 public)                                                                                                                                  | **added**             |
| 1.6.0 | **Backup codes**: `mfa/verify` returns them; `GET`/`POST mfa/backup-codes/`; `login` accepts `backup_code`; `AUTH_MFA_LOCKED` (429)                                                                                                           | **added / changed**   |
| 1.6.0 | `User` gains `email_verified`, `pending_email`. An email set on `PATCH me`, `POST users/` or `PATCH users/<id>/` is **held as pending until its link is opened**. `AUTH_EMAIL_TAKEN` (409)                                                    | **added / changed**   |
| 1.6.0 | `AuthEventType` gains 8 values (25 total)                                                                                                                                                                                                     | **added**             |
| 1.6.1 | Expired sessions no longer hold a device slot or show in either session list. A refused `refresh` revokes its session                                                                                                                         | fixed                 |
| 1.7.0 | **The credential gates are enforced server-side.** `AUTH_PASSWORD_CHANGE_REQUIRED` / `AUTH_MFA_ENROLLMENT_REQUIRED` (403) answer every staff endpoint in every module except an allow-list                                                    | **changed, breaking** |
| 1.7.0 | **`mfa/enroll` requires `current_password`**. `mfa/verify` **signs out every other session**. A shared 10/hour per-user limit applies to password-checking calls. The login lockout is keyed by `(username, ip)` and IP, never username alone | **changed, breaking** |
| 1.7.1 | `sessions/revoke` clears the cookie only when the current session was revoked. `POST users/` refuses a weak `password` with `AUTH_PASSWORD_WEAK`. A device-limit refusal does not spend a backup code                                         | fixed                 |
| 1.7.2 | Internal refactor. No contract change                                                                                                                                                                                                         | none                  |

Nothing was **removed**: every 1.4.0 endpoint and field still exists.

## What this app does and does not do

It **authenticates** and **sizes authority**. It does **not** authorize access to
business resources. Its own account management is a fixed superadmin-only check
(`core.permissions.require_superadmin`), with no permission-key engine.

**There is no registration and no invitation.** Accounts are provisioned
superadmin → admin. The first superadmin comes from
`python manage.py bootstrap_superadmin` (shell access).

**Forgot-password now exists, but only for some accounts.** A link is emailed
only to an **active** account whose `email` is **verified** and that has a
**confirmed authenticator**. Everyone else is still recovered by the
superadmin (`POST /users/<id>/reset-password/`), and a superadmin without
email and MFA is recovered by `reset_superadmin_password` on the server. The
door must offer both paths: the link, and the owner as the fallback.

## Deviations from the global conventions

- **Five 403 codes, not one.** `AUTH_PASSWORD_CHANGE_REQUIRED`,
  `AUTH_MFA_ENROLLMENT_REQUIRED` (the credential gates, any staff endpoint in
  any module), `PERMISSION_DENIED` (an admin on `users/*`),
  `AUTH_INVALID_AUTHORITY`, and `AUTH_MFA_MANDATORY`.
- **For a superadmin, an out-of-tier _target_ returns 404
  `AUTH_USER_NOT_FOUND`**: another superadmin, your own id, or a missing id.
  An admin never reaches this, because the 403 comes first.
- Session revocation and expiry surface as a **401** on the next protected
  call (§3 says `AUTHENTICATION_REQUIRED`; core §3 and the backend code say
  `AUTHENTICATION_FAILED` with `details.reason`. See Gaps).
- **Statuses:** `POST /users/` → **201**; `password/reset/` and
  `me/email/verify/resend/` → **202**; everything else → 200, `mfa/enroll`
  included.
- **Empty `data` is `{}`**, never `null`.
- **`error.details` is `{}` except:** `password/change` and
  `password/reset/confirm/` → `new_password[]`; `POST users/` and
  `users/<id>/reset-password/` → `password[]`; `PATCH me` →
  `current_password[]`; `AUTH_EMAIL_TAKEN` → `email[]`; and the global
  `VALIDATION_ERROR` field map.
- **No list, search, filter or ordering params anywhere in this app.** Events
  are newest-first, and that is fixed.
- **One 429 carries no `Retry-After`:** `AUTH_MFA_LOCKED` (it lifts 15 minutes
  after the fifth wrong code). The django-axes lockout never returns 429 at all:
  it returns the uniform `AUTH_CREDENTIALS_INVALID`.

### Pagination

| Endpoint                    | Paginated                      |
| --------------------------- | ------------------------------ |
| `GET /users/`               | yes                            |
| `GET /users/<id>/events/`   | yes, newest-first              |
| `GET /sessions/`            | **no**: bare array, `meta: {}` |
| `GET /users/<id>/sessions/` | **no**: bare array, `meta: {}` |

## The credential gates (1.7.0): read this before anything else

The server now **enforces** the two flags it used to only report. The session
stays valid and nothing is revoked, but every staff call outside an allow-list
is refused, **in every module**:

| Gate (checked in this order)                    | 403 code                        | Still open                                                   |
| ----------------------------------------------- | ------------------------------- | ------------------------------------------------------------ |
| `must_change_password: true`                    | `AUTH_PASSWORD_CHANGE_REQUIRED` | `GET me`, `logout`, `password/change` (and public `refresh`) |
| superadmin with `mfa_enrollment_required: true` | `AUTH_MFA_ENROLLMENT_REQUIRED`  | the three above + `mfa/enroll`, `mfa/verify`                 |

`PATCH me`, `sessions/*`, backup codes and `me/email/verify/resend/` are
closed at **both** gates. Public endpoints are unaffected, and the public
media routes treat a gated session as anonymous.

**Client obligations:**

1. Route from `login`/`me` flags straight to the matching screen (already done:
   `landingFor`).
2. **Treat either 403 code on _any_ call as "send the user to that screen"**:
   a global handler, not per module. It is the one case where core §3 asks for a
   global rule, and other modules' contracts do not repeat these codes.
3. Order: password change first (it signs out everywhere, so re-login), then MFA.
   `mfa/enroll` answers `AUTH_PASSWORD_CHANGE_REQUIRED` until the password is
   changed. After `mfa/verify` the same session carries on.

## Models

```ts
/** Returned in FULL by both `login` (under `data.user`) and `me`: identical object. */
export interface User {
  id: string;
  username: string;
  authority_type: AuthorityType;
  display_name: string;
  /** Distinct from display_name. Both are free text; neither is derived from the other. */
  full_name: string;
  /** Current address, lowercase. Empty string when none. */
  email: string;
  /** true once proven by a link. Only a verified address gets security mail or can reset. */
  email_verified: boolean;
  /** A proposed new address awaiting its link. Empty string when none. Replaces `email` only on verify. */
  pending_email: string;
  /** Empty string, not null, when unset. */
  phone: string;
  is_active: boolean;
  /** true on a freshly provisioned or reset account. While true the server gates the staff API. */
  must_change_password: boolean;
  /** true once a TOTP device is confirmed. */
  mfa_enabled: boolean;
  /** true for a superadmin who has not yet enrolled. While true the server gates the staff API. */
  mfa_enrollment_required: boolean;
  /** null before the first login. */
  last_login: string | null;
  created_at: string;
}

/**
 * The read shape of EVERY `users/*` endpoint (list, create's `user`, read,
 * update). Never returned by `me` or `login`.
 */
export interface AccountAdmin extends User {
  /** Set while blocked, null otherwise. */
  blocked_at: string | null;
  /** The FULL text given to `block`. The AuthEvent `reason` copy is cut at 100 chars. */
  blocked_reason: string | null;
}

/** `POST /mfa/enroll/`. Returned ONCE, never again. */
export interface MfaEnrollment {
  /** base32, for manual entry. */
  secret: string;
  /** otpauth://totp/<issuer>:<username>?secret=…&issuer=…&algorithm=SHA1&digits=6&period=30 (issuer default "Microworld") */
  otpauth_url: string;
}

/**
 * `POST /mfa/verify/` and `POST /mfa/backup-codes/`. Shown ONCE.
 * Ten codes shaped `xxxxx-xxxxx` (a–z, 2–7).
 */
export interface BackupCodes {
  backup_codes: string[];
}

/** `GET /mfa/backup-codes/`. `{ remaining: 0 }` without MFA. */
export interface BackupCodesStatus {
  remaining: number;
}

/** `POST /login/` data, alongside the nested `user`. */
export interface SessionTokens {
  access: string;
  /** Present in the body in DEVELOPMENT ONLY. In staging/production it is an HttpOnly cookie. */
  refresh?: string;
  must_change_password: boolean;
  mfa_enrollment_required: boolean;
}

/** `POST /refresh/` data. Note: no `mfa_enrollment_required`, no `user`. */
export interface RefreshResult {
  access: string;
  refresh?: string;
  must_change_password: boolean;
}

/**
 * Both session lists return LIVE sessions only (not revoked, within idle and
 * absolute expiry). See the warning below. Never includes the refresh token.
 */
export interface Session {
  id: string;
  device_id: string;
  device_name: string;
  ip_address: string | null;
  user_agent: string;
  is_active: boolean;
  /** Empty string on an active session. */
  revoked_reason: SessionRevokedReason | "";
  revoked_at: string | null;
  last_used_at: string;
  idle_expires_at: string;
  expires_at: string;
  created_at: string;
}

/** `GET /users/<id>/events/`. Append-only; never contains secrets. */
export interface AuthEvent {
  id: string;
  event_type: AuthEventType;
  actor_username: string | null;
  subject_username: string;
  success: boolean;
  /** Free text. A block reason is cut to 100 chars here; the full text is AccountAdmin.blocked_reason. */
  reason: string;
  ip_address: string | null;
  device_id: string;
  created_at: string;
}

/**
 * `POST /users/` → 201 { user: AccountAdmin, temporary_password? }
 * `POST /users/<id>/reset-password/` → { temporary_password? }
 * `temporary_password` is present ONLY when the server generated it. The key
 * is ABSENT, not null, otherwise.
 */
export interface AccountCreateResult {
  user: AccountAdmin;
  temporary_password?: string;
}
export interface PasswordResetResult {
  temporary_password?: string;
}

/** `POST /me/email/verify/resend/` → 202. The address the link went to. */
export interface ResendVerificationResult {
  email: string;
}

/** `POST /sessions/revoke/` and `POST /users/<id>/sessions/revoke/`. */
export interface RevokeResult {
  revoked: number;
}
```

> ### ⚠ `is_active`, `revoked_reason` and `revoked_at` are still dead fields
>
> Both session lists return **live sessions only** (1.6.1 tightened this to
> exclude expired ones too). In every response `is_active` is `true`,
> `revoked_reason` is `""` and `revoked_at` is `null`. Do not build a status
> column or a nine-badge `revoked_reason` column. Model the list as _"your
> active devices"_. Still an open question (Gaps 6).

## Enums

Every value is a distinct visual state. Do not collapse them.

```ts
export type AuthorityType = "superadmin" | "admin";

/** Nine reasons. No endpoint returns a revoked session, so none renders today. */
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

/** 25 values (17 in 1.4.0 + 8 added in 1.6.0, marked). */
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
  | "password_reset_requested" // 1.6.0
  | "password_reset" // 1.6.0
  | "email_change_requested" // 1.6.0
  | "email_verified" // 1.6.0
  | "email_change_reverted" // 1.6.0
  | "backup_codes_issued" // 1.6.0
  | "backup_code_used" // 1.6.0
  | "mfa_locked"; // 1.6.0
```

`authority_type` is the complete set as of 2026-08-18. §9 asks that an unknown
value be treated defensively, so render an unrecognised tier as itself rather
than crashing or mapping it to `admin`.

## Endpoints

### Session (public, except logout)

| Endpoint         | Method | Permission key                 | Send                                                                             | Returns                         |
| ---------------- | ------ | ------------------------------ | -------------------------------------------------------------------------------- | ------------------------------- |
| `/auth/login/`   | POST   | `authenticate.session.login`   | `username`, `password`, `device_id`, `device_name?`, `otp_code?`, `backup_code?` | `SessionTokens` + nested `user` |
| `/auth/refresh/` | POST   | `authenticate.session.refresh` | `refresh` (dev only); staging/prod: empty body + cookie, credentials included    | `RefreshResult`                 |
| `/auth/logout/`  | POST   | `authenticate.session.logout`  | none (uses the access token)                                                     | `{}`                            |

**`device_id` is client-generated and required.** An opaque string of up to 255
chars. A UUID is recommended but **not server-validated**. **Persist one per
browser, generate it once, and reuse it on every login.** One live session per
device, **at most 3 live devices**. Re-logging in on an existing `device_id`
replaces that device's session and uses **no new slot**. A new `device_id`
when three are live is a 409. **A session past its idle (12h) or absolute
(7d) expiry frees its slot by itself** (1.6.1). Nothing is auto-evicted.

**Login order:** password (`AUTH_CREDENTIALS_INVALID`) → with MFA on and no
code, `AUTH_MFA_REQUIRED` → second-factor lock, `AUTH_MFA_LOCKED` → the code
(`AUTH_MFA_INVALID`). The lock is never revealed before a correct password. If
both `otp_code` and `backup_code` are sent, `backup_code` wins.

**Login refusals are deliberately uniform.** Wrong password, unknown user,
blocked account and lockout all return `AUTH_CREDENTIALS_INVALID`, never a 429. The axes lockout is keyed by `(username, ip)` and by IP, **never username
alone** (1.7.0), so failures elsewhere cannot lock someone out. The
`SIGN_IN_REFUSAL` design (one sentence for every cause) still holds.

**Refresh from a browser:** `POST /auth/refresh/` with `withCredentials: true`
and an empty body. No CSRF token is needed. The cookie is `microworld_refresh`,
`Secure; HttpOnly; SameSite=Lax; Path=/api/v1/auth/`, host-only. **The app and
the API must be same-site** (one registrable domain, e.g. `admin.` + `api.`),
and the app origin must be in `CORS_ALLOWED_ORIGINS`. Cross-site, the cookie is
never sent and `refresh/` answers `AUTH_REFRESH_INVALID`. **Any 401 from
`refresh/` means "log in again"**. A refused refresh also revokes that session
and clears the cookie.

Public endpoints ignore any `Authorization` header, so a stale token sent to
`login`/`refresh` is harmless.

### User (self-service)

| Endpoint                 | Method | Permission key                      | Send                                                                                          | Returns |
| ------------------------ | ------ | ----------------------------------- | --------------------------------------------------------------------------------------------- | ------- |
| `/auth/me/`              | GET    | `authenticate.user.me`              | none                                                                                          | `User`  |
| `/auth/me/`              | PATCH  | `authenticate.user.update_self`     | any of `display_name`, `full_name`, `email`, `phone`; `current_password` when `email` changes | `User`  |
| `/auth/password/change/` | POST   | `authenticate.user.change_password` | `current_password`, `new_password`                                                            | `{}`    |

**`PATCH /me/` (new in 1.5.0) changes the `/security` profile card from read-only
to editable.** Rules:

- `display_name`, `full_name` ≤255; `phone` ≤32; `email` valid or empty.
  Unknown keys (`username`, `authority_type`) are ignored.
- `current_password` is required **only when `email` changes to a different
  value**. Missing or wrong → `AUTH_PASSWORD_INCORRECT` (400,
  `details.current_password`), and **nothing is saved**.
- **A new email is not applied.** It goes to `pending_email`, a verification
  link goes to it, and, when the current address is verified, the current
  address gets a 7-day "this wasn't me" link. `email` changes only when the
  link is opened.
- Re-sending the **current** email cancels a pending change (no password).
- An **empty** email (with `current_password`) removes the address **at once**
  and clears `pending_email`.
- `AUTH_EMAIL_TAKEN` (409, `details.email`) is checked against other accounts'
  current `email` only. When it fires, **nothing** in the request is saved.
- Sending `email` or `current_password` counts toward the shared 10/hour
  password-check limit. Sessions are untouched. Re-render from the returned
  `User`.

**`password/change/` is open at the password gate**, because it is how the flag
clears.

> **A successful password change revokes every session, including the current
> one**, clears the cookie, kills any outstanding reset or verification link,
> and emails a notice to a verified address. Treat a 200 as _"now redirect to
> sign-in"_.

**Password rules are Django's validators** (min 12, common-password,
numeric-only, user-attribute similarity). The message text is not enumerated,
so render `details.new_password` verbatim. Do not write a client-side strength
rule.

### MFA (self-service)

| Endpoint                  | Method | Permission key                             | Send                              | Returns             |
| ------------------------- | ------ | ------------------------------------------ | --------------------------------- | ------------------- |
| `/auth/mfa/enroll/`       | POST   | `authenticate.mfa.enroll`                  | **`current_password`** (1.7.0)    | `MfaEnrollment`     |
| `/auth/mfa/verify/`       | POST   | `authenticate.mfa.verify`                  | `code`                            | **`BackupCodes`**   |
| `/auth/mfa/disable/`      | POST   | `authenticate.mfa.disable`                 | `current_password`, `code`        | `{}`                |
| `/auth/mfa/backup-codes/` | GET    | `authenticate.mfa.backup_codes_status`     | none                              | `BackupCodesStatus` |
| `/auth/mfa/backup-codes/` | POST   | `authenticate.mfa.backup_codes_regenerate` | `current_password`, `code` (TOTP) | `BackupCodes`       |

> ### The field name for the authenticator code changes per endpoint
>
> **`login` takes `otp_code` (or `backup_code`). `mfa/verify`, `mfa/disable`
> and backup-codes `POST` take `code`.** Sending the wrong key is a validation
> error, not an invalid-code error.

What §3 and §7 pin down:

1. **`enroll` now needs the password.** Without it: `VALIDATION_ERROR`
   (`details.current_password`). Wrong: `AUTH_PASSWORD_INCORRECT`, and no
   pending device is created. The enroll screen needs a password step
   **before** the QR, and enroll can no longer fire on mount.
2. **The code is a 6-digit TOTP, 30-second period, replay-protected.**
3. **`AUTH_MFA_INVALID` is 401 at `login` and 400 elsewhere.** Branch on the
   code string.
4. **`enroll` returns the secret once.** Re-enrolling invalidates the pending
   one. Render the QR **and** the secret.
5. **`verify` returns ten backup codes, once.** Show them with a "save these"
   step before leaving the screen. They are never returned again.
6. **`verify` keeps the current session but signs out every _other_ session**
   (`revoked_reason: mfa_change`, 1.7.0), and emails an "authenticator added"
   notice. For a superadmin it clears the MFA gate at once.
7. **`disable`** deletes the device **and the backup codes**, emails a notice,
   and **revokes every session** (back to the door). Refused for a superadmin
   (`AUTH_MFA_MANDATORY`).
8. **Backup codes:** single-use, `xxxxx-xxxxx`; at `login` case, spaces and the
   dash are ignored. **Not accepted** by `disable` or by regenerate (those need
   a live TOTP). Regenerate replaces the whole set and emails a notice. Using
   one at login emails the verified address with the number left. A
   `AUTH_DEVICE_LIMIT_REACHED` login does not spend the code.
9. **Second-factor lock:** five wrong codes (TOTP or backup) in 15 minutes,
   counted together across `login`, `disable` and regenerate (not `verify`),
   lock the step for 15 minutes: `AUTH_MFA_LOCKED` (429, **no `Retry-After`**),
   even for a right code. A password reset does not lift it.

**One-step login is valid.** Sending `otp_code` on the first `login` succeeds
in one call. The two-step form (`AUTH_MFA_REQUIRED` → resend) is what happens
when it is omitted.

### Recovery and email links (new in 1.6.0)

| Endpoint                        | Method | Permission key                           | Auth      | Send                             | Returns                            |
| ------------------------------- | ------ | ---------------------------------------- | --------- | -------------------------------- | ---------------------------------- |
| `/auth/password/reset/`         | POST   | `authenticate.password.reset_request`    | public    | `identifier` (username or email) | **202** `{}` (always the same)     |
| `/auth/password/reset/confirm/` | POST   | `authenticate.password.reset_confirm`    | public    | `token`, `new_password`          | `{}`                               |
| `/auth/email/verify/`           | POST   | `authenticate.email.verify`              | public    | `token`                          | `{}`                               |
| `/auth/email/revert/`           | POST   | `authenticate.email.revert`              | public    | `token`                          | `{}`                               |
| `/auth/me/email/verify/resend/` | POST   | `authenticate.email.resend_verification` | signed in | none                             | **202** `ResendVerificationResult` |

None returns the `User`. Re-fetch `GET /me/` if signed in.

> ### The links land on three routes this app must own
>
> Emails open the admin portal (the deployment's `ADMIN_PORTAL_BASE_URL`) at
> **`/reset-password#token=…`**, **`/verify-email#token=…`** and
> **`/revert-email#token=…`**. The token is in the **fragment**, so it never
> reaches a server log. Each page must:
>
> - be a **real path route, reachable signed out** (outside the `(admin)` and
>   `(forced)` gates). A hash router cannot receive `#token=`;
> - read the token, then **clear it** with `history.replaceState`;
> - load **no third-party scripts** and send **no referrer**
>   (`Referrer-Policy: no-referrer`);
> - **POST on an explicit action only.** Opening a link changes nothing.
>
> Lifetimes: reset 30 minutes, verify 24 hours, revert 7 days. All single-use.

**Reset request:** always answer _"If that account can be recovered by email, a
link is on its way."_ Never suggest whether the account exists. The link is
sent only to an active account with a verified email and a confirmed
authenticator.

**Reset confirm:** sets the password, clears `must_change_password`, **signs
out every device**, clears the password lockout (not the second-factor lock),
kills every other link, and emails a notice. **The next login still needs the
authenticator or a backup code.** `AUTH_PASSWORD_WEAK` leaves the token usable
for a retry. A reset link also dies when a newer one is sent, or when the
password, email, MFA setup or block status changes.

**Verify:** a pending address becomes `email` (verified), or an unverified
`email` becomes verified. Sessions are untouched. `AUTH_EMAIL_TAKEN` (409)
means another account took the address meanwhile. The link is not spent.

**Revert ("this wasn't me"):** restores the previous verified address, clears
`pending_email`, **blocks the account until the superadmin restores it**, and
signs out every device. A blocked **superadmin** is restored only by a deployment
command. The page must say this **before** the button.

**Resend:** only past both gates, with a `pending_email` or an unverified
`email` (pending wins). Otherwise `AUTH_EMAIL_NOTHING_TO_VERIFY` (400). The old
link stops working. 5/hour per user.

**Rollout fact:** every address that existed before 2026-09-26 **starts
unverified**. Each person must press resend once, superadmin first. Until then
nobody can reset by email.

### Own sessions (self-service)

| Endpoint                 | Method | Permission key                | Send                          | Returns                              |
| ------------------------ | ------ | ----------------------------- | ----------------------------- | ------------------------------------ |
| `/auth/sessions/`        | GET    | `authenticate.session.list`   | none                          | `Session[]` (live only, unpaginated) |
| `/auth/sessions/revoke/` | POST   | `authenticate.session.revoke` | `session_id?`, `others_only?` | `RevokeResult`                       |

| Body                    | Effect                                          | This session                  |
| ----------------------- | ----------------------------------------------- | ----------------------------- |
| `{ session_id }`        | Revoke that one device                          | survives unless it is that id |
| `{ others_only: true }` | Revoke every session **except the current one** | survives, cookie kept (1.7.1) |
| `{}`                    | Revoke **all** of your sessions                 | ends: re-login                |

Writes a `session_revoked` event. Closed at both credential gates.

### Accounts (superadmin only)

**An admin receives `403 PERMISSION_DENIED` from every endpoint in this group,
before any lookup or validation** (1.5.0). §7: _"an admin-portal client should
not render account management for an admin session. Read that from
`requires_superadmin` on the policy registry rather than hardcoding it."_
Nobody manages a superadmin via the API.

| Endpoint                            | Method | Permission key                      | Returns                               |
| ----------------------------------- | ------ | ----------------------------------- | ------------------------------------- |
| `/auth/users/`                      | GET    | `authenticate.user.list`            | paginated **`AccountAdmin[]`**        |
| `/auth/users/`                      | POST   | `authenticate.user.create`          | **201** `AccountCreateResult`         |
| `/auth/users/<id>/`                 | GET    | `authenticate.user.read`            | **`AccountAdmin`**                    |
| `/auth/users/<id>/`                 | PATCH  | `authenticate.user.update`          | **`AccountAdmin`**                    |
| `/auth/users/<id>/block/`           | POST   | `authenticate.user.block`           | `{}`                                  |
| `/auth/users/<id>/restore/`         | POST   | `authenticate.user.restore`         | `{}`                                  |
| `/auth/users/<id>/reset-password/`  | POST   | `authenticate.user.reset_password`  | `PasswordResetResult`                 |
| `/auth/users/<id>/reset-mfa/`       | POST   | `authenticate.user.reset_mfa`       | `{}`                                  |
| `/auth/users/<id>/sessions/`        | GET    | `authenticate.user.list_sessions`   | `Session[]` (live only, unpaginated)  |
| `/auth/users/<id>/sessions/revoke/` | POST   | `authenticate.user.revoke_sessions` | `RevokeResult`                        |
| `/auth/users/<id>/events/`          | GET    | `authenticate.user.list_events`     | paginated `AuthEvent[]`, newest-first |

**Send (create):** `username` (required; trimmed and lowercased, ASCII letters,
digits and `. _ -`, starting and ending with a letter or digit), `authority_type`
(required; only ever `"admin"`), `display_name`, `full_name`, `email`, `phone`
(optional), `password` (optional; **omit to auto-generate**; a supplied one must
pass the strength rules → `AUTH_PASSWORD_WEAK`, `details.password`, 1.7.1).

**Send (update):** any of `display_name`, `full_name`, `email`, `phone`.
`username`, `authority_type` and status are immutable here.

> **An `email` on create or update is not applied.** It is held in
> `pending_email` and a link goes to it. **The superadmin cannot mark an address
> verified**; only its owner can. `AUTH_EMAIL_TAKEN` (409) on either. A "Saved"
> toast after an email edit is misleading unless it says the address is
> pending.

**Send (block):** `reason?` (full text comes back as `blocked_reason`).
**(reset-password):** `password?`. **(restore / reset-mfa):** none.
**(sessions/revoke):** `session_id?`; omit to revoke all. No `others_only`.

**Scope is by tier, not ownership.** A superadmin manages every admin.

**Self is not manageable here.** Your own id returns `AUTH_USER_NOT_FOUND`
(404). Your own account is `me`, `PATCH me`, `password/change`, `mfa/*`,
`sessions/*`.

**`authority_type: "staff"` on create is a 400** (`VALIDATION_ERROR`,
`details.authority_type`).

**Side effects:** `block` revokes all the target's sessions, kills its links,
and emails a notice. `restore` reactivates and clears block metadata.
`reset-password` sets a temp password, forces a change, revokes sessions, and
emails. `reset-mfa` removes the device **and backup codes**, revokes sessions,
and emails. `sessions/revoke` revokes one or all. Every write emits an
`AuthEvent`; `list`, `read`, `sessions` and `events` emit none.

## Error codes

Branch on the code, never the status.

| Code                                                |    HTTP | Endpoint                                                                      | Means                                                                |
| --------------------------------------------------- | ------: | ----------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `AUTH_CREDENTIALS_INVALID`                          |     401 | `login`                                                                       | **Uniform**: wrong password, unknown user, blocked, or lockout       |
| `AUTH_MFA_REQUIRED`                                 |     401 | `login`                                                                       | Password correct, MFA on, no code: resend with one                   |
| `AUTH_MFA_INVALID`                                  | **401** | `login`                                                                       | Wrong/expired `otp_code`, or unknown/used `backup_code`              |
| `AUTH_MFA_INVALID`                                  | **400** | `mfa/verify`, `mfa/disable`, backup-codes POST                                | Wrong/expired `code` (or a backup code sent to regenerate)           |
| `AUTH_MFA_LOCKED`                                   | **429** | `login`, `mfa/disable`, backup-codes POST                                     | Five wrong codes in 15 min. **No `Retry-After`**: wait 15 minutes    |
| `AUTH_DEVICE_LIMIT_REACHED`                         |     409 | `login`                                                                       | New device while 3 are live                                          |
| `AUTH_REFRESH_INVALID`                              |     401 | `refresh`                                                                     | Missing (incl. cross-site cookie), unknown, or expired               |
| `AUTH_REFRESH_REUSED`                               |     401 | `refresh`                                                                     | A retired token was replayed: **the whole device family is revoked** |
| `AUTH_PASSWORD_CHANGE_REQUIRED`                     |     403 | **any staff endpoint, any module**, outside the allow-list                    | Route to the forced password change                                  |
| `AUTH_MFA_ENROLLMENT_REQUIRED`                      |     403 | **any staff endpoint, any module**, outside the allow-list                    | Route to forced MFA enrollment                                       |
| `PERMISSION_DENIED`                                 |     403 | all 11 `users/*`                                                              | Caller is not the superadmin                                         |
| `AUTH_PASSWORD_INCORRECT`                           |     400 | `password/change`, `PATCH me`, `mfa/enroll`, `mfa/disable`, backup-codes POST | `current_password` missing (PATCH me) or wrong                       |
| `AUTH_PASSWORD_WEAK`                                |     400 | `password/change`, `password/reset/confirm/`                                  | Messages in `details.new_password`                                   |
| `AUTH_PASSWORD_WEAK`                                |     400 | `POST users/`, `users/<id>/reset-password/`                                   | Messages in `details.password`                                       |
| `AUTH_EMAIL_TAKEN`                                  |     409 | `PATCH me`, `POST users/`, `PATCH users/<id>/`, `email/verify`                | `details.email`. Nothing saved (verify: link not spent)              |
| `AUTH_TOKEN_INVALID`                                |     400 | `password/reset/confirm/`, `email/verify`, `email/revert`                     | Link unknown, used, expired, or stale: offer a new one               |
| `AUTH_EMAIL_NOTHING_TO_VERIFY`                      |     400 | `me/email/verify/resend/`                                                     | No pending or unverified address                                     |
| `AUTH_MFA_ALREADY_ENROLLED`                         |     409 | `mfa/enroll`, `mfa/verify`                                                    | MFA already active: skip enrollment                                  |
| `AUTH_MFA_NOT_ENROLLED`                             |     400 | `mfa/verify`, `mfa/disable`, backup-codes POST                                | No pending enrollment, or MFA is off                                 |
| `AUTH_MFA_MANDATORY`                                |     403 | `mfa/disable`                                                                 | A superadmin tried to disable mandatory MFA                          |
| `AUTH_USER_NOT_FOUND`                               |     404 | `users/<id>/*` (superadmin only)                                              | Another superadmin, **yourself**, or no such id                      |
| `AUTH_INVALID_AUTHORITY`                            |     403 | `POST users/`                                                                 | An `authority_type` the caller may not create                        |
| `AUTH_USERNAME_TAKEN`                               |     409 | `POST users/`                                                                 |                                                                      |
| `AUTH_SESSION_NOT_FOUND`                            |     404 | both `sessions/revoke`                                                        | Not one of that account's sessions                                   |
| `VALIDATION_ERROR`                                  |     400 | any write                                                                     | Field map in `details` (incl. `enroll` without `current_password`)   |
| `RATE_LIMIT_EXCEEDED`                               |     429 | see Throttles                                                                 | Carries `Retry-After` (seconds)                                      |
| `AUTHENTICATION_REQUIRED` / `AUTHENTICATION_FAILED` |     401 | any protected                                                                 | No/invalid token, or a revoked/expired session (see Gaps 8)          |

### Throttles

| Scope                                                                                                                                             | Limit                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `login`                                                                                                                                           | 20/min/IP **and** 10/min/username                                |
| `refresh`                                                                                                                                         | 60/min/IP                                                        |
| `password/reset/`                                                                                                                                 | 20/hour/IP **and** 5/hour/identifier                             |
| `password/reset/confirm/`, `email/verify`, `email/revert`                                                                                         | 20/min/IP                                                        |
| `me/email/verify/resend/`                                                                                                                         | 5/hour/user                                                      |
| **Shared password-check bucket:** `password/change`, `PATCH me` (with `email`/`current_password`), `mfa/enroll`, `mfa/disable`, backup-codes POST | **10/hour/user, shared across all five, counted right or wrong** |

Exceeding one returns `RATE_LIMIT_EXCEEDED` with `Retry-After`. Thresholds are
not exposed. The shared bucket means a person who fumbles their password five
times on `/security` has five attempts left for the hour **across every
password-checking control**. Render `Retry-After` as a wait, not a generic
failure.

## Flows the UI must implement

Transcribed from §8.

**First login after provisioning:** `login` → `must_change_password: true` →
the server gates everything else → `password/change/` → **all sessions
revoked** → `login` again. A superadmin then continues with mandatory MFA.

**Superadmin mandatory MFA:** `login` → `mfa_enrollment_required: true` →
password prompt → `mfa/enroll/ { current_password }` → QR + secret →
`mfa/verify/ { code }` → **show the ten backup codes** → the gate clears and
the session **survives**. Other devices are signed out.

**Enroll MFA (admin, optional, from `/security`):** the same flow. It signs out
the admin's other devices, so say so before the button.

**Login with MFA:** send `otp_code` up front, or omit it, take
`AUTH_MFA_REQUIRED`, and resend. **"Use a backup code instead"** re-posts with
`backup_code`. On `AUTH_MFA_LOCKED`, stop prompting and say "wait 15 minutes".

**Forgot password (door, signed out):** `password/reset/ { identifier }` →
202 → the fixed sentence. The email opens `/reset-password#token=` → read and
clear → `password/reset/confirm/ { token, new_password }` → sign in with the
new password **and** the authenticator or a backup code. On
`AUTH_TOKEN_INVALID`, offer a new link. No email ever arrives → the owner
resets it.

**Change your email (`/security`):** `PATCH me { email, current_password }` →
`pending_email` set → the new address gets `/verify-email#token=` →
`email/verify` → re-fetch `me`. Lost the email → resend. The old address gets
`/revert-email#token=` → `email/revert` → **account blocked, all devices out**
→ the superadmin restores it.

**Edit your own details (`/security`):** `GET me` → prefill → `PATCH me` →
re-render from the response.

**Device limit:** `AUTH_DEVICE_LIMIT_REACHED` → sign out on one device (from
that device or another signed-in one), re-login on an existing `device_id`, or
wait for an idle session to expire (12h). **Nothing auto-evicts.**

**Steady state:** access token in memory until a protected call 401s, then
`refresh`. Any 401 from `refresh` → `login`. **Nothing decodes a token; the only
authority is a 401.** Any `AUTH_PASSWORD_CHANGE_REQUIRED` /
`AUTH_MFA_ENROLLMENT_REQUIRED` 403 → route to the gate screen.

**Recover a locked-out admin (superadmin, `/accounts/<id>`):** lost password →
`reset-password`; lost authenticator and backup codes → `reset-mfa`;
compromise → `block` (+ `reset-password` + `reset-mfa`), later `restore`. A
reverted email change also lands here as a blocked account: show
`blocked_reason` and `blocked_at`.

## Gaps & assumptions

Every item belongs in `docs/backend/_project/OPEN-QUESTIONS.md`. **None is
resolved by guessing.**

1. **MFA recovery is a backup code or the superadmin.** A superadmin with
   neither authenticator nor codes is recovered only by `reset_superadmin_mfa`
   on the server. The backup-codes screen must say that for the owner.
2. **Email recovery needs a verified email _and_ MFA.** An admin without MFA
   (optional for admins) can never reset by email. Should the door, or
   `/security`, nudge admins to enrol? Product decision.
3. **Every pre-2026-09-26 address is unverified** until its owner presses
   resend. Assumed UI: a `/security` banner whenever `email_verified` is false
   or `pending_email` is set. There is **no endpoint for the superadmin to
   resend on an admin's behalf**. Is one planned?
4. **The hierarchy is one rung.** Superadmin → admin. Never render a control
   implying otherwise.
5. **Compromise remediation is not one call.** `block`/`restore` do not rotate
   credentials. Keep the guided `reset-password` + `reset-mfa` sequence.
6. **Session lists return live sessions only**, so `revoked_reason`,
   `is_active` and `revoked_at` are unreachable. Is a revoked-session history
   planned, or should the fields come off the read shape?
7. **Same-site deployment is mandatory** for the refresh cookie, and there is
   no refresh transport for a non-browser production client. Confirm the
   production hostnames share a registrable domain with the API.
8. **401 code mismatch.** `authenticate` §3 says a revoked or expired session
   surfaces as `AUTHENTICATION_REQUIRED`. Core §3 (1.10.0) says
   `AUTHENTICATION_FAILED` with `details.reason`, and only `token_not_valid`
   is fixable by refresh. The staff reasons are not listed in this contract
   (the backend code raises `session_revoked`, `session_mismatch`,
   `session_expired`, `authority_changed`, `password_changed`). Ask the
   backend to list them in §3. Until then, treat both codes the same.
9. **Base URL and `ADMIN_PORTAL_BASE_URL` are not published.** The second must
   point at this app's origin, or the three link routes are unreachable.
10. **Email delivery depends on a worker.** If SMTP or the worker is down,
    links never arrive and the API still answers 202. The UI cannot tell.
11. **Revert blocks the account**, including a superadmin's, who then needs a
    deployment command. Should `/revert-email` show a second confirmation for
    that case? Product decision.
12. **Removing your email** (`PATCH me` with `email: ""`) is instant and turns
    off email recovery. Should the UI offer it at all?
13. **No low-water rule for backup codes.** `GET mfa/backup-codes/` returns
    `remaining`; when to nag (e.g. ≤ 2) is a product call.

Resolved since 1.4.0 and removed from this list: no forgot-password (now
exists), no backup codes (now exist), no self-profile edit (`PATCH me`), the
duplicated `full_name` doc typo (fixed), the stale "central audit not built"
note (§9 now describes the two event logs: the per-account endpoint is
authoritative, and the central copy is best-effort).

## The typed layer

Built and cut over: `modules/core/auth/auth.{types,api,hooks,constants}.ts`,
`modules/core/security`, `modules/accounts/accounts.{types,api}.ts`. Rules that
still hold:

- `must_change_password` and `mfa_enrollment_required` appear on both `User`
  and the login response, and always agree. Read them from the store's `user`
  only.
- `device_id` lives in `auth.storage.ts`. Every read and write is wrapped, and a
  failure to persist falls back to a fresh id. **Losing it burns one of three
  device slots.**
- `User` and `AccountAdmin` are distinct: `accounts` must type its reads as
  `AccountAdmin`, while `core/auth` keeps `User`.
- The 1.7.2 drift is **not yet applied to code**. See the sync report for the
  list.
