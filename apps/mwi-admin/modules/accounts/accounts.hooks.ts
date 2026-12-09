"use client";

import { useAppMutation } from "@peppermint/admin";
import type { QueryClient } from "@tanstack/react-query";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import * as api from "./accounts.api";
import { accountsRefusalFor, EMAIL_SAVED_PENDING } from "./accounts.constants";
import { accountEventKeys, accountKeys } from "./accounts.keys";
import type {
  AdminRevokeSessionsInput,
  BlockAccountInput,
  CreateAccountValues,
  UpdateAccountValues,
} from "./accounts.types";

/**
 * The accounts module's data layer.
 *
 * The queue and the activity timeline both fetch through their own
 * `DataTableShell`'s `queryGetFn` — see `customers.hooks.ts`'s docblock for
 * why a paginated shell-driven read is not also wrapped in a `useQuery` here.
 * What lives in this file is the two unpaginated reads (the profile, the
 * session list) and every mutation.
 */

/**
 * One account's detail.
 *
 * `enabled` defaults to `true` but takes a second argument so
 * `pages/view/account-view.tsx` can hold the query off entirely for a
 * non-superadmin session — the route guard has to stop the fetch, not just
 * the render, since these are the same eleven 403-on-`admin` endpoints
 * `accounts.api.ts` describes.
 */
export function useAccount(id: string, enabled = true) {
  return useQuery({
    queryKey: accountKeys.detail(id),
    queryFn: () => api.getAccount(id),
    enabled: enabled && Boolean(id),
  });
}

/**
 * Create a staff account.
 *
 * **No `invalidateKeys` and no success notification here.** The list needs to
 * refetch, but the caller (`accounts.tsx`) also has to hold the response
 * around to drive the one-time reveal panel — a notification-on-success
 * mutation would fire before that panel has anything to show, and the
 * requirements are explicit that the reveal is **never a toast**. The modal
 * invalidates `accountKeys.lists()` itself once the reveal is dismissed.
 */
export function useCreateAccount() {
  return useAppMutation({
    mutationFn: (values: CreateAccountValues) => api.createAccount(values),
    // AUTH_USERNAME_TAKEN and AUTH_PASSWORD_WEAK are both rendered inline on
    // their fields by the modal — this is only the fallback for anything
    // else (a genuine network failure, VALIDATION_ERROR on another field).
    errorMessage: accountsRefusalFor,
  });
}

/** Edit the four fields the endpoint accepts. Writes straight into the detail cache. */
export function useUpdateAccount(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (values: UpdateAccountValues) => api.updateAccount(id, values),
    // An email is held as pending, never applied on save (1.6.0).
    successMessage: (account, values) =>
      values.email && account.pending_email === values.email
        ? EMAIL_SAVED_PENDING
        : "Account details saved.",
    errorMessage: accountsRefusalFor,
    onSuccess: (user) => {
      queryClient.setQueryData(accountKeys.detail(id), user);
      // The queue renders `display_name` and `email`, and both are editable
      // here — so a rename that only wrote the detail cache would leave the
      // roster showing the old identity until something else happened to
      // refetch it. Invalidated rather than patched: the list is paginated and
      // this response is one row.
      void queryClient.invalidateQueries({ queryKey: accountKeys.lists() });
    },
  });
}

/**
 * What every account-altering call has to refresh.
 *
 * `authenticate` §9 lists the side effects, and they are wider than the call
 * looks: **`block`, `reset-password`, `reset-mfa` and `sessions/revoke` all
 * revoke the target's sessions**, and **every one of them writes an
 * `AuthEvent`**. So four things go stale on one press, and only one of them is
 * the thing the operator pressed.
 *
 * The sessions list is the one that matters. It sits on the same screen as the
 * "secure this account" buttons, and it is a plain `useQuery` — nothing
 * refetches it on its own while it is mounted. Without this, an operator who
 * resets a compromised account's credentials would still be looking at a panel
 * full of the attacker's live sessions, on the exact screen whose job is to
 * confirm the account is secured. That is the worst possible place to show a
 * stale list, so all five mutations share one invalidation set rather than
 * each remembering three keys.
 */
function invalidateAccount(queryClient: QueryClient, id: string): void {
  void queryClient.invalidateQueries({ queryKey: accountKeys.detail(id) });
  void queryClient.invalidateQueries({ queryKey: accountKeys.lists() });
  void queryClient.invalidateQueries({
    queryKey: accountKeys.list({ scope: "sessions", id }),
  });
  // Prefix-matches the timeline's `[...lists(), id]` key.
  void queryClient.invalidateQueries({ queryKey: accountEventKeys.lists() });
}

/**
 * Block an account.
 *
 * **Returns empty** (§4) — unlike `customers`' block, there is no refreshed
 * record to write into the cache, so everything it touches is invalidated and
 * refetched (`invalidateAccount` — blocking revokes sessions too). No success
 * notification: the header's badge and button flip from Active/Block to
 * Blocked/Restore, which is the confirmation — same reasoning as
 * `useBlockCustomer`.
 */
export function useBlockAccount(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: BlockAccountInput) => api.blockAccount(id, input),
    errorMessage: accountsRefusalFor,
    onSuccess: () => invalidateAccount(queryClient, id),
  });
}

/**
 * Restore an account. Same invalidation as block; no body to send.
 *
 * Restore does **not** bring the old sessions back (§9: it reactivates and
 * clears the block metadata) — the sessions list is invalidated because the
 * `AuthEvent` and the account's own state moved, not because sessions
 * returned.
 */
export function useRestoreAccount(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: () => api.restoreAccount(id),
    errorMessage: accountsRefusalFor,
    onSuccess: () => invalidateAccount(queryClient, id),
  });
}

/**
 * Reset a password — the guided sequence's first step.
 *
 * **No success notification**, for the same reason as `useCreateAccount`: the
 * caller has to hold the response to drive the one-time reveal, and a toast
 * beside a panel showing the password would be saying it twice.
 *
 * It does invalidate, though. This call revokes every session and writes an
 * `AuthEvent`, and `must_change_password` flips on the account — three cached
 * things, none of them the returned password.
 */
export function useResetAccountPassword(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: () => api.resetAccountPassword(id),
    errorMessage: accountsRefusalFor,
    onSuccess: () => invalidateAccount(queryClient, id),
  });
}

/** Reset MFA — the guided sequence's second step. Empty response; the profile's `mfa_enabled` badge is refetched. */
export function useResetAccountMfa(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: () => api.resetAccountMfa(id),
    successMessage:
      "Two-factor sign-in was reset. It signs in fresh, without it, next time.",
    errorMessage: accountsRefusalFor,
    onSuccess: () => invalidateAccount(queryClient, id),
  });
}

/** This account's active sessions. Unpaginated — see `accounts.api.ts`'s `listAccountSessions`. */
export function useAccountSessions(id: string) {
  return useQuery({
    queryKey: accountKeys.list({ scope: "sessions", id }),
    queryFn: () => api.listAccountSessions(id),
    enabled: Boolean(id),
  });
}

/** Revoke one session, or every session on this account. No `others_only` — see `AdminRevokeSessionsInput`. */
export function useRevokeAccountSessions(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: AdminRevokeSessionsInput) =>
      api.revokeAccountSessions(id, input),
    successMessage: (result) =>
      result.revoked === 1
        ? "That session was signed out."
        : `${result.revoked} sessions were signed out.`,
    errorMessage: accountsRefusalFor,
    onSuccess: () => invalidateAccount(queryClient, id),
  });
}
