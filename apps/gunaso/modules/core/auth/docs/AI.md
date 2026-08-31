# AI Map — auth

## What this is

Sign-in and forced password renewal, plus the session hooks every other module
borrows. A `MultiPageModule` with two routes **outside** the `(staff)` group,
because there is no navigation to offer someone who is not signed in.

| File                                        | Role                                                                            |
| ------------------------------------------- | ------------------------------------------------------------------------------- |
| `auth.api.ts`                               | **the integration seam** — `/api/v1/auth/*`                                     |
| `auth.fixtures.ts`                          | two accounts; delete when the endpoints land                                    |
| `auth.hooks.ts`                             | `useSignIn`, `useChangePassword`, `useSessions`, `useSessionUser`, `useSignOut` |
| `auth.constants.ts`                         | the refusal sentence and the four session notices                               |
| `auth.schema.ts`                            | sign-in (presence only) and password change                                     |
| `auth.types.ts`                             | `SessionUser`, `AccountSession`                                                 |
| `pages/sign-in/`, `pages/password-renewal/` | the two routes                                                                  |
| `components/`                               | `AuthFrame`, `SignInFields`, `PasswordFields`                                   |

`PasswordFields` is exported because `modules/core/settings` renders the same
three fields — the act is identical, only the framing differs.

`AuthFrame` is no longer a layout. The emblem header, the centred column and the
footer band live in `AuthShell` (`@peppermint/admin`), shared with the console;
this file supplies only what must differ — the national emblem, the ministry
line, and the product name. Change the geometry there, not here.

The sign-in heading is `"Sign in to"`, not `"Sign in"`: the shell draws the
product name as the heading's accented second line, and the two lines are one
sentence.

## Fixture accounts

- `r.shrestha` / `gunaso` — an ordinary staff sign-in
- `new.operator` / `gunaso` — carries `mustChangePassword`, so it lands on the
  renewal screen

The second exists so the forced-renewal branch is reachable without editing
code. An unexercised branch is an unbuilt one.

## Four decisions that look like bugs and are not

**One refusal sentence for five causes.** Wrong password, unknown username, an
account still provisioned, one locked, one disabled — all produce
`SIGN_IN_REFUSAL`. The backend distinguishes them; this screen must not.
Distinguishing them turns the form into an oracle that enumerates real accounts
and their lock state without a single successful sign-in. The cost lands on an
operator whose account was disabled this morning, which is what the recovery
line in that constant is for.

**No `persist` middleware on `stores/authStore.ts`.** A refresh token in
`localStorage` makes every XSS a permanent session theft, and this application
holds citizens' confidential identities. A reload signing the operator out is
the accepted trade; the fix when it stops being acceptable is an HttpOnly cookie
set by the backend — which the API already supports in production transport —
not `localStorage`.

**`mustChangePassword` is enforced by the portal, not the server.** The API
serves every endpoint to a flagged account. `useSignIn` routes on it and
`LayoutStaff` re-checks it. Removing either opens the whole portal to an account
holding a password an administrator typed.

**Sign-out clears the local session whether or not the server call succeeds.** A
failed logout that leaves the operator apparently signed in is the worse of the
two failures at a shared counter terminal.

## The refresh contract

Lives in `lib/api.ts`, not here, but it constrains this module.

`configureApiClient` serialises refreshes into one in-flight call. That is
**correctness, not optimisation**: the backend reads two concurrent refreshes of
one token as a _replay_ and revokes the whole session. Never add a second
refresh path.

Nothing decodes a token to decide liveness. Every access token names a
server-side session row, and a token whose `exp` is still in the future can be
rejected because that row was revoked, expired, or displaced by a sixth sign-in.
The only authority is a 401 — and only `AUTHENTICATION_FAILED` warrants a
refresh-and-retry; any other code goes straight to sign-in.

## Output contract

Both pages: **loading** is the submit button's pending state;
**request-failed** is the inline alert on sign-in and a notification on renewal,
with the form still filled — which is the retry. Empty / no-results /
permission-denied / read-only / archived / conflicting-edits are **N/A**:
neither page reads a collection, and the one record each owns does not exist yet.

## Do not do

- Do not surface the server's reason for a sign-in refusal.
- Do not add a password-reset link — there is no self-service reset, and the
  copy says so rather than linking to a page that says it.
- Do not add a `persist` middleware to the token store.
- Do not schedule a refresh off a token's `exp`.
- Do not add a "sign out everywhere" control — changing the password is the only
  act that does that, and a button quietly meaning that would be a lie.
