# API Contract — Authenticate

> Synced from: `docs/backend/authenticate/` · backend version **1.4.0**
> (2026-08-18) · synced 2026-09-14
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin authenticate` when the Change History moves
> past 1.4.0.

> **⚠ The flow file is stale.** `authenticate_flows.md` is dated 2026-07-22;
> version **1.3.0 (2026-07-25) renamed every `_en` field to bare** (`full_name_en`
> → `full_name`) and **1.4.0 removed the `staff` tier**. Read the flow file for
> the _sequence of screens_; take every field name from §4 here.

**Base path:** `/api/v1/auth/` · **21 endpoints** · Phase 2 (10, self-service) and
Phase 7 (11, account management).

## What this app does and does not do

It **authenticates** and **sizes authority**. It does **not** authorize access to
business resources. Its own account-management hierarchy is a fixed one-tier
check enforced inline — there is no permission-key engine in the request path.

**There is no registration, no invitation, and no forgot-password flow.** §1 is
explicit. Accounts are provisioned superadmin → admin; the first superadmin comes
from `python manage.py bootstrap_superadmin` (shell access).

> ### This kills `/forgot-password`
>
> The route inherited from the `mojito-app` clone promises a reset email that no
> endpoint sends. A locked-out admin is recovered by a superadmin
> (`POST /users/<id>/reset-password/`); a locked-out superadmin needs
> `reset_superadmin_password` on the server. Phase 2 must either rewrite the
> screen to say exactly that, or delete it and the link to it.

## Deviations from the global conventions

- **403 is not a bare `PERMISSION_DENIED`.** Authority failures use specific
  codes — `AUTH_INVALID_AUTHORITY`, `AUTH_MFA_MANDATORY`.
- **An out-of-authority _target_ returns 404 `AUTH_USER_NOT_FOUND`, not 403.**
  Deliberately enumeration-safe, and deliberately indistinguishable from "does
  not exist".
- Session revocation and expiry surface as **`AUTHENTICATION_REQUIRED` (401)** on
  the next protected call.
- `POST /users/` returns **201**. Everything else that succeeds returns 200 —
  including `mfa/enroll`.
- **`error.details` is `{}` for every failure here except** password strength
  (`password/change` → `details.new_password`, `users/<id>/reset-password/` →
  `details.password`) and global `VALIDATION_ERROR` field errors.
- **No list, search, filter or ordering params anywhere in this app.** Events are
  newest-first and that is not configurable.

### Pagination

| Endpoint                    | Paginated                       |
| --------------------------- | ------------------------------- |
| `GET /users/`               | yes                             |
| `GET /users/<id>/events/`   | yes, newest-first               |
| `GET /sessions/`            | **no** — bare array, `meta: {}` |
| `GET /users/<id>/sessions/` | **no** — bare array, `meta: {}` |

## Models

```ts
/** Returned in FULL by both `login` (under `data.user`) and `me` — identical object. */
export interface User {
  id: string;
  username: string;
  authority_type: AuthorityType;
  display_name: string;
  /** Distinct from display_name. Both are free text; neither is derived from the other. */
  full_name: string;
  email: string;
  /** Empty string, not null, when unset. */
  phone: string;
  is_active: boolean;
  /** true on a freshly provisioned or reset account, until the first password change. */
  must_change_password: boolean;
  /** true once a TOTP device is confirmed. */
  mfa_enabled: boolean;
  /** true for a superadmin who has not yet enrolled. Mandatory for that tier. */
  mfa_enrollment_required: boolean;
  /** null before the first login. */
  last_login: string | null;
  created_at: string;
}

/** `POST /mfa/enroll/`. Returned ONCE — never again. */
export interface MfaEnrollment {
  /** base32, for manual entry. */
  secret: string;
  /** otpauth://totp/<issuer>:<username>?secret=…&issuer=…&algorithm=SHA1&digits=6&period=30 */
  otpauth_url: string;
}

/** `POST /login/` data, alongside the nested `user`. */
export interface SessionTokens {
  access: string;
  /** Present in the body in DEVELOPMENT ONLY. In production it is an HttpOnly cookie. */
  refresh?: string;
  must_change_password: boolean;
  mfa_enrollment_required: boolean;
}

/** `POST /refresh/` data. Note: no `mfa_enrollment_required`. */
export interface RefreshResult {
  access: string;
  must_change_password: boolean;
}

/**
 * Both session lists return ACTIVE sessions only — see the warning below.
 * Never includes the refresh token or its hash.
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
  reason: string;
  ip_address: string | null;
  device_id: string;
  created_at: string;
}

/**
 * `POST /users/` → { user, temporary_password? }
 * `POST /users/<id>/reset-password/` → { temporary_password? }
 *
 * `temporary_password` is present ONLY when the server generated it (no
 * `password` was sent). The key is **absent**, not null, otherwise.
 */
export interface AccountCreateResult {
  user: User;
  temporary_password?: string;
}
export interface PasswordResetResult {
  temporary_password?: string;
}

/** `POST /sessions/revoke/` and `POST /users/<id>/sessions/revoke/`. */
export interface RevokeResult {
  revoked: number;
}
```

> ### ⚠ `is_active`, `revoked_reason` and `revoked_at` are dead fields on every
>
> ### response this app can see
>
> §3 states that **both** session lists return **active sessions only**. So in
> every response: `is_active` is always `true`, `revoked_reason` is always `""`,
> and `revoked_at` is always `null`. The `Session` model documents nine revoke
> reasons and no endpoint ever returns one.
>
> **Consequence:** do not build a `statusColumn(is_active)` or a nine-badge
> `revoked_reason` column on `/security` or on an account's session tab. Both
> would be columns of one constant value — furniture that implies the list shows
> history when it shows only the present. Model the list as _"your active
> devices"_, which is what it is. `revoked_reason` becomes renderable only if the
> backend adds a revoked-session view; it is open question 25.
>
> This corrects `.todo/implementation-admin.md` Phase 2, which asks for both.

## Enums

Every value is a distinct visual state. Do not collapse them.

```ts
export type AuthorityType = "superadmin" | "admin";

/**
 * Nine reasons — but see the warning above: no endpoint returns a revoked
 * session, so nothing renders these today.
 */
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

/** 17 values. Rendered on an account's authentication-activity tab (Phase 7). */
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
  | "mfa_reset";
```

`authority_type` is the complete set as of 2026-08-18. §9 asks that an unknown
value be treated defensively if the enum is later extended — so render an
unrecognised tier as itself rather than crashing or mapping it to `admin`.

## Endpoints

### Session — public

| Endpoint         | Method | Permission key                 | Send                                                             | Returns                         |
| ---------------- | ------ | ------------------------------ | ---------------------------------------------------------------- | ------------------------------- |
| `/auth/login/`   | POST   | `authenticate.session.login`   | `username`, `password`, `device_id`, `device_name?`, `otp_code?` | `SessionTokens` + nested `user` |
| `/auth/refresh/` | POST   | `authenticate.session.refresh` | `refresh` (dev only; prod sends the cookie and an empty body)    | `RefreshResult`                 |
| `/auth/logout/`  | POST   | `authenticate.session.logout`  | — (uses the access token)                                        | empty                           |

**`device_id` is client-generated and required.** An opaque string up to 255
chars — a UUID is recommended but **not server-validated**; any stable non-empty
string works. **Persist one per browser, generate it once, and reuse it on every
login from that browser.** One active session per device; **at most 3 active
devices**. Re-logging in on an existing `device_id` revokes and replaces that
device's session and uses **no new slot**; a new `device_id` when three are
active is a 409.

`device_name` is optional free text up to 255 chars and comes back on the
`Session` read shape.

**Login refusals are deliberately uniform.** Wrong password, unknown user,
blocked account and account lockout all return the same
`AUTH_CREDENTIALS_INVALID`. The lockout (django-axes) also returns that code —
**never a 429**. This is exactly the design `SIGN_IN_REFUSAL` already implements:
one sentence, every cause.

### User — self-service

| Endpoint                 | Method | Permission key                      | Send                               | Returns |
| ------------------------ | ------ | ----------------------------------- | ---------------------------------- | ------- |
| `/auth/me/`              | GET    | `authenticate.user.me`              | —                                  | `User`  |
| `/auth/password/change/` | POST   | `authenticate.user.change_password` | `current_password`, `new_password` | empty   |

**`password/change/` is permitted while `must_change_password` is true — it is
how the flag is cleared.**

> **A successful password change revokes every session, including the current
> one.** Treat a 200 as _"now redirect to sign-in"_, not as _"continue into the
> app"_. The refresh cookie is cleared in production.
>
> `.todo/implementation-admin.md` describes the forced-change screen as having
> "no route out of it except success" — which is right, and success is a bounce
> back to the door, not a landing on `/`.

**Password rules are Django's configured validators** — min length 12,
common-password, numeric-only, and user-attribute similarity. **The message text
is not enumerated in the contract**, so render `error.details.new_password`
verbatim. Do not write a client-side strength rule; it would reject credentials
the server accepts.

### MFA — self-service

| Endpoint             | Method | Permission key             | Send                       | Returns         |
| -------------------- | ------ | -------------------------- | -------------------------- | --------------- |
| `/auth/mfa/enroll/`  | POST   | `authenticate.mfa.enroll`  | —                          | `MfaEnrollment` |
| `/auth/mfa/verify/`  | POST   | `authenticate.mfa.verify`  | `code`                     | empty           |
| `/auth/mfa/disable/` | POST   | `authenticate.mfa.disable` | `current_password`, `code` | empty           |

> ### The field name for the authenticator code changes per endpoint
>
> **`login` takes `otp_code`. `mfa/verify` and `mfa/disable` take `code`.** Same
> six-digit value, different key. §3 calls this "by design". Sending the wrong
> key is a validation error, not an invalid-code error.

Four more things §3 and §7 pin down:

1. **The code is a 6-digit TOTP, 30-second period, replay-protected** — a code
   cannot be reused inside its own window. Retrying with the same code fails.
2. **`AUTH_MFA_INVALID` is 401 at `login` and 400 at `verify`/`disable`.**
   _Branch on the code string, never on the status alone._
3. **`enroll` returns the secret once.** Re-enrolling generates a new secret and
   invalidates any pending one. Render `otpauth_url` as a QR **and** show
   `secret` for manual entry, because there is no second chance.
4. **`verify` does not revoke the current session** — unlike `disable` and
   `password/change`. The token you enrolled with stays valid, so enrollment
   lands the user _in_ the app rather than back at the door.

**Ordering when an account has both forced gates:** password change **first**
(it revokes sessions, so re-login), **then** MFA enrollment. Enrollment is not
blocked while `must_change_password` is true, but that is the intended sequence.

**MFA does not touch the device/session model.** The `otp_code` is checked at
login only, after the password.

**One-step login is valid.** Sending `otp_code` on the _first_ `login` succeeds
in one call. The two-step form (`AUTH_MFA_REQUIRED` → resend) is what happens
when it is omitted. Both are supported — so a returning user whose browser has
an autofilled code never has to see the challenge screen.

Every `login` attempt — an MFA reject and each wrong-code retry included —
counts toward the per-username login throttle. A wrong `otp_code` does **not**
count toward the account lockout (that tracks passwords), but rapid retries hit
`RATE_LIMIT_EXCEEDED`.

### Own sessions — self-service

| Endpoint                 | Method | Permission key                | Send                          | Returns                                |
| ------------------------ | ------ | ----------------------------- | ----------------------------- | -------------------------------------- |
| `/auth/sessions/`        | GET    | `authenticate.session.list`   | —                             | `Session[]` (active only, unpaginated) |
| `/auth/sessions/revoke/` | POST   | `authenticate.session.revoke` | `session_id?`, `others_only?` | `RevokeResult`                         |

**Three behaviours from one endpoint**, and the plan only names one:

| Body                    | Effect                                                     |
| ----------------------- | ---------------------------------------------------------- |
| `{ session_id }`        | Revoke that one device                                     |
| `{ others_only: true }` | Revoke every session **except the current one**            |
| `{}`                    | Revoke **all** of your sessions — ends the current one too |

`others_only` is the "sign out everywhere else" control, and it is the one a
person actually reaches for after losing a laptop. A revoke that includes the
current session ends it — re-login required.

### Accounts — superadmin only

**An `admin` receives 403 from every endpoint in this group.** §7, verbatim: _"an
admin-portal client should not render account management at all for an admin
session."_ Nobody manages a superadmin via the API.

| Endpoint                            | Method | Permission key                      | Returns                                |
| ----------------------------------- | ------ | ----------------------------------- | -------------------------------------- |
| `/auth/users/`                      | GET    | `authenticate.user.list`            | paginated `User[]`                     |
| `/auth/users/`                      | POST   | `authenticate.user.create`          | **201** `AccountCreateResult`          |
| `/auth/users/<id>/`                 | GET    | `authenticate.user.read`            | `User`                                 |
| `/auth/users/<id>/`                 | PATCH  | `authenticate.user.update`          | `User`                                 |
| `/auth/users/<id>/block/`           | POST   | `authenticate.user.block`           | empty                                  |
| `/auth/users/<id>/restore/`         | POST   | `authenticate.user.restore`         | empty                                  |
| `/auth/users/<id>/reset-password/`  | POST   | `authenticate.user.reset_password`  | `PasswordResetResult`                  |
| `/auth/users/<id>/reset-mfa/`       | POST   | `authenticate.user.reset_mfa`       | empty                                  |
| `/auth/users/<id>/sessions/`        | GET    | `authenticate.user.list_sessions`   | `Session[]` (active only, unpaginated) |
| `/auth/users/<id>/sessions/revoke/` | POST   | `authenticate.user.revoke_sessions` | `RevokeResult`                         |
| `/auth/users/<id>/events/`          | GET    | `authenticate.user.list_events`     | paginated `AuthEvent[]`, newest-first  |

**Send (create):** `username` (required), `authority_type` (required — must be
the tier you manage, which only ever resolves to `"admin"`), `display_name`,
`full_name`, `email`, `phone` (optional), `password` (optional — **omit to
auto-generate a temporary one**).

> The contract's create/update field list prints `full_name` **twice**. There is
> one `full_name` field (§4 Models). Treat the duplicate as a doc typo and report
> it — open question 26.

**Send (update):** any of `display_name`, `full_name`, `email`, `phone`
(partial). **`username`, `authority_type` and account status are immutable
here** — so an account detail form must not render them as editable, and there
is no "change tier" action.

**Send (block):** `reason?`. **(reset-password):** `password?`.
**(restore / reset-mfa):** none. **(sessions/revoke):** `session_id?` — omit to
revoke all of the account's sessions. _Note: the admin variant has no
`others_only`; that is a self-service-only option._

**Scope is by tier, not ownership.** A superadmin manages _every_ admin, not only
ones they created. There is no per-creator ownership.

**Self is not manageable here.** Acting on your own id returns
`AUTH_USER_NOT_FOUND` (404) — you are not one tier below yourself. Own account is
`me`, `password/change`, `mfa/*`, `sessions/*`.

**`authority_type: "staff"` on create is a 400**, `VALIDATION_ERROR` with
`details.authority_type` — the value no longer exists. Not a 403.

**Side effects that revoke the target's sessions:** `block`, `reset-password`,
`reset-mfa`, `sessions/revoke`. `restore` reactivates and clears block metadata.
Every one of them writes an `AuthEvent`; `list`, `read`, `sessions` and `events`
write none.

## Error codes

Branch on the code, never the status.

| Code                        |    HTTP | Endpoint                         | Means                                                                        |
| --------------------------- | ------: | -------------------------------- | ---------------------------------------------------------------------------- |
| `AUTH_CREDENTIALS_INVALID`  |     401 | `login`                          | **Uniform**: wrong password, unknown user, blocked account, or lockout       |
| `AUTH_MFA_REQUIRED`         |     401 | `login`                          | Password correct, MFA on, no `otp_code` — resend with one                    |
| `AUTH_MFA_INVALID`          | **401** | `login`                          | Wrong or expired `otp_code`                                                  |
| `AUTH_MFA_INVALID`          | **400** | `mfa/verify`, `mfa/disable`      | Wrong or expired `code`                                                      |
| `AUTH_DEVICE_LIMIT_REACHED` |     409 | `login`                          | New device while 3 are active                                                |
| `AUTH_REFRESH_INVALID`      |     401 | `refresh`                        | Missing, unknown, or expired                                                 |
| `AUTH_REFRESH_REUSED`       |     401 | `refresh`                        | A retired token was replayed — **the whole device family is revoked**        |
| `AUTH_PASSWORD_INCORRECT`   |     400 | `password/change`, `mfa/disable` | `current_password` did not match                                             |
| `AUTH_PASSWORD_WEAK`        |     400 | `password/change`                | Messages in `details.new_password`                                           |
| `AUTH_PASSWORD_WEAK`        |     400 | `users/<id>/reset-password/`     | Messages in `details.password`                                               |
| `AUTH_MFA_ALREADY_ENROLLED` |     409 | `mfa/enroll`, `mfa/verify`       | MFA already active — skip enrollment                                         |
| `AUTH_MFA_NOT_ENROLLED`     |     400 | `mfa/verify`, `mfa/disable`      | No pending enrollment, or MFA is off                                         |
| `AUTH_MFA_MANDATORY`        |     403 | `mfa/disable`                    | A superadmin tried to disable mandatory MFA                                  |
| `AUTH_USER_NOT_FOUND`       |     404 | `users/<id>/*`                   | Outside the caller's managed tier, **or** does not exist, **or** is yourself |
| `AUTH_INVALID_AUTHORITY`    |     403 | `users/` create                  | An `authority_type` the caller may not create                                |
| `AUTH_USERNAME_TAKEN`       |     409 | `users/` create                  |                                                                              |
| `AUTH_SESSION_NOT_FOUND`    |     404 | both `sessions/revoke`           | Not one of that account's sessions                                           |
| `RATE_LIMIT_EXCEEDED`       |     429 | `login`, `refresh`               | Carries `Retry-After`                                                        |
| `AUTHENTICATION_REQUIRED`   |     401 | any protected                    | Includes a session that was revoked or expired                               |

**Throttles:** `login` 20/min/IP **and** 10/min/username; `refresh` 60/min/IP.
Neither threshold is exposed in a response header.

## Flows the UI must implement

Transcribed from §8, corrected against §7 where the stale flow file differs.

**First login after provisioning** — `login` (with `device_id`) →
`must_change_password: true` → `password/change/` → **all sessions revoked** →
back to `login` with the new password.

**Superadmin's mandatory MFA** — password change first, then `login` →
`mfa_enrollment_required: true` → `mfa/enroll/` → `mfa/verify/` → the flag
clears and the session **survives**.

**Login with MFA** — either send `otp_code` up front (one call), or omit it, take
`AUTH_MFA_REQUIRED`, and resend.

**Device limit** — `AUTH_DEVICE_LIMIT_REACHED` resolves by logging out one
device, or by re-logging in on an existing `device_id`. The screen has to say
which, because a person hitting this has no way to guess.

**Steady state** — access token in memory until a protected call 401s, then
`refresh`. On `AUTH_REFRESH_REUSED` / `AUTH_REFRESH_INVALID` the family is gone →
`login`. **Nothing decodes a token or schedules off `exp`; the only authority is
a 401.** `@peppermint/api-client` already implements this as single-flight.

**Recover a locked-out admin** (superadmin) — lost password →
`reset-password`; lost authenticator → `reset-mfa`; compromise → `block`, later
`restore`.

## Gaps & assumptions

Every item is echoed into `docs/backend/_project/OPEN-QUESTIONS.md`. **None is
resolved by guessing.**

1. **No MFA backup or recovery codes** — a deliberate concept decision. A user
   who loses their authenticator is reset by their manager; a superadmin only by
   `reset_superadmin_mfa` on the server. **The enrollment screen must say this
   out loud**, because the cost of losing the authenticator is not recoverable
   in-app.
2. **No self-profile-edit endpoint.** `me` is read-only and `users/<id>/*` is
   tier-below-only, so **an admin can change nothing about their own profile** —
   not email, not phone, not display name. The `/security` screen must say so,
   and must **not** render disabled inputs that imply a future save.
3. **The hierarchy is one rung.** Superadmin → admin. An admin manages no one.
   No one manages a superadmin. Never render a control implying otherwise.
4. **Compromise remediation is not one call.** `block`/`restore` alone **do not
   rotate credentials**. The account detail screen should offer a guided
   sequence — `reset-password` + `reset-mfa`, both of which revoke sessions —
   rather than implying `block` is sufficient.
5. **Production refresh transport is a browser HttpOnly cookie**, and there is no
   documented refresh transport for a non-browser production client. Confirm the
   exact production contract before the Phase 10 cutover.
6. **Session lists return active sessions only**, so nine `revoked_reason`
   values and the `is_active` / `revoked_at` fields are unreachable. Is a
   revoked-session view planned, or should the fields come off the read shape?
7. The §9 "central audit app not built" note is **stale** — `audit` exists and
   ships 3 endpoints. Its per-account `AuthEvent` rows and the central log are
   different surfaces; this note predates the central one.
8. The create/update field list prints `full_name` twice (doc typo).
9. **Base URL is not published.** Needed for Phase 10.

## The typed layer

Generated in **Phase 2** (`modules/core/auth`, `modules/core/security`) and
**Phase 7** (`modules/accounts`) — not now. Per decision 2 of the build plan
each ships `<name>.api.ts` with real signatures and stubbed bodies plus
`<name>.fixtures.ts`, and Phase 10 is the single cutover.

Two rules for when it is written:

- `must_change_password` and `mfa_enrollment_required` appear **both** on `User`
  and on the login response, and §4 says they always agree. Read them from one
  place — the store's `user` — so a screen cannot branch on a stale copy.
- `device_id` belongs in `auth.storage.ts` next to the remembered username, for
  the same reason: it is a per-browser value that `localStorage` may refuse to
  store, and **losing it burns one of three device slots**. Every read and write
  must be wrapped, and a failure to persist has to fall back to a fresh id
  rather than crashing the door.
