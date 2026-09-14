# Auth Module AI Map

> ## ⚠ Phase 2 rewrites this module
>
> This is the **Phase 0 skeleton**, cloned from `apps/mojito-app` and pruned. It
> is structurally sound and deliberately incomplete: it knows nothing yet about
> `device_id`, the forced password change, the forced MFA enrolment, or the MFA
> challenge on login — all four of which are in the real `authenticate`
> contract and all four of which block a fresh account from reaching any screen.
>
> **Read `.todo/implementation-admin.md` → Phase 2 before editing anything
> here.** What this document describes below is true of the code today; a good
> deal of it is about to be replaced, and the sections about _shape_ — the 40/60
> door, the one-refusal rule, the fields' accessible names — are the parts
> written to survive.

## Purpose

The door. Two screens today: sign in with a username and password, and ask for
a password-reset link.

There is no registration and no self-service anything else — accounts are
created by the store owner, never by whoever reaches this page.

**There is no provider sign-in, and there will not be.** The clone this module
came from offered Google and Apple; `authenticate` has no OAuth exchange, so the
buttons, the `AuthProvider` type, `PROVIDER_REFUSAL` and the per-provider
pending state were all deleted in Phase 0. A provider button on a door that
cannot open that way is worse than no button.

**MFA is absent today and is not absent by design** — unlike the providers. It
is mandatory for a superadmin on the real contract, and Phase 2 builds both the
enrolment and the challenge.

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

The panel holds a product statement (`PANEL_HEADING` / `PANEL_BODY`) and
nothing else. It used to carry a drawn brand specimen grid under the copy; that
went with the clone in Phase 0. A decorative composition has to be redrawn for
every brand that inherits it, and an inherited one reads as somebody else's —
two true sentences on the product's own paper is a panel, two sentences plus a
borrowed drawing is a placeholder.

The statement is **not product voice**. Everyone who reads it already works at
the store, so it does the only useful thing left: it names the surface, so
somebody with both Microworld logins open knows which tab they are in before
typing a credential into the wrong one.

**Both columns start at the top, on the same line.** The split layout
top-aligns rather than centres, and `AuthShell` publishes the height of its brand
band on the panel's wrapper as `--auth-shell-header-height`. `AuthAside` adds
that to `xl` — the padding under the band — for its own `pt`, so the product
statement and the form's heading share a baseline by construction, not by a
number kept in sync across two files. The statement is pinned to that top
rather than centred: it is the first thing to read on its side, and a sentence
floating in the vertical middle reads as a caption for whatever sits above it.

The panel used to crossfade three lines on a timer. That is gone, along with its
interval, reduced-motion branch, hover/focus flags and dot controls. Nothing in
the panel moves now.

## Entry files

- `pages/sign-in/sign-in.tsx` — owns the `FormWrapper` and the single refusal
  slot.
- `pages/forgot-password/forgot-password.tsx` — owns the form/acknowledgement
  swap and the submitted values held for "Send it again".
- `index.ts` — the module's public surface. Only what's here is importable from
  `@/modules/core/auth`.

## Files

| File                                 | Holds                                                                              |
| ------------------------------------ | ---------------------------------------------------------------------------------- |
| `auth.types.ts`                      | `SessionUser`, `SignInValues`, `ForgotPasswordValues`, `SignInResult`              |
| `auth.constants.ts`                  | The refusal, brand strings, route paths, panel copy, legal hrefs                   |
| `auth.storage.ts`                    | The "Remember me" seam — the **username** only, never a session                    |
| `auth.schema.ts`                     | `signInSchema`, `forgotPasswordSchema` — Zod, **presence only**                    |
| `auth.api.ts`                        | The API seam. Real signatures, stubbed bodies.                                     |
| `auth.fixtures.ts`                   | The stand-in server + the demo credential. **Delete on go-live.**                  |
| `auth.hooks.ts`                      | `useSignIn`, `useRequestPasswordReset`, `useSessionUser`, `useSignOut`, `authKeys` |
| `components/auth-frame/`             | `AuthShell` + Microworld's mark, masthead, product name, and the panel             |
| `components/auth-aside/`             | The 60% brand panel — the product statement, on dot-grid paper                     |
| `components/refusal-alert/`          | The one-line refusal, under the submit button on both screens                      |
| `components/sign-in-fields/`         | The two icon-only fields, the remember/reset row, the submit                       |
| `components/forgot-password-fields/` | The one field and its button                                                       |
| `components/reset-acknowledgement/`  | The neutral answer, and the way back to the form                                   |
| `components/legal-note/`             | Terms + Privacy, as names or as links depending on the hrefs                       |

The Microworld mark itself is **not** in this module — it is
`@/components/microworld-mark`, because the admin navbar shows it too. It is a
hand-drawn SVG: a stroked ring with a filled dot at its centre, both in
`currentColor`. A Phosphor glyph would have been shorter, and `Globe` and
`Planet` were the candidates; both close into a blob at the navbar's 18px,
because an icon carrying continents has detail that slot cannot spend.

**The panel is the product's paper.** Its ground is `DOT_GRID_SURFACE` — the
same dot-grid paper the admin chrome is drawn on — against the shell's flat form
column, so the split reads as plain against textured in both schemes, and the
door shows the ground a person is about to stand on.

## Two things about the sign-in form that look like mistakes

**1. The credential fields carry no visible label.** An icon in the left slot and
an example in the placeholder — the requested look. They each carry an
`aria-label`, and **that is not optional**: a placeholder is not an accessible
name and it vanishes on first keystroke, so without it a screen reader announces
two blank text fields. If you touch either field, keep the `aria-label`.

The trade is real and was made knowingly: a filled field is then identified only
by its glyph. That is fine for two fields with a person outline and a key. It
would not be fine for eight.

**2. "Remember me" does not keep you signed in.** It keeps the username, and it
writes only after a _successful_ sign-in. `stores/authStore.ts` holds the session
in memory with no `persist` because a refresh token in `localStorage` turns every
XSS into a permanent session theft — that decision is older than this checkbox
and outranks it, so the checkbox was built to fit it. The label says "Remember my
username" for exactly that reason; do not shorten it to "Remember me" without
also making it true. Reasoning and the `localStorage`-throws guards are in
`auth.storage.ts`.

## The heading is two lines, and the tagline is at the foot

`headingLead` carries the greeting and `heading` runs into the product name
**inline** — "Welcome back." / "Sign in to _Microworld_". Passing a lead is what
moves the name off its own line; without one the shell puts it there and the
heading would be three lines.

`APP_MASTHEAD` is just the product name — the lockup's job is to say whose door
this is. `APP_TAGLINE` goes in the footer band instead, passed as
`brand.tagline`, which the shell prints after `brand.title`: **MICROWORLD ·
STAFF CONSOLE**. It says which surface this is rather than making a claim,
because the storefront has its own door in `apps/mwi-web` and its own token
issuer, and somebody with both open needs to know which is which. Passing a
tagline is also what stops the band repeating the masthead.

**The whole column shares one measure.** In the split, `AuthShell` wraps the
lockup, the act and the footer band in the same `Container`, so all three start
on the same left edge — while keeping that container's auto margins, so the
column's content stays horizontally centred in its 40% rather than pressed
against the seam.

## Common edit targets

| Want to…                        | Edit                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------- |
| Change the door's branding      | `auth.constants.ts` + `components/auth-frame`                                   |
| Change the heading or tagline   | `APP_GREETING` / `SIGN_IN_HEADING` / `APP_MASTHEAD` in `auth.constants.ts`      |
| Change what "Remember me" keeps | `auth.storage.ts` — read the docblock before widening it                        |
| Change the panel's copy         | `PANEL_HEADING` / `PANEL_BODY` in `auth.constants.ts`                           |
| Change the logo                 | `@/components/microworld-mark` — hits the navbar too                            |
| Change a field or its copy      | the matching `components/*-fields` file                                         |
| Publish the terms / privacy doc | `TERMS_HREF` / `PRIVACY_HREF` in `auth.constants.ts` — that is the whole change |
| Change where sign-in lands      | `useSessionStart` in `auth.hooks.ts` — **not** either page                      |
| Wire the real API               | `auth.api.ts` bodies only                                                       |
| Change validation               | `auth.schema.ts`                                                                |

## Known risks — read before editing

**0. The refusal sits under the submit button, and is one line.**
Under the control that caused it, where the eye already is — not at the top of
the form, which is the right place only for an error that arrives with the page.
One line because the recovery path is now on screen: the reset link is a few
pixels above it, so the sentence no longer has to say "go and find one". Both
screens use `RefusalAlert`, so they cannot drift apart. `role="alert"` means the
position never decides whether it is announced.

**1. The single refusal sentence is a security property, not copy.**
A wrong password, an unknown username, and a disabled account produce the _same_
words. Distinguishing them turns the form into an oracle that enumerates real
accounts without one successful sign-in. `sign-in.tsx` catches every error and
replaces it with `SIGN_IN_REFUSAL`. Do not "improve" the error by passing the
real message through.

**2. The reset acknowledgement must not depend on whether the account exists.**
`RESET_ACKNOWLEDGEMENT` is shown for every username. A reset form that says "no
such account" is the cheapest enumeration oracle there is: unlike sign-in, it
needs no password. `resetRequestFixture` accepts everything for that reason, and
if the real endpoint 404s on an unknown username, **the fix belongs on the
backend** — not in a `catch` on this screen.

**3. The refusal is held in local state, not read off the mutation.**
`mutation.error` survives into the next attempt and would leave a stale refusal
above a form that has already been corrected.

**4. Validation is presence-only, on purpose.**
No format rule on the username, no length rule on the password. A client-side
rule that rejects a credential the server would have accepted locks a real person
out over a guess about a format nobody documented.

**5. `useFormInstance` throws in the component that renders `FormWrapper`.**
That is why the fields are separate components rather than inline in the pages.

**6. The demo credential is on screen.**
`auth.fixtures.ts` holds it and the sign-in footer posts it. Both go in the same
commit as the real API — but only the _credential_ line, not the legal note above
it. See `apps/mwi-admin/docs/AI.md` → "The one thing to know first".

**7. `/forgot-password` may not survive Phase 2.**
`authenticate` publishes no self-service password reset. A locked-out admin is
reset by the superadmin (`POST /auth/users/<id>/reset-password/`), and a
locked-out superadmin needs shell access to the server. The screen and its
neutral acknowledgement are inherited from the clone and currently promise an
email that no endpoint sends. Phase 2 either turns it into a page that says who
to ask, or deletes it and the link to it — **it does not stay as it is.**

**8. Nothing here handles the forced gates yet.**
A real login response can carry `must_change_password: true` or
`mfa_enrollment_required: true`, and a fresh account cannot reach a single
screen without clearing them. `useSessionStart` sends everyone to `/`
unconditionally. That is the first thing Phase 2 changes, in `auth.hooks.ts` and
in the gate in `layouts/admin-layout` — **not** in either page.

## What not to touch

- `SIGN_IN_REFUSAL`, `RESET_ACKNOWLEDGEMENT` — risks 1 and 2.
- `useSessionStart` in `auth.hooks.ts`. It is the one place a session begins, so
  it is the one place to get it wrong — and the one place Phase 2 teaches about
  the forced gates.
- `formClearOnSuccess={false}` on either `FormWrapper`. A form must keep its
  values through a failed attempt.
- `TERMS_HREF` / `PRIVACY_HREF` set to a placeholder path. They are `undefined`
  because the documents do not exist, and `LegalNote` renders names instead of
  links while that is true. A dead link in a legal notice implies a document was
  written.
- The module's `index.ts` surface. `stores/authStore.ts` imports `SessionUser`
  from here; widening the barrel widens what the store can reach.
- The "remember my username" label. It keeps the username and not the session,
  because `authStore` is in memory with no `persist`. Shortening it to "Remember
  me" makes it a promise the app has decided not to keep.
