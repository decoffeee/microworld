# Auth Module AI Map

## Purpose

The door. One screen: sign in with a username and a password, store the session,
land on `/`.

There is no registration, no password reset, no MFA, and no forced renewal. Not
"not yet wired" — absent. Do not add a control for any of them without a
requirement.

## Module type

MultiPageModule (`pages/` subfolder, one page in it).

## Route

`/sign-in` → `app/sign-in/page.tsx` → `ModuleSignIn`.

## Entry files

- `pages/sign-in/sign-in.tsx` — the page. Owns the `FormWrapper` and the refusal state.
- `index.ts` — the module's public surface. Only what's here is importable from
  `@/modules/core/auth`.

## Files

| File                         | Holds                                                             |
| ---------------------------- | ----------------------------------------------------------------- |
| `auth.types.ts`              | `SessionUser`, `SignInValues`, `SignInResult`                     |
| `auth.constants.ts`          | `SIGN_IN_REFUSAL`, the brand strings                              |
| `auth.schema.ts`             | `signInSchema` — Zod, **presence only**                           |
| `auth.api.ts`                | The API seam. Real signatures, stubbed bodies.                    |
| `auth.fixtures.ts`           | The stand-in server + the demo credential. **Delete on go-live.** |
| `auth.hooks.ts`              | `useSignIn`, `useSessionUser`, `useSignOut`, `authKeys`           |
| `components/auth-frame/`     | `AuthShell` + Mojito's mark, masthead, product name               |
| `components/sign-in-fields/` | The two fields, the inline alert, the submit button               |

## Common edit targets

| Want to…                   | Edit                                              |
| -------------------------- | ------------------------------------------------- |
| Change the door's branding | `auth.constants.ts` + `components/auth-frame`     |
| Change a field or its copy | `components/sign-in-fields/sign-in-fields.tsx`    |
| Change where sign-in lands | `useSignIn` in `auth.hooks.ts` — **not** the page |
| Wire the real API          | `auth.api.ts` bodies only                         |
| Change validation          | `auth.schema.ts`                                  |

## Known risks — read before editing

**1. The single refusal sentence is a security property, not copy.**
A wrong password, an unknown username, and a disabled account produce the _same_
words. Distinguishing them turns the form into an oracle that enumerates real
accounts without one successful sign-in. `sign-in.tsx` catches every error and
replaces it with `SIGN_IN_REFUSAL`; `sign-in-fields.tsx` renders that and nothing
else. Do not "improve" the error by passing the real message through.

**2. The refusal is held in local state, not read off the mutation.**
`mutation.error` survives into the next attempt and would leave a stale refusal
above a form that has already been corrected.

**3. Validation is presence-only, on purpose.**
No format rule on the username, no length rule on the password. A client-side
rule that rejects a credential the server would have accepted locks a real person
out over a guess about a format nobody documented.

**4. `useFormInstance` throws in the component that renders `FormWrapper`.**
That is why the fields are a separate component (`SignInFields`) rather than
inline in `sign-in.tsx`.

**5. The demo credential is on screen.**
`auth.fixtures.ts` holds it and the page's footer posts it. Both go in the same
commit as the real API. See `apps/mojito-app/docs/AI.md` → "The one thing to know
first".

## What not to touch

- `SIGN_IN_REFUSAL` — see risk 1.
- The routing branch in `useSignIn`. It belongs at the one place a session
  begins, not in a guard a later route could be reached around.
- `formClearOnSuccess={false}` on the `FormWrapper`. The form must keep its
  values through a failed attempt.
- The module's `index.ts` surface. `stores/authStore.ts` imports `SessionUser`
  from here; widening the barrel widens what the store can reach.
