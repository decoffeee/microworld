# Accounts Module AI Map

## Purpose

Who works here, and who needs their access fixed? Staff account management —
create, block/restore, the "secure this account" credential-rotation
sequence, sessions, and per-account activity. **Superadmin only.**

## Module type

`[MULTI_PAGE]`. Two routes: the queue and one account's detail. No `/new`
(create is a modal on the queue) and no `/edit` (the profile edits inline on
the detail page).

## Routes

| Route            | `app/` file                          | Renders             |
| ---------------- | ------------------------------------ | ------------------- |
| `/accounts`      | `app/(admin)/accounts/page.tsx`      | `ModuleAccounts`    |
| `/accounts/[id]` | `app/(admin)/accounts/[id]/page.tsx` | `ModuleAccountView` |

## The gate — read this before anything else

`authenticate` §7: all eleven endpoints in this module 403 an `admin`
session. `useIsSuperadmin()` (`@/lib/superadmin`) is checked at the top of
**both** page components, before any fetch — `accounts.tsx` skips the shell
entirely, `pages/view/account-view.tsx` passes the flag into `useAccount`'s
second argument so the query itself never fires. Both render
`components/accounts-refusal` on failure — a screen naming who can act, never
a blank table and never a 403 toast. The nav row's own gate is the
orchestrator's, on the rail, elsewhere.

## Files

| File                                 | Holds                                                                                                                                                                                                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accounts.types.ts`                  | Re-exports `User`/`AuthorityType`/`Session`/`AuthEvent`/`AuthEventType`/`RevokeResult`/`AuthErrorCode` from `core/auth`; owns `AccountCreateResult`, `PasswordResetResult`, `CreateAccountValues`, `UpdateAccountValues`, `BlockAccountInput`, `AdminRevokeSessionsInput` |
| `accounts.constants.ts`              | `AUTHORITY_TONES`, `ACCOUNT_ACCESS_TONES`, `AUTH_EVENT_TONES` (17 values), the refusal-screen and secure-sequence copy, `ACCOUNTS_ERROR`, `accountsErrorCode`/`accountsErrorDetails`, `accountsRefusalFor`                                                                |
| `accounts.schema.ts`                 | `createAccountSchema`, `updateAccountSchema` — presence-only, no password strength rule                                                                                                                                                                                   |
| `accounts.keys.ts`                   | `accountKeys`, `accountEventKeys` — array form                                                                                                                                                                                                                            |
| `accounts.api.ts`                    | The API seam. Real signatures, stubbed bodies, the `api.*` call in each docblock                                                                                                                                                                                          |
| `accounts.fixtures.ts`               | The stand-in server. Seeds two superadmin rows so "nobody manages a superadmin" is visibly enforced. Delete on go-live                                                                                                                                                    |
| `accounts.hooks.ts`                  | `useAccount`, `useCreateAccount`, `useUpdateAccount`, `useBlockAccount`, `useRestoreAccount`, `useResetAccountPassword`, `useResetAccountMfa`, `useAccountSessions`, `useRevokeAccountSessions`                                                                           |
| `accounts.columns.tsx`               | `ACCOUNT_COLUMNS` (the queue), `ACCOUNT_EVENT_COLUMNS` (the activity timeline)                                                                                                                                                                                            |
| `accounts.tsx`                       | `/accounts` — `ModuleAccounts`                                                                                                                                                                                                                                            |
| `pages/view/account-view.tsx`        | `/accounts/[id]` — `ModuleAccountView`                                                                                                                                                                                                                                    |
| `components/one-time-reveal/`        | The shared one-shot password panel — used by create **and** reset-password                                                                                                                                                                                                |
| `components/create-account-modal/`   | `POST /auth/users/` + the reveal, two stages in one `Modal`                                                                                                                                                                                                               |
| `components/secure-account-panel/`   | The guided sequence: reset password → reset MFA, neither gated on the other                                                                                                                                                                                               |
| `components/account-access-control/` | Block (`openReasonConfirmModal`) / restore (plain confirm) — asymmetric, see risk 2                                                                                                                                                                                       |
| `components/account-profile-form/`   | The four editable fields + `username`/`authority_type` as facts                                                                                                                                                                                                           |
| `components/account-sessions-panel/` | This account's active sessions — two revoke modes, no `others_only`                                                                                                                                                                                                       |
| `components/accounts-refusal/`       | The permission-denied screen, shared by both pages                                                                                                                                                                                                                        |

## Known risks — read before editing

**1. `block`/`restore`/`reset-mfa` return empty here — `customers`' equivalent
does not.** `authenticate` §4's endpoint table says so explicitly, unlike
`customers` §7's block/restore which return the refreshed record. The three
hooks (`useBlockAccount`, `useRestoreAccount`, `useResetAccountMfa`) each
`invalidateQueries` on the detail (and, for block/restore, the list) rather
than writing a response into the cache. Do not copy `useBlockCustomer`'s
`setQueryData` pattern here — there is nothing in the response to set.

**2. Block uses `openReasonConfirmModal`; restore does not — and the API body
for restore is genuinely empty, not merely "reason optional".**
`authenticate` §4: `block` accepts `reason?`; `restore`'s send list is
`none`. This module still asks for a block reason (accountability worth more
than the ten seconds it costs, even though the server does not insist), but
collecting one for restore would be a field the request throws away —
`account-access-control.tsx`'s docblock has the full reasoning. If the
contract ever adds a restore reason, wire it there and in
`AdminRestoreInput` (which does not currently exist because there is nothing
to type).

**3. "Secure this account" has no forced sequence.** `SecureAccountPanel`
renders both buttons always-enabled — `authenticate` §9 says the _right_
order is reset-password then reset-MFA, not that the second is blocked until
the first succeeds. Do not add a `disabled` prop gating the second button on
the first's `isSuccess`; that would break the (valid) case where only one of
the two needs resetting.

**4. The create modal always auto-generates the password.** There is no
field for the operator to type their own in the guided reset-password flow
(`useResetAccountPassword` calls the endpoint with no body), even though the
wire supports `password?`. The create modal _does_ offer an optional
password field (§4 allows it there too) — the two flows are not symmetrical
on purpose: create is provisioning a new hire who may already have been told
a password out of band; reset is remediating a possibly-compromised account,
where handing the operator a fresh unknown value is the point. See
`accounts.api.ts`'s `resetAccountPassword` docblock.

**5. The two-cause-widened error code, `"NOT_FOUND"`, exists only in this
module's fixtures.** `AuthErrorCode` (from `core/auth`) has no generic
`NOT_FOUND` — every code in it is domain-specific. `accounts.fixtures.ts`'s
`paginate()` throws `ACCOUNTS_ERROR("NOT_FOUND")` for an out-of-range page,
distinct from `ACCOUNTS_ERROR("AUTH_USER_NOT_FOUND")` for a bad _id_.
`accountsErrorCode` (in `accounts.constants.ts`) widens `authErrorCode`'s
return type by exactly this one literal so the comparison in
`accounts.api.ts`'s `statusOf` type-checks. Do not throw
`AUTH_USER_NOT_FOUND` for a pagination overflow — it conflates two different
failures the real backend keeps apart.

**6. The seeded superadmin rows are load-bearing, not decoration.**
`accounts.fixtures.ts` seeds `owner` (the fixture session's own caller id)
and `founder` (a second, distinct superadmin) specifically so a click into
either from the queue demonstrates the 404 `AUTH_USER_NOT_FOUND` refusal —
"nobody manages a superadmin" and "self is not manageable here" are both
reachable this way. Do not remove either row or fold them into a single id;
they exercise two of the three causes behind one code.

**7. `AccountProfileForm`'s `key` lives one level up, on `AccountDetail` in
`account-view.tsx`**, not on the `FormWrapper` inside the profile form
itself. Next.js does not remount the page when only the `[id]` segment
changes, and `FormWrapper` reads `initial` once at mount — keying the whole
detail subtree by `id` is what stops a second account's screen from opening
with the first account's form values still filled in.

## What not to touch

- The route guard's placement — before the fetch, not just before the render
  (risk in "The gate" above).
- The empty-response handling on block/restore/reset-mfa — risk 1.
- The block/restore asymmetry — risk 2.
- The unforced secure-sequence ordering — risk 3.
- The create-vs-reset password asymmetry — risk 4.
- The `"NOT_FOUND"` vs `AUTH_USER_NOT_FOUND` split in the fixtures — risk 5.
- The two seeded superadmin rows — risk 6.
