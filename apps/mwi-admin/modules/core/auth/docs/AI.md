# Auth Module AI Map

## Purpose

The door, and the two gates a fresh account must clear before it can reach any
screen.

| Route                    | Answers                                                         |
| ------------------------ | --------------------------------------------------------------- |
| `/sign-in`               | Are you who you say you are?                                    |
| `/force-password-change` | This account still has its issued password — what should it be? |
| `/mfa-enroll`            | How do we prove it is you next time?                            |
| `/reset-password`        | You followed a reset link — what is the new password?           |

**There is no registration and no invitation.** `authenticate` §1 is explicit. Accounts are provisioned superadmin → admin; the
first superadmin comes from `python manage.py bootstrap_superadmin` on the
server.

## Module type

`[CUSTOM]`. Pre-auth: `AuthShell`, not `AdminShell`; no entity, no list, no
table. Two of its three routes exist only to be escaped from.

## Routes

| Route                    | `app/` file                                   | Page                        | Layout                    |
| ------------------------ | --------------------------------------------- | --------------------------- | ------------------------- |
| `/sign-in`               | `app/sign-in/page.tsx`                        | `ModuleSignIn`              | root only — no gate       |
| `/force-password-change` | `app/(forced)/force-password-change/page.tsx` | `ModuleForcePasswordChange` | `app/(forced)/layout.tsx` |
| `/mfa-enroll`            | `app/(forced)/mfa-enroll/page.tsx`            | `ModuleMfaEnroll`           | same                      |
| `/reset-password`        | `app/reset-password/page.tsx`                 | `ModuleResetPassword`       | root only — no gate       |

Every path is a constant in `auth.constants.ts`. Three surfaces redirect between
them — `useSessionStart`, `LayoutAdmin` and `LayoutForced` — and a typo in any
direction strands somebody who is already locked out.

### Forgot password — a modal and a landing page (`authenticate` 1.6.0)

"Forgot password?" on the sign-in form opens `ForgotPasswordModal`, which posts
`password/reset/` and **always gives the same answer** (`RESET_REQUEST_SENT`) —
the server never says whether the account exists. Only a rate limit or a network
failure is told apart.

The email links to `/reset-password#token=…`. The token is in the **fragment**,
so it never reaches a server log. `ModuleResetPassword` reads it once
(`reset-password.utils.ts`, cached at module scope), clears it with
`history.replaceState`, and sends no referrer (`next.config.ts`). **Opening the
link changes nothing** — the `POST password/reset/confirm/` is behind the
button. Success signs out every device; the next sign-in still needs the
authenticator or a backup code.

> **Known gap.** A reset link is only sent to a **verified** email, and an
> email is only verified by opening the link `/verify-email` handles — a route
> this app does not have (excluded with customer auth). Until it exists, every
> address stays unverified and the modal's request sends nothing. The same gap
> means an email change in Accounts stays pending.

### A route that deliberately does not exist

**`/mfa-challenge`** — never built. §3: _"you may send `otp_code` on the FIRST
`login` and succeed in one call."_ So the challenge is a step revealed **in
place** on the sign-in screen — a six-digit code, or "Use a backup code instead"
(`backup_code`, 10 characters). A route would mean holding a password across a
navigation to ask one question.

## The gates

Three layouts, and each one answers a different question. **Do not add a
fourth.**

| Layout                  | Guards                     | Behaviour                                                                           |
| ----------------------- | -------------------------- | ----------------------------------------------------------------------------------- |
| `layouts/admin-layout`  | everything under `(admin)` | restore → no token? `/sign-in` → forced flag? that gate → render                    |
| `layouts/forced-layout` | `(forced)`                 | restore → no token? `/sign-in` → `landingFor(user) !== pathname`? go there → render |
| —                       | `/sign-in`                 | none. It is the destination.                                                        |

**`landingFor(user)` is the single source of the order.** It reads the two forced
flags and returns the route the account belongs on. All three of the door, the
admin gate and the forced gate call it, so none of them can disagree.

The order — **password change first, then MFA** — is the contract's, not a
preference. §7: the change _"revokes all of the user's sessions"_, so it has to
happen before the thing that does not. A freshly provisioned superadmin carries
both flags, and `LayoutForced` moves them to the right one even if they type the
other into the address bar.

### Boot-time session restore

`useSessionRestore` makes **one** `POST /auth/refresh/` on a cold load. In
production the refresh credential is a `Secure; HttpOnly; SameSite` cookie the
browser sends by itself, so the app can recover a session **without ever having
held a secret** — `authStore` still persists nothing.

`restore` is a three-state: `idle` → `pending` → `settled`. The third state is
what the gate needs and a boolean could not give it: _"ask me again in a
moment"_. Without it, a signed-in operator is bounced to the door on every
reload, in the window before the restore answers.

`"settled"` means **attempted**, not succeeded. A failed restore settles, and the
gate then does exactly what it did before the restore existed.

### Mid-session refresh, and keeping the operator's place

The same cookie keeps a session alive past the 15-minute access token: `lib/api.ts`
sets `cookieRefresh: true`, so the API client's 401 refresh posts an **empty
body** when no refresh token is held (always, in staging and production) instead
of giving up. Before this, the first expired token signed everyone out.

When a session is lost anyway — the API client's auth failure, or the admin gate
on a cold load — the door is reached through `signInHref(path)`
(`auth.utils.ts`), which carries the page as `?next=`. `useSessionStart` goes
there after sign-in unless a forced gate applies. `returnPathFrom` accepts only a
same-origin path and never `/sign-in`; a deliberate sign-out carries nothing.

The two forced gates pass `allowSignOut` to `AuthFrame`, which adds "Sign out" to
the header band: the person is signed in there but cannot reach the console's own
sign-out.

**In development this always fails**, because the credential comes back in the
response body rather than a cookie. A reload signs you out. That difference
belongs to the contract (§3), not to this app. Production behaviour is open
question 33 — confirm it on the first production deploy.

### The gate refusals mid-session

A session that is already in the app can be sent to a gate by the server — an
admin reset the password, say. `AUTH_PASSWORD_CHANGE_REQUIRED` /
`AUTH_MFA_ENROLLMENT_REQUIRED` (403) are caught once, by the response
interceptor in `lib/api.ts`, which hard-navigates to the gate.

## Files

| File                                 | Holds                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.types.ts`                      | `User`, `Session`, `AuthEvent`, `MfaEnrollment`, `BackupCodes`, `BackupCodesStatus`, `SignInResult`, the enums, the form-value shapes                                                                                                                                                                                                                                                                                                         |
| `auth.constants.ts`                  | Every string, the `AuthErrorCode` union, `authErrorCode`/`authErrorDetails`, the route paths. Imports only types — `lib/api.ts` and `app-providers.tsx` import it **by path**                                                                                                                                                                                                                                                                 |
| `auth.utils.ts`                      | `signInHref` / `returnPathFrom` / `returnPathFromLocation` — the `?next=` return path, same-origin only                                                                                                                                                                                                                                                                                                                                       |
| `auth.storage.ts`                    | The remembered username **and `device_id`**                                                                                                                                                                                                                                                                                                                                                                                                   |
| `auth.schema.ts`                     | Zod — presence only, except the six-digit code, the backup code (`[a-z2-7]{10}` after dropping spaces and dashes) and the profile limits                                                                                                                                                                                                                                                                                                      |
| `auth.api.ts`                        | Every `authenticate` self-service call: login, refresh, me / `PATCH me`, password change / reset / reset-confirm, MFA enrol / verify / disable / backup codes, sessions                                                                                                                                                                                                                                                                       |
| `auth.hooks.ts`                      | `useSignIn`, `useSessionRestore`, `useSessionUser`, `useSignOut`, `useChangePassword`, `useMfaEnroll`/`Verify`/`Disable`, `useFinishMfaSetup`, `useBackupCodesStatus`, `useRegenerateBackupCodes`, `useUpdateMe`, `useRequestPasswordReset`, `useConfirmPasswordReset`, `useSessions`, `useRevokeSessions`, `landingFor`, and the refusal tables (`signInRefusalFor`, `mfaPasswordRefusalFor`, `mfaCodeRefusalFor`, `resetConfirmRefusalFor`) |
| `components/auth-frame/`             | `AuthShell` + the mark, masthead, product name, panel                                                                                                                                                                                                                                                                                                                                                                                         |
| `components/auth-aside/`             | The 60% brand panel — the statement, on dot-grid paper                                                                                                                                                                                                                                                                                                                                                                                        |
| `components/sign-in-fields/`         | Two icon-only fields, the revealed code / backup-code step, remember, "Forgot password?", submit                                                                                                                                                                                                                                                                                                                                              |
| `components/forgot-password-modal/`  | The reset request — one answer for every account                                                                                                                                                                                                                                                                                                                                                                                              |
| `components/code-field/`             | The shared six-digit `PinInput`                                                                                                                                                                                                                                                                                                                                                                                                               |
| `components/password-change-fields/` | The three password fields + the server's strength list                                                                                                                                                                                                                                                                                                                                                                                        |
| `components/mfa-setup-flow/`         | Password → QR + code → backup codes. Shared by `/mfa-enroll` and `/security`                                                                                                                                                                                                                                                                                                                                                                  |
| `components/mfa-enrol-panel/`        | The QR, the manual key, the otpauth link                                                                                                                                                                                                                                                                                                                                                                                                      |
| `components/backup-codes-panel/`     | The ten codes, shown once: copy, download `.txt`, "I've saved them"                                                                                                                                                                                                                                                                                                                                                                           |
| `components/refusal-alert/`          | The one-line refusal, under the submit button                                                                                                                                                                                                                                                                                                                                                                                                 |
| `components/legal-note/`             | Terms + Privacy, as names or links depending on the hrefs                                                                                                                                                                                                                                                                                                                                                                                     |
| `pages/reset-password/`              | `ModuleResetPassword` + the fragment reader (`reset-password.utils.ts`)                                                                                                                                                                                                                                                                                                                                                                       |

The door has no logo graphic — its lockup is the `microworld.np` wordmark,
`APP_MASTHEAD` in `auth.constants.ts`. The QR is `@/components/qr-code`: it is a
drawing, not an auth concern.

## Known risks — read before editing

**1. The single refusal sentence is a security property, not copy.**
A wrong password, an unknown username, a blocked account and a lockout produce
the _same words_. §7 says login errors _"are deliberately uniform"_ and all four
return `AUTH_CREDENTIALS_INVALID`. Distinguishing them turns the form into an
oracle that enumerates real accounts without one successful sign-in. Do not
"improve" the error by passing the server's message through.

**2. A few rejections _are_ named, and only because the password already passed
(or nothing was checked).**
`AUTH_DEVICE_LIMIT_REACHED`, `AUTH_MFA_INVALID` and `AUTH_MFA_LOCKED` (429, five
bad codes → 15 minutes) arrive _after_ the credential was accepted;
`RATE_LIMIT_EXCEEDED` says nothing about the account. Naming them reveals nothing
about whether the account exists, so naming them reveals nothing about whether the
account exists. `signInRefusalFor` owns the whole table — add to it there, never
at a call site.

**3. `AUTH_MFA_REQUIRED` is not a failure, and this is why sign-in does not use
`useAppMutation`.**
It means the password was correct and the account has MFA on — §3 documents
one-call and two-call logins as equally valid. `useAppMutation` notifies on
**every** rejection (_"there is no silent-error mode"_), and no `errorMessage`
suppresses it. A red toast, while the screen quietly reveals a code field, tells
the operator they got something wrong when they did not. So `useSignIn` uses
`useMutation` directly and the screen owns every message inline. **It is the one
mutation in the app that does this, and the reason is documented on the hook.**

**4. The MFA field name changes per endpoint.**
`otp_code` at `login`; **`code`** at `mfa/verify` and `mfa/disable`. §3 calls the
split "by design". `auth.api.ts` owns the mapping so a form field is named once.

**5. `AUTH_MFA_INVALID` is 401 at login and 400 at verify.**
Branch on the **code string**, never the status alone.

**6. A password change, a reset and an MFA disable revoke every session;
`verify` keeps this one.**
§7. The first three end at `/sign-in` and say so before the button. `verify`
(1.7.0) signs out every **other** device but keeps this session, which is what
lets the forced enrolment gate land the operator _in_ the app. The session user
is re-read only after "I've saved them" (`useFinishMfaSetup`) — re-reading it
earlier would let the gate navigate away from codes that are never shown again.

**7. `device_id` is required on every login, and losing it burns a slot.**
Client-generated, not server-validated, persisted in `localStorage`. **One
session per device, three devices maximum.** A _new_ id while three are active is
a 409; re-using an existing one replaces that device's session and costs no
slot. Every storage call is wrapped — `localStorage` **throws** in Safari private
mode — and a blocked write still returns a usable id, so such a browser burns a
slot per sign-in rather than being unable to sign in at all.

**8. Enrolment is a mutation, not a query, and it needs the password.**
`POST /auth/mfa/enroll/` takes `current_password` (1.7.0), creates a pending TOTP device and **invalidates any
previous pending one**. A `useQuery` would refetch on a remount or a window
focus and silently generate a second secret while the first QR was on screen —
so the operator would scan a secret the server had already discarded.

**9. The secret is shown once, so both forms of it are shown.**
QR **and** plain key. The QR alone strands anyone whose authenticator is on the
same machine as the browser; the key alone is six taps on a phone. The
`otpauth://` link is offered third, for the same-device case.

**10. Backup codes are shown once and live only in component state.**
Ten codes come back from `verify` and from regenerating (`POST
mfa/backup-codes/`, password + code). They are never returned again, so the
panel will not let the operator leave without ticking "I've saved them", and
nothing writes them to storage, the query cache or the URL. Each works once at
sign-in, in place of the authenticator.

**11. Password rules are the server's, rendered verbatim.**
§9: the validators are Django's and _"the precise message text is returned in
`error.details.new_password`"_. **No client-side strength rule and no meter** —
either would reject credentials the server accepts, and a meter that says
"strong" about a rejected password is worse than none.

**12. `confirm_password` is client-only and is not a redundancy.**
The endpoint takes two fields. The third exists because success revokes every
session: the next thing that happens is a redirect to the door, where a mistyped
new password the person never typed twice has locked them out. The server cannot
catch that. This is the only place it can be caught.

**13. The refusal is held in local state, not read off the mutation.**
`mutation.error` survives into the next attempt and would leave a stale refusal
above a form already corrected.

**14. `useFormInstance` throws in the component that renders `FormWrapper`.**
That is why every field set is a separate component.

**15. The reset token is single-use and leaves the address bar at once.**
Never move it into a query param, state that outlives the page, or a request
fired on load — a link preview or a prefetch would spend it.

## What not to touch

- `SIGN_IN_REFUSAL` and the uniformity behind it — risk 1.
- `signInRefusalFor` as the single message table — risk 2.
- `useSignIn`'s plain `useMutation` — risk 3. Converting it to `useAppMutation`
  re-introduces a red toast on a successful protocol step.
- `landingFor` as the single source of gate order — see The gates.
- The `restore` three-state. A boolean cannot express "not yet".
- `formClearOnSuccess={false}` on any of these forms. A form must keep its
  values through a failed attempt.
- `TERMS_HREF` / `PRIVACY_HREF` set to a placeholder path. They are `undefined`
  because the documents do not exist, and `LegalNote` renders names instead of
  links while that is true.
- `persist` on `authStore`. The restore uses a cookie the app cannot read; that
  is the whole point.
- The module's `index.ts` surface. `authStore` imports `User` from it and both
  gates import the hooks; widening it widens what they can reach.
