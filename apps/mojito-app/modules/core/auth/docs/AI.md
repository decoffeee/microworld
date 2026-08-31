# Auth Module AI Map

## Purpose

The door. Two screens: sign in (a provider, or a username and password), and ask
for a password-reset link.

There is no registration, no MFA, and no forced renewal. Not "not yet wired" —
absent. Do not add a control for either without a requirement.

**Password reset and provider sign-in used to be on that absent list.** They were
added on request, and both are fixture-backed exactly like the password path —
real function signatures in `auth.api.ts`, stubbed bodies, a stand-in server in
`auth.fixtures.ts`.

## Module type

MultiPageModule (`pages/` subfolder, two pages in it).

## Routes

| Route              | `app/` file                    | Page                   |
| ------------------ | ------------------------------ | ---------------------- |
| `/sign-in`         | `app/sign-in/page.tsx`         | `ModuleSignIn`         |
| `/forgot-password` | `app/forgot-password/page.tsx` | `ModuleForgotPassword` |

Both paths are constants — `SIGN_IN_PATH`, `FORGOT_PASSWORD_PATH` in
`auth.constants.ts` — because the two screens link to each other in both
directions and a typo strands somebody who is already locked out.

## The shape of the door

Both screens are one 40/60 split: a 40% form column on the left, a 60% brand
panel on the right. That comes from `AuthShell`'s `aside` prop
(`@peppermint/admin`) — passing `aside` is what selects the split layout and the
left alignment that goes with it; there is no variant to set. `AuthFrame` passes
it on every screen, so a person moving from sign-in to reset does not feel the
page change shape.

**Nothing in the panel is load-bearing.** `AuthShell` drops it entirely below
`md`, and nothing repeats it. It is brand atmosphere; the mark, masthead,
heading, form, and footer all live in the column that always renders.

## Entry files

- `pages/sign-in/sign-in.tsx` — owns the `FormWrapper`, the provider handler,
  and the single refusal slot both paths report into.
- `pages/forgot-password/forgot-password.tsx` — owns the form/acknowledgement
  swap and the submitted values held for "Send it again".
- `index.ts` — the module's public surface. Only what's here is importable from
  `@/modules/core/auth`.

## Files

| File                                 | Holds                                                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `auth.types.ts`                      | `SessionUser`, `SignInValues`, `ForgotPasswordValues`, `SignInResult`, `AuthProvider`, `AuthSlide`          |
| `auth.constants.ts`                  | Refusals, brand strings, route paths, providers, panel copy, legal hrefs                                    |
| `auth.schema.ts`                     | `signInSchema`, `forgotPasswordSchema` — Zod, **presence only**                                             |
| `auth.api.ts`                        | The API seam. Real signatures, stubbed bodies.                                                              |
| `auth.fixtures.ts`                   | The stand-in server + the demo credential. **Delete on go-live.**                                           |
| `auth.hooks.ts`                      | `useSignIn`, `useSignInWithProvider`, `useRequestPasswordReset`, `useSessionUser`, `useSignOut`, `authKeys` |
| `components/auth-frame/`             | `AuthShell` + Mojito's mark, masthead, product name, and the panel                                          |
| `components/auth-aside/`             | The 60% brand panel — three crossfading lines, and the rotation hook                                        |
| `components/provider-buttons/`       | Google + Apple, with the per-provider pending state                                                         |
| `components/sign-in-fields/`         | Providers, divider, the two fields, the reset link, the submit                                              |
| `components/forgot-password-fields/` | The one field and its button                                                                                |
| `components/reset-acknowledgement/`  | The neutral answer, and the way back to the form                                                            |
| `components/legal-note/`             | Terms + Privacy, as names or as links depending on the hrefs                                                |

The Mojito mark itself is **not** in this module — it is
`@/components/mojito-mark`, because the admin navbar shows it too.

## Common edit targets

| Want to…                        | Edit                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------- |
| Change the door's branding      | `auth.constants.ts` + `components/auth-frame`                                   |
| Change the panel's copy         | `AUTH_SLIDES` in `auth.constants.ts`                                            |
| Change the logo                 | `@/components/mojito-mark` — hits the navbar too                                |
| Add or remove a provider        | `AuthProvider` in `auth.types.ts`, then follow the type errors                  |
| Change a field or its copy      | the matching `components/*-fields` file                                         |
| Publish the terms / privacy doc | `TERMS_HREF` / `PRIVACY_HREF` in `auth.constants.ts` — that is the whole change |
| Change where sign-in lands      | `useSessionStart` in `auth.hooks.ts` — **not** either page                      |
| Wire the real API               | `auth.api.ts` bodies only                                                       |
| Change validation               | `auth.schema.ts`                                                                |

## Known risks — read before editing

**1. The single refusal sentence is a security property, not copy.**
A wrong password, an unknown username, and a disabled account produce the _same_
words. Distinguishing them turns the form into an oracle that enumerates real
accounts without one successful sign-in. `sign-in.tsx` catches every error and
replaces it with `SIGN_IN_REFUSAL`. Do not "improve" the error by passing the
real message through.

**2. The provider refusal is the same property, one directory further out.**
`PROVIDER_REFUSAL` collapses a dismissed popup, a denied consent screen, and "no
Mojito account is linked to that address". The third is an enumeration oracle for
_Google's_ directory, which is worse, not better. Both refusals land in one
alert, on purpose — two error areas on a two-field form make the reader work out
which one is talking to them.

**3. The reset acknowledgement must not depend on whether the account exists.**
`RESET_ACKNOWLEDGEMENT` is shown for every username. A reset form that says "no
such account" is the cheapest enumeration oracle there is: unlike sign-in, it
needs no password. `resetRequestFixture` accepts everything for that reason, and
if the real endpoint 404s on an unknown username, **the fix belongs on the
backend** — not in a `catch` on this screen.

**4. The refusal is held in local state, not read off the mutation.**
`mutation.error` survives into the next attempt and would leave a stale refusal
above a form that has already been corrected.

**5. Validation is presence-only, on purpose.**
No format rule on the username, no length rule on the password. A client-side
rule that rejects a credential the server would have accepted locks a real person
out over a guess about a format nobody documented.

**6. `useFormInstance` throws in the component that renders `FormWrapper`.**
That is why the fields are separate components rather than inline in the pages.

**7. The demo credential is on screen.**
`auth.fixtures.ts` holds it and the sign-in footer posts it. Both go in the same
commit as the real API — but only the _credential_ line, not the legal note above
it. See `apps/mojito-app/docs/AI.md` → "The one thing to know first".

**8. `PROVIDER_REFUSAL` is unreachable under fixtures.**
`providerSignInFixture` always succeeds; there is no credential to get wrong.
The path is wired and correct, and cannot be exercised until the real OAuth flow
lands. Do not "fix" this by failing one provider — a door that rejects Apple
every time because a fixture said so is worse than an unseen error state.

**9. The provider icons are not the providers' own logos.**
`GoogleLogoIcon` / `AppleLogoIcon` are Phosphor's monochrome marks in
`currentColor`. If either provider's brand guidelines become contractually
binding, the answer is a shipped asset in `assets/`, not a second icon library.

## What not to touch

- `SIGN_IN_REFUSAL`, `PROVIDER_REFUSAL`, `RESET_ACKNOWLEDGEMENT` — risks 1–3.
- `useSessionStart` in `auth.hooks.ts`. Both sign-in paths route through it, so
  there is exactly one place a session begins and one place to get it wrong.
- `formClearOnSuccess={false}` on either `FormWrapper`. A form must keep its
  values through a failed attempt.
- `TERMS_HREF` / `PRIVACY_HREF` set to a placeholder path. They are `undefined`
  because the documents do not exist, and `LegalNote` renders names instead of
  links while that is true. A dead link in a legal notice implies a document was
  written.
- The module's `index.ts` surface. `stores/authStore.ts` imports `SessionUser`
  from here; widening the barrel widens what the store can reach.
- The "remember me" checkbox is absent deliberately — `authStore` is in memory
  with no `persist`, and a checkbox that cannot keep its promise is worse than
  none. Read that file before adding one.
