// Type-only import: `ApiResponse` is how the envelope's `meta` is read off an
// Axios response. The app's `no-restricted-imports` rule exists to stop a
// component from building its own client — nothing is constructed here.

import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { isPageOutOfRange, listParams, toQuery } from "@/lib/pagination";

import { accountsErrorCode } from "./accounts.constants";
import type {
  AccountAdmin,
  AccountCreateResult,
  AdminRevokeSessionsInput,
  AuthEvent,
  BlockAccountInput,
  CreateAccountValues,
  PasswordResetResult,
  RevokeResult,
  Session,
  UpdateAccountValues,
} from "./accounts.types";

/**
 * The `accounts` module's API layer, against the real `authenticate` backend.
 *
 * Same shape as `customers.api.ts` and `orders.api.ts`. Trailing slashes are
 * mandatory throughout — Django redirects a path without one, and a redirect
 * drops the method on a POST.
 *
 * ## Every one of these eleven endpoints is refused to an `admin` with 403
 *
 * `authenticate` §7: this whole group should be unreachable from an `admin`
 * session, because `useIsSuperadmin()` keeps the module from rendering at
 * all. Nothing here re-checks that — the gate lives in `accounts.tsx` and
 * `pages/view/account-view.tsx`, once, rather than in eleven functions that
 * would each have to agree with it.
 *
 * ## The out-of-range 404 is translated here, same as `customers.api.ts`
 *
 * Both `listAccounts` and `listAccountEvents` are paginated, and both hit the
 * same DRF paginator quirk every list in this app hits: an out-of-range
 * `?page=` is a plain, generic `NOT_FOUND` (`inventory` §9) — a different
 * failure from `AUTH_USER_NOT_FOUND`'s three id-scoped causes, even though
 * both are 404s. `accountsErrorCode` (from `accounts.constants.ts`) is what
 * lets `statusOf` read that generic code back off an error that carried no
 * HTTP status; translating it here means `accounts.tsx` and the activity table
 * pass their `queryGetFn` straight through, and an out-of-range page looks to
 * `DataTableShell` exactly like a page that came back short.
 */

function statusOf(error: unknown): number | undefined {
  const shape = error as { response?: { status?: number } } | null | undefined;
  if (shape?.response?.status) return shape.response.status;
  // Fallback for a rejection that carried the envelope but no HTTP response —
  // the generic `"NOT_FOUND"` code is the paginator's out-of-range answer.
  return accountsErrorCode(error) === "NOT_FOUND" ? 404 : undefined;
}

/**
 * `GET /auth/users/` — paginated. **No search, filter or ordering params** —
 * `authenticate` §3 is explicit that this app has none anywhere.
 */
export async function listAccounts(
  page: number,
  pageSize: number,
): Promise<{ rows: AccountAdmin[]; total: number }> {
  try {
    const response = (await api.get<AccountAdmin[]>("/auth/users/", {
      params: toQuery(listParams({ page, pageSize })),
    })) as ApiResponse<AccountAdmin[]>;
    return { rows: response.data ?? [], total: response.meta?.count ?? 0 };
  } catch (error) {
    if (isPageOutOfRange(statusOf(error), page)) return { rows: [], total: 0 };
    throw error;
  }
}

/**
 * `GET /auth/users/<id>/`
 *
 * §9: `AUTH_USER_NOT_FOUND` (404) covers three causes indistinguishably — the
 * target is outside the caller's managed tier (a superadmin id), it does not
 * exist, or it is the caller's own id. The caller renders one screen naming
 * all three; see `ACCOUNT_NOT_FOUND_NOTE`.
 */
export async function getAccount(id: string): Promise<AccountAdmin> {
  const { data } = await api.get<AccountAdmin>(`/auth/users/${id}/`);
  return data;
}

/**
 * `POST /auth/users/` → **201** `{ user, temporary_password? }`.
 *
 * The response body is returned as-is. `temporary_password` is present **only
 * when the server generated it** — see `AccountCreateResult` — and the UI shows
 * it exactly once. `AUTH_USERNAME_TAKEN` (409) is inline on the `username`
 * field; `AUTH_PASSWORD_WEAK` (400) carries its messages in
 * **`details.password`**, not `details.new_password` — the one place this
 * domain's error shape differs from `core/auth`'s self-service endpoint.
 */
export async function createAccount(
  values: CreateAccountValues,
): Promise<AccountCreateResult> {
  const { data } = await api.post<AccountCreateResult>("/auth/users/", {
    username: values.username,
    authority_type: values.authority_type,
    display_name: values.display_name,
    full_name: values.full_name,
    email: values.email,
    phone: values.phone,
    // Omitted entirely when blank: an empty string is not "no password", and
    // the server would try to validate it as one. Omitting is how the caller
    // asks the server to auto-generate.
    ...(values.password ? { password: values.password } : {}),
  });
  return data;
}

/**
 * `PATCH /auth/users/<id>/`
 *
 * `username` and `authority_type` are not sendable — `UpdateAccountValues`
 * has no field for either, so there is nothing here to strip.
 */
export async function updateAccount(
  id: string,
  values: UpdateAccountValues,
): Promise<AccountAdmin> {
  const { data } = await api.patch<AccountAdmin>(`/auth/users/${id}/`, values);
  return data;
}

/**
 * `POST /auth/users/<id>/block/` → **empty**. Unlike `customers`' block
 * endpoint, this one does **not** return the refreshed record — the caller
 * invalidates and lets the detail query refetch.
 *
 * §9: revokes every active session on the account. Does **not** touch its
 * password or MFA secret — see `SECURE_ACCOUNT_LEAD`.
 */
export async function blockAccount(
  id: string,
  input: BlockAccountInput,
): Promise<void> {
  await api.post(`/auth/users/${id}/block/`, input);
}

/**
 * `POST /auth/users/<id>/restore/` → **empty**, no body sent. §4's send list
 * for this endpoint is `none` — there is no optional reason field on the
 * wire, unlike `customers`' restore.
 */
export async function restoreAccount(id: string): Promise<void> {
  await api.post(`/auth/users/${id}/restore/`);
}

/**
 * `POST /auth/users/<id>/reset-password/` → `{ temporary_password? }`. This
 * module always omits `password` — see `ResetPasswordInput`'s absence: the
 * guided "Secure this account" sequence exists to hand the operator a fresh,
 * *unknown* credential, not to let them choose one, which is the whole point
 * of generating rather than typing a replacement for a possibly-compromised
 * account.
 *
 * The body is returned as-is; `temporary_password` is present only when the
 * server generated one, and the UI shows it exactly once.
 *
 * §9: revokes every active session. `AUTH_PASSWORD_WEAK` is unreachable here
 * since no password is ever sent.
 */
export async function resetAccountPassword(
  id: string,
): Promise<PasswordResetResult> {
  const { data } = await api.post<PasswordResetResult>(
    `/auth/users/${id}/reset-password/`,
  );
  return data;
}

/**
 * `POST /auth/users/<id>/reset-mfa/` → empty.
 *
 * §9: turns MFA off and revokes every active session. The account holder
 * enrols again on their next sign-in — for a superadmin target this would be
 * mandatory again immediately, but §9/§3 both say nobody manages a
 * superadmin here, so that case is unreachable from this screen.
 */
export async function resetAccountMfa(id: string): Promise<void> {
  await api.post(`/auth/users/${id}/reset-mfa/`);
}

/**
 * `GET /auth/users/<id>/sessions/` — unpaginated, active sessions only. Same
 * "your active devices, not a history" reasoning as `core/auth`'s own
 * `fetchSessions` — see that file's docblock for why `is_active` and
 * `revoked_reason` are not rendered anywhere from this response.
 */
export async function listAccountSessions(id: string): Promise<Session[]> {
  const { data } = await api.get<Session[]>(`/auth/users/${id}/sessions/`);
  return data;
}

/**
 * `POST /auth/users/<id>/sessions/revoke/`
 *
 * `session_id` omitted revokes every session on the account — there is no
 * `others_only` here (`AdminRevokeSessionsInput`), because "every session but
 * this one" has no meaning when the caller is not the account being acted on.
 */
export async function revokeAccountSessions(
  id: string,
  input: AdminRevokeSessionsInput,
): Promise<RevokeResult> {
  const { data } = await api.post<RevokeResult>(
    `/auth/users/${id}/sessions/revoke/`,
    input,
  );
  return data;
}

/** `GET /auth/users/<id>/events/` — paginated, newest first, no filters. */
export async function listAccountEvents(
  id: string,
  page: number,
  pageSize: number,
): Promise<{ rows: AuthEvent[]; total: number }> {
  try {
    const response = (await api.get<AuthEvent[]>(`/auth/users/${id}/events/`, {
      params: toQuery(listParams({ page, pageSize })),
    })) as ApiResponse<AuthEvent[]>;
    return { rows: response.data ?? [], total: response.meta?.count ?? 0 };
  } catch (error) {
    if (isPageOutOfRange(statusOf(error), page)) return { rows: [], total: 0 };
    throw error;
  }
}
