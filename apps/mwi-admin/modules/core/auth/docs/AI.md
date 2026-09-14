# Auth Module AI Map

## Purpose

The door, and the two gates a fresh account must clear before it can reach any
screen.

| Route                    | Answers                                                         |
| ------------------------ | --------------------------------------------------------------- |
| `/sign-in`               | Are you who you say you are?                                    |
| `/force-password-change` | This account still has its issued password — what should it be? |
| `/mfa-enroll`            | How do we prove it is you next time?                            |

**There is no registration, no invitation, and no forgot-password flow.**
`authenticate` §1 is explicit. Accounts are provisioned superadmin → admin; the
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

Every path is a constant in `auth.constants.ts`. Three surfaces redirect between
them — `useSessionStart`, `LayoutAdmin` and `LayoutForced` — and a typo in any
direction strands somebody who is already locked out.

### Two routes that deliberately do not exist

**`/forgot-password`** — deleted, not rewritten. `authenticate` publishes no
self-service reset, so the route the clone shipped promised an email that
nothing sends. A whole route for one sentence is furniture; the sentence
(`NO_SELF_SERVICE_RESET`) sits under the sign-in button and names **who** can
help. Gone with it: `forgot-password-fields`, `reset-acknowledgement`,
`forgotPasswordSchema`, `requestPasswordReset`, `useRequestPasswordReset`,
`resetRequestFixture` and both reset constants.

**`/mfa-challenge`** — never built. §3: _"you may send `otp_code` on the FIRST
`login` and succeed in one call."_ So the challenge is a step revealed **in
place** on the sign-in screen. A route would mean holding a password across a
navigation to ask one question, and it would make the one-call login — the
common case, when a browser autofills the code — impossible to express.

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

**In development this always fails**, because the credential comes back in the
response body rather than a cookie. A reload signs you out. That difference
belongs to the contract (§3), not to this app. Production behaviour is open
question 33 — confirm it before the Phase 10 cutover.

## Files

| File                                 | Holds                                                                                                                                                                                                           |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.types.ts`                      | `User`, `Session`, `AuthEvent`, `MfaEnrollment`, `SignInResult`, the enums, the four form-value shapes                                                                                                          |
| `auth.constants.ts`                  | Every string, the `AuthErrorCode` union, `authErrorCode`/`authErrorDetails`, `AUTH_ERROR`                                                                                                                       |
| `auth.storage.ts`                    | The remembered username **and `device_id`**                                                                                                                                                                     |
| `auth.schema.ts`                     | Zod — presence only, except the six-digit code                                                                                                                                                                  |
| `auth.api.ts`                        | The API seam. Real signatures, stubbed bodies, the `api` call in each docblock                                                                                                                                  |
| `auth.fixtures.ts`                   | The stand-in server + four demo accounts. **Delete on go-live**                                                                                                                                                 |
| `auth.hooks.ts`                      | `useSignIn`, `useSessionRestore`, `useSessionUser`, `useSignOut`, `useChangePassword`, `useMfaEnroll`/`Verify`/`Disable`, `useSessions`, `useRevokeSessions`, `landingFor`, `signInRefusalFor`, `isMfaRequired` |
| `components/auth-frame/`             | `AuthShell` + the mark, masthead, product name, panel                                                                                                                                                           |
| `components/auth-aside/`             | The 60% brand panel — the statement, on dot-grid paper                                                                                                                                                          |
| `components/sign-in-fields/`         | Two icon-only fields, the revealed code step, remember, submit                                                                                                                                                  |
| `components/code-field/`             | The shared six-digit `PinInput`                                                                                                                                                                                 |
| `components/password-change-fields/` | The three password fields + the server's strength list                                                                                                                                                          |
| `components/mfa-enrol-panel/`        | The QR, the manual key, the no-backup-codes warning                                                                                                                                                             |
| `components/refusal-alert/`          | The one-line refusal, under the submit button                                                                                                                                                                   |
| `components/legal-note/`             | Terms + Privacy, as names or links depending on the hrefs                                                                                                                                                       |

The Microworld mark is **not** in this module — it is
`@/components/microworld-mark`, because the admin navbar shows it too. The QR is
`@/components/qr-code`, for the same reason in reverse: it is a drawing, not an
auth concern.

## Known risks — read before editing

**1. The single refusal sentence is a security property, not copy.**
A wrong password, an unknown username, a blocked account and a lockout produce
the _same words_. §7 says login errors _"are deliberately uniform"_ and all four
return `AUTH_CREDENTIALS_INVALID`. Distinguishing them turns the form into an
oracle that enumerates real accounts without one successful sign-in. Do not
"improve" the error by passing the server's message through.

**2. Two rejections _are_ named, and only because the password already passed.**
`AUTH_DEVICE_LIMIT_REACHED` and `AUTH_MFA_INVALID` both arrive _after_ the
credential was accepted, so naming them reveals nothing about whether the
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

**6. A password change and an MFA disable revoke every session; `verify` does
not.**
§7. Both of the first two end at `/sign-in` and say so before the button. The
third leaves the session alive, which is exactly what lets the forced enrolment
gate land the operator _in_ the app — and is why the contract asks for the
password change first.

**7. `device_id` is required on every login, and losing it burns a slot.**
Client-generated, not server-validated, persisted in `localStorage`. **One
session per device, three devices maximum.** A _new_ id while three are active is
a 409; re-using an existing one replaces that device's session and costs no
slot. Every storage call is wrapped — `localStorage` **throws** in Safari private
mode — and a blocked write still returns a usable id, so such a browser burns a
slot per sign-in rather than being unable to sign in at all.

**8. Enrolment is a mutation, not a query, and it runs once.**
`POST /auth/mfa/enroll/` creates a pending TOTP device and **invalidates any
previous pending one**. A `useQuery` would refetch on a remount or a window
focus and silently generate a second secret while the first QR was on screen —
so the operator would scan a secret the server had already discarded.

**9. The secret is shown once, so both forms of it are shown.**
QR **and** plain key. The QR alone strands anyone whose authenticator is on the
same machine as the browser; the key alone is six taps on a phone. The
`otpauth://` link is offered third, for the same-device case.

**10. There are no MFA backup codes, and the screen says so.**
§9, a deliberate concept decision. Every comparable product hands out backup
codes, so their absence is not something anybody thinks to check — and the cost
of finding out later is an account that needs another human, or for the owner
somebody with server access. It is stated at the one moment the person is
looking at a secret they could still write down.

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

**15. The demo credentials are on screen.**
`auth.fixtures.ts` holds four accounts — `admin`, `newbie` (forced password
change), `owner` (superadmin with MFA), `crowded` (device limit) — and the
sign-in footer posts them. **Delete only the credential block** in the same
commit as the fixture file. The legal note above it stays.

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
