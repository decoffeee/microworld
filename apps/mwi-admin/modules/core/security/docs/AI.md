# Security Module AI Map

## Purpose

`/security` — **your own account**, and nobody else's.

The self-service half of `authenticate`: edit your name and phone, change your
password, turn two-factor sign-in on or off and manage its backup codes, and see
or end the devices you are signed in on. Every call acts on **the caller**, which is why none of them takes
an id.

Managing _other_ people is `/accounts` — superadmin-only, eleven endpoints, a
different module. The two are never mixed: §7 says acting on your own
id through `users/<id>/*` returns `AUTH_USER_NOT_FOUND` (404), because _"you are
not one tier below yourself"_.

## Module type

`[CUSTOM]`. No list with modal CRUD and no `DataTableShell` route, so neither
shell applies. It is a Settings page (`.claude/DESIGN.md` Part 5D) built from
`FormSection` + `FormWrapper` + a plain `Table`.

## Route

| Route       | `app/` file                     | Renders          |
| ----------- | ------------------------------- | ---------------- |
| `/security` | `app/(admin)/security/page.tsx` | `ModuleSecurity` |

Inside `(admin)`, so it is behind the one gate and inside the admin chrome.

## The four sections, in order

| #   | Section            | Endpoints                                                                        | Shape                                                               |
| --- | ------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1   | Your details       | `GET /auth/me/` · `PATCH /auth/me/`                                              | username + email as text; name, full name, phone in a `FormWrapper` |
| 2   | Password           | `POST /auth/password/change/`                                                    | `FormWrapper`                                                       |
| 3   | Two-factor sign-in | `POST /auth/mfa/{enroll,verify,disable}/` · `GET`/`POST /auth/mfa/backup-codes/` | three states in one section, plus the backup-codes card             |
| 4   | Your devices       | `GET /auth/sessions/` · `POST /auth/sessions/revoke/`                            | `Table`, ≤ 3 rows                                                   |

**Not ordered by risk descending.** Layer 2's risk table is about fields inside
a form; across sections the useful order is the operator's likely intent, and
somebody opening this page is far more often changing a password than auditing
devices.

## Files

| File                            | Holds                                                                                  |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| `security.tsx`                  | The four `FormSection`s and the one loading gate                                       |
| `security.constants.ts`         | Every sentence that states a contract limit                                            |
| `security.types.ts`             | `ModuleSecurityProps` — takes none, deliberately                                       |
| `components/profile-card/`      | Username + email (verified / pending) as text; the `PATCH me` form for the other three |
| `components/password-section/`  | The change form + the revokes-everything warning                                       |
| `components/mfa-section/`       | Off → `MfaSetupFlow` → on, and the disable modal                                       |
| `components/backup-codes-card/` | Codes left (a warning at ≤ 3), and the regenerate modal                                |
| `components/devices-section/`   | The table and the **three** revoke modes                                               |

It owns **no API layer and no hooks of its own.** Everything comes from
`@/modules/core/auth`, because these are the same endpoints the door uses and a
second copy is how two callers of one endpoint drift apart.

## Known risks — read before editing

**1. Three fields are editable; the rest is text.**
`PATCH me` (1.6.0) takes `display_name`, `full_name` and `phone`. Username and
tier are immutable, and **email is not changed here** (owner decision) — it is
text with a verified / pending line and `PROFILE_EMAIL_NOTE` (or the
superadmin variant) naming who can change it. **Do not render disabled
inputs** for those. The form is keyed by the saved values, so a save reseeds it.

**2. There is no status column on the devices table, and adding one is wrong.**
§3: both session endpoints return **active sessions only**. So `is_active` is
always `true`, `revoked_reason` always `""` and `revoked_at` always `null` in
every response. The model documents nine revoke reasons and no endpoint returns
one. A status column would hold a single constant value **and** imply that this
list shows history — so an operator looking for _why_ a device disappeared would
search a table that structurally cannot answer. Open question 36.

**3. The revoke endpoint has three modes and the UI offers all three.**
`{ session_id }` · `{ others_only: true }` · `{}`. The middle one — _sign out
everywhere else_ — is the one a person reaches for after losing a laptop, and it
is the one the build plan omitted. Do not remove it.

**4. Only revoking _this_ device is confirmed.**
The others are reversible by signing in again — frequent and cheap, so a plain
button (Part 3's modifier: speed outranks clarity for safe, reversible acts).
Revoking the current session ends the session you are reading it in, which is the
one irreversible-from-here act on the screen.

It uses `modals.openConfirmModal`, **not** `openReasonConfirmModal`: the
framework primitive demands a reason of ≥ 10 characters and this endpoint takes
**no reason**. Asking for a sentence that goes nowhere, on an action you perform
on yourself, is friction with no recipient.

**5. A password change and an MFA disable both revoke every session.**
§7. Both end at `/sign-in`, and both say so **before** the button. Without that,
the operator lands on the door and reports it as a bug. The success
notifications survive the redirect deliberately — they are the only explanation
that reaches the new page.

**6. MFA setup is not a modal; regenerating backup codes is, and it locks.**
The secret and the backup codes are each returned **once**. Setup
(`MfaSetupFlow` from `core/auth`) takes over the section instead of a modal that
a stray Escape would dismiss. Regenerating is a modal because it is rare and
needs password + code — but once the new codes are on screen it cannot be
closed by Escape, a click outside or a close button; only "I've saved them".

**7. Disabling MFA _is_ a modal.**
Rare, dangerous, needs a password and a live code. That is the case for
deliberate friction, and a dialogue that can be abandoned is the right amount.

**8. The owner has no turn-off control, and it is hidden rather than disabled.**
`disable` is refused for a superadmin (`AUTH_MFA_MANDATORY`, 403).
`MFA_MANDATORY_NOTE` replaces the control. A disabled switch would invite a
click and then have to explain itself.

**9. The current device is matched by `device_id`, not by heuristics.**
The server does not mark which session is yours, but it echoes the `device_id`
this browser sent at login — so `readOrCreateDeviceId()` gives an exact match.
Guessing from the user agent or the newest `last_used_at` would mislabel a row,
and the label is what decides whether a button signs _you_ out.

**10. Every section fails independently.**
Four surfaces, four loading states, four error states. A failed device list must
not blank the password form; on a flaky connection the difference between "one
section could not load" and "the page is broken" is the difference between a
usable screen and a reload.

## What not to touch

- The text rendering of username and email on the profile card — risk 1.
- The absence of a status or `revoked_reason` column — risk 2.
- The `others_only` control — risk 3.
- The confirmation on revoking the current device — risk 4.
- The two warnings about session revocation — risk 5.
- The hooks. They live in `@/modules/core/auth` because the door uses the same
  endpoints. A local copy is a second place for the redirect-on-success to be
  wrong.
