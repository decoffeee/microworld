# Settings Module AI Map

## Purpose

The signed-in operator's own account page: read-only identity facts, the one
lever they have over their own account (password), and the list of devices
that account is currently signed in on.

## Module type

ContainedModule

## Route

`/settings`

## Entry files

- `settings.tsx` — `ModuleSettings`, fetches `useSessionUser` and lays out the
  three cards
- `index.ts` — exports `ModuleSettings`

## Important child components

| Component      | Path                        | Purpose                                                                      |
| -------------- | --------------------------- | ---------------------------------------------------------------------------- |
| `AccountCard`  | `components/account-card/`  | Read-only username/full name/email/role text — never a disabled form         |
| `PasswordCard` | `components/password-card/` | `FormWrapper` + auth's `PasswordFields`; owns `useChangePassword` itself     |
| `SessionsCard` | `components/sessions-card/` | Session list; owns `useSessions` + `useRevokeSession`; per-row confirm modal |

## Data source — all from the auth module, not owned here

This module has **no `.api.ts` / `.fixtures.ts` / `.hooks.ts` of its own.**
Every hook, type, and constant it uses is imported from
`@/modules/core/auth`:

- `useSessionUser` — current operator (called in `settings.tsx`, passed to `AccountCard`)
- `useChangePassword`, `passwordChangeSchema`, `PasswordFields` — used inside `PasswordCard`
- `useSessions`, `useRevokeSession` — used inside `SessionsCard`
- Constants: `PASSWORD_CHANGE_CONSEQUENCE`, `NO_RESET_NOTICE`, `SESSION_LIMIT_NOTICE`, `SESSION_LIFETIME_NOTICE`
- Types: `SessionUser`, `AccountSession`, `PasswordChangeValues`

If the auth module's hooks or shapes change, this module's cards are the
consumers to check — see `apps/gunaso/modules/core/auth/docs/AI.md` (if
present) or `auth.hooks.ts` / `auth.types.ts` directly.

## Common edit targets

| Task                                            | Files                                                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Change account fields shown                     | `components/account-card/AccountCard.tsx`                                                                 |
| Change password form copy/order                 | `components/password-card/PasswordCard.tsx` (fields themselves are in `auth/components/password-fields/`) |
| Change session row layout / end-session confirm | `components/sessions-card/SessionsCard.tsx`                                                               |
| Change page layout (card order/grid)            | `settings.tsx`                                                                                            |

## State ownership

- Server data: React Query, entirely via the auth module's hooks
- No Zustand store, no context — each card is self-contained
- No local form state hand-rolled — `FormWrapper` inside `PasswordCard`

## Known risks

- `useSessionUser()` exposes no loading/error signal (see `auth.hooks.ts`) —
  `AccountCard` treats `user === null` as "still loading" since
  `LayoutStaff` has already gated the route on a session existing.
- No "sign out everywhere" control exists anywhere in this module, and none
  should be added — password change is the only act that ends every other
  session (see `PASSWORD_CHANGE_CONSEQUENCE`).

## Do not do

- Do not add a `.api.ts` or `.fixtures.ts` here — reuse the auth module's.
- Do not render `AccountCard`'s fields as a disabled form.
- Do not add a "sign out all devices" / "end all sessions" button.
- Do not add an `onEnd` reason-confirm modal (`openReasonConfirmModal`) for
  ending a session — a plain `modals.openConfirmModal` is correct here.
