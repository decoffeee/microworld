import type {
  AuthErrorCode,
  AuthEvent,
  AuthEventType,
  AuthorityType,
  RevokeResult,
  Session,
  User,
} from "@/modules/core/auth";

/**
 * The `accounts` module's own shapes, typed from `authenticate` §4 (models)
 * and the "Accounts — superadmin only" endpoint table.
 *
 * ## Why this file imports `User` rather than redeclaring it
 *
 * `authenticate` §4: `login`/`me` and `GET /users/` return **the identical
 * object**. This module and `core/auth` are the same domain seen from two
 * sides — the caller's own account, and every account a superadmin manages —
 * so there is exactly one `User` shape, owned by `core/auth`, imported here
 * rather than duplicated. The same goes for `AuthorityType`, `Session`,
 * `AuthEvent`, `AuthEventType`, `RevokeResult` and the error-code machinery:
 * they are the same wire shapes under the same envelope, and a second copy
 * here is a copy that can drift the moment either domain's contract moves.
 *
 * `docs/api-contracts/authenticate.md` is the shared authority for all of it;
 * nothing below repeats a field this module does not add meaning to.
 */

export type {
  AuthErrorCode,
  AuthEvent,
  AuthEventType,
  AuthorityType,
  RevokeResult,
  Session,
  User,
};

/**
 * The read shape of **every** `users/*` endpoint (1.5.0) — `User` plus why and
 * when it was blocked. Never returned by `me` or `login`.
 */
export interface AccountAdmin extends User {
  /** Set while blocked, `null` otherwise. */
  blocked_at: string | null;
  /** The full text given to `block`; the event's `reason` copy is cut at 100. */
  blocked_reason: string | null;
}

/**
 * `POST /auth/users/` → **201** `{ user, temporary_password? }`.
 *
 * `temporary_password` is present **only when the server generated it** — the
 * key is absent, not null, otherwise. See `authenticate.md` §4's own copy of
 * this shape; it is repeated here because it belongs to the create endpoint
 * this module owns, not to `core/auth`.
 */
export interface AccountCreateResult {
  user: AccountAdmin;
  temporary_password?: string;
}

/** `POST /auth/users/<id>/reset-password/` → `{ temporary_password? }`. Same absence rule as create. */
export interface PasswordResetResult {
  temporary_password?: string;
}

// ─── Inputs ──────────────────────────────────────────────────────────────────

/**
 * The create modal's form values.
 *
 * `authority_type` is carried as a field so the form has somewhere to put the
 * value, but the modal never renders it as a choice — §4/§7: the only tier a
 * superadmin may create is `"admin"`, so the control is a fact on the form,
 * not a picker. Sending anything else is unreachable from this UI and would
 * be `AUTH_INVALID_AUTHORITY` (403) if it ever happened.
 *
 * `password` is **optional — omit it to auto-generate one**. An empty string
 * here means "omitted"; `accounts.api.ts` is what turns that into "the key is
 * not sent at all" (§4: an empty string is not "no password", the server
 * would try to validate it).
 */
export interface CreateAccountValues extends Record<string, unknown> {
  username: string;
  authority_type: AuthorityType;
  display_name: string;
  full_name: string;
  email: string;
  phone: string;
  password: string;
}

/**
 * `PATCH /auth/users/<id>/` — the only four fields the endpoint accepts.
 *
 * **`username` and `authority_type` are not here.** §7/§9: both are immutable
 * after create, and account status has no PATCH path either — block/restore
 * are their own endpoints. A field absent from this type cannot be typed into
 * a payload by accident.
 */
export interface UpdateAccountValues extends Record<string, unknown> {
  display_name: string;
  full_name: string;
  email: string;
  phone: string;
}

/**
 * `POST /auth/users/<id>/block/`. `reason` is accepted but **not required by
 * the wire contract** (§4: `reason?`) — this module still asks for one
 * through `openReasonConfirmModal`, because blocking a staff account for
 * cause is exactly the kind of act §7's "every one of them writes an
 * `AuthEvent`" note is about, and a recorded reason is worth more than the
 * ten seconds it costs to type.
 */
export interface BlockAccountInput {
  reason: string;
}

/**
 * What an admin session's own sessions/revoke sends. **No `others_only`** —
 * §7 is explicit that field is self-service only, because "every session but
 * this one" only means something when the caller is signing themself out of
 * everywhere else. There is no "this one" when the caller is a superadmin
 * looking at someone else's device list.
 */
export interface AdminRevokeSessionsInput {
  session_id?: string;
}
