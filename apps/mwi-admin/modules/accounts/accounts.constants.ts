import type { StatusToneMap } from "@peppermint/admin";

import type { ApiErrorDetails } from "@/lib/types";
import { authErrorCode, authErrorDetails } from "@/modules/core/auth";
import type {
  AuthErrorCode,
  AuthEventType,
  AuthorityType,
} from "@/modules/core/auth";

/**
 * The accounts domain's vocabulary — labels, tones, and the words for the two
 * things the rest of the app never has to say out loud: that this whole
 * module is superadmin-only, and that blocking a compromised account is not
 * the same as securing it.
 *
 * `authErrorCode` / `authErrorDetails` are **reused from `core/auth`**, not
 * redeclared — every one of these eleven endpoints fails inside the same
 * envelope and the same `AuthErrorCode` union that `core/auth` already reads
 * (`authenticate` §4/§9 name one error-code table for the whole domain).
 * `ACCOUNTS_ERROR` below is the one piece that is not shared: it is the
 * fixture-side builder, and each module's fixtures own their own.
 */

export const ACCOUNTS_HEADING = "Accounts";

export const ACCOUNTS_LEAD =
  "Who works here, and who needs their access fixed.";

// ─── The route guard ─────────────────────────────────────────────────────────
//
// `authenticate` §7, verbatim: "an admin-portal client should not render
// account management at all for an admin session." The rail row is the
// orchestrator's job (`useIsSuperadmin()` on the nav); this is what an `admin`
// sees if they reach `/accounts` or `/accounts/<id>` directly anyway — a
// screen that explains, not a blank table and not a 403 toast.

export const ACCOUNTS_REFUSAL_TITLE =
  "Only the store owner can manage staff accounts.";

export const ACCOUNTS_REFUSAL_BODY =
  "Account management is limited to the superadmin tier. If someone's access needs to change, ask the store owner to make the change here.";

// ─── Tones ───────────────────────────────────────────────────────────────────

/**
 * The tier column. **Both tones are `gray`** — `decisions.md` §1's palette has
 * exactly two jobs (ink, red) beyond the settled grey, and a tier is neither
 * bad news nor something a human owes an action on. The word carries all the
 * meaning; the colour is furniture.
 *
 * `authenticate` §9 asks that an unrecognised `authority_type` render as
 * itself rather than crash or fold into `admin` — `StatusBadge` already does
 * that for any key missing from this map, which is why there is no `default`
 * case to maintain here.
 */
export const AUTHORITY_TONES = {
  superadmin: {
    label: "Superadmin",
    color: "gray",
    description: "The store owner. Manages every admin account.",
  },
  admin: {
    label: "Admin",
    color: "gray",
    description: "Runs day-to-day operations. Manages no one.",
  },
} satisfies StatusToneMap<AuthorityType>;

/**
 * The header's access badge. `is_active` itself is a plain `booleanColumn` in
 * the queue (Active / Blocked, never Yes/No) — this map is only for the
 * detail page's `StatusBadge`, which wants a word and a tone rather than a
 * boolean cell.
 *
 * `blocked` is `red` — the same "bad news" reasoning `customers.constants.ts`
 * gives its own `CUSTOMER_ACCESS_TONES.blocked`: a blocked staff account is
 * something that happened for cause, not a neutral state.
 */
export const ACCOUNT_ACCESS_TONES = {
  active: { label: "Active", color: "gray", description: "Can sign in." },
  blocked: {
    label: "Blocked",
    color: "red",
    description:
      "Cannot sign in. Every session was revoked when this happened.",
  },
} satisfies StatusToneMap<"active" | "blocked">;

/**
 * The seventeen `AuthEventType` values (`authenticate` §4), each a distinct
 * visual state — "do not collapse them" is the contract's own instruction.
 *
 * Three groups, by what an operator scanning the timeline needs to notice:
 *
 * - **`red`** — a failed attempt, or a control that made the account *less*
 *   secure: `login_failure`, `mfa_verification_failure`, `account_blocked`,
 *   `mfa_disabled`. Worth a second look on sight.
 * - **`ink`** — a credential, session, or tier-boundary fact that changed on
 *   purpose: password and MFA changes (self- or admin-driven), account
 *   creation and restoration, and a session being cut off deliberately.
 * - **`gray`** — the ordinary shape of using the account: signing in and out,
 *   a token refreshing, a routine profile edit, the one-time bootstrap fact.
 */
export const AUTH_EVENT_TONES = {
  superadmin_bootstrap: {
    label: "Account bootstrapped",
    color: "gray",
    description:
      "Created by the server at deployment, not through this console.",
  },
  login_success: {
    label: "Signed in",
    color: "gray",
    description: "A successful sign-in.",
  },
  login_failure: {
    label: "Sign-in failed",
    color: "red",
    description: "A rejected sign-in attempt.",
  },
  forced_password_change: {
    label: "Forced password change",
    color: "ink",
    description: "Cleared the must-change-password flag.",
  },
  password_change: {
    label: "Password changed",
    color: "ink",
    description: "The account holder changed it.",
  },
  logout: {
    label: "Signed out",
    color: "gray",
    description: "An ordinary sign-out.",
  },
  session_refreshed: {
    label: "Session refreshed",
    color: "gray",
    description: "A token refresh.",
  },
  session_revoked: {
    label: "Session revoked",
    color: "ink",
    description: "A device was signed out deliberately.",
  },
  account_created: {
    label: "Account created",
    color: "ink",
    description: "Provisioned by a superadmin.",
  },
  account_updated: {
    label: "Account updated",
    color: "gray",
    description: "A profile field changed.",
  },
  account_blocked: {
    label: "Account blocked",
    color: "red",
    description: "Access was cut off.",
  },
  account_restored: {
    label: "Account restored",
    color: "ink",
    description: "Access was reinstated.",
  },
  admin_password_reset: {
    label: "Password reset by admin",
    color: "ink",
    description: "A superadmin issued a new password.",
  },
  mfa_enabled: {
    label: "Two-factor turned on",
    color: "ink",
    description: "TOTP enrolment completed.",
  },
  mfa_disabled: {
    label: "Two-factor turned off",
    color: "red",
    description: "The account is weaker than it was.",
  },
  mfa_verification_failure: {
    label: "Two-factor code rejected",
    color: "red",
    description: "A wrong or expired code.",
  },
  mfa_reset: {
    label: "Two-factor reset by admin",
    color: "ink",
    description: "A superadmin cleared enrolment.",
  },
  password_reset_requested: {
    label: "Password reset requested",
    color: "gray",
    description: "A reset link was asked for by email.",
  },
  password_reset: {
    label: "Password reset by link",
    color: "ink",
    description: "Set from an emailed link. Every device was signed out.",
  },
  email_change_requested: {
    label: "Email change requested",
    color: "gray",
    description:
      "A link went to the new address. Nothing changes until it is opened.",
  },
  email_verified: {
    label: "Email verified",
    color: "ink",
    description: "The address was proven by its link.",
  },
  email_change_reverted: {
    label: "Email change undone",
    color: "red",
    description:
      'The old address said "this wasn\'t me". The account was blocked.',
  },
  backup_codes_issued: {
    label: "Backup codes issued",
    color: "ink",
    description: "Ten new codes replaced any old ones.",
  },
  backup_code_used: {
    label: "Backup code used",
    color: "ink",
    description: "Signed in with a backup code instead of the authenticator.",
  },
  mfa_locked: {
    label: "Two-factor locked",
    color: "red",
    description:
      "Five wrong codes in a row. Code entry is paused for 15 minutes.",
  },
} satisfies StatusToneMap<AuthEventType>;

// ─── Email — never applied on save ──────────────────────────────────────────

/**
 * `authenticate` 1.6.0: an email set on create or update is **held** in
 * `pending_email` and a link goes to it. Only its owner can verify it — a
 * superadmin cannot — so "Saved" alone would mislead.
 */
export const EMAIL_PENDING_HELP =
  "A link is sent to this address. It becomes the account's email once that link is opened.";

export const EMAIL_SAVED_PENDING =
  "Saved. The new email applies once the link sent to it is opened.";

export const EMAIL_TAKEN_MESSAGE = "Another account already uses this email.";

// ─── Create — the one-time reveal ───────────────────────────────────────────

export const CREATE_ACCOUNT_TITLE = "Add a staff account";

export const CREATE_ACCOUNT_PASSWORD_HELP =
  "Leave this blank to have the server generate one — that is the usual choice, since it is shown to you once, right after creation.";

/** Shown beside the password once it is in hand. Never a toast — see `authenticate.md` §4/§9. */
export const TEMP_PASSWORD_ONE_SHOT =
  "This is the only time this password is shown. Copy it now and give it to them directly — it cannot be fetched again.";

export const TEMP_PASSWORD_TITLE = "Temporary password";

/** When the operator supplied their own password: nothing to reveal, but still worth saying. */
export const NO_REVEAL_NOTE =
  "You set this account's password yourself, so there is nothing to show here — it was not generated.";

// ─── Secure this account ─────────────────────────────────────────────────────

/**
 * §9, the module's most consequential sentence: `block`/`restore` alone do
 * not rotate credentials. Sits above the guided sequence, not folded into the
 * block button's own confirm text, because it has to be read **before** an
 * operator decides blocking was enough and walks away.
 */
export const SECURE_ACCOUNT_LEAD =
  "Blocking stops this account signing in, but its password and two-factor secret still work everywhere else. If this account may be compromised, reset both below.";

export const RESET_PASSWORD_CONSEQUENCE =
  "Every active session on this account ends immediately, and a new temporary password is generated. Give it to the account holder yourself — it is shown once.";

export const RESET_MFA_CONSEQUENCE =
  "Every active session on this account ends immediately, and two-factor sign-in is turned off. The account holder has to set it up again the next time they sign in.";

// ─── Block / restore ─────────────────────────────────────────────────────────

export const BLOCK_CONSEQUENCE =
  "This account is signed out everywhere within seconds, and cannot sign back in until restored. Its password and two-factor secret are untouched — use Secure this account to rotate those too.";

export const RESTORE_CONSEQUENCE =
  "This account can sign in again. Its old sessions do not come back — it signs in fresh, with whatever password and two-factor secret it had before.";

// ─── What no control may imply ───────────────────────────────────────────────

/**
 * §9's three causes behind one 404. `AUTH_USER_NOT_FOUND` never says which —
 * "deliberately enumeration-safe" per `authenticate.md` §3 — so the screen
 * names all three rather than guessing.
 */
export const ACCOUNT_NOT_FOUND_NOTE =
  "This account could not be opened. Either it is outside the tier this console manages (nobody manages a superadmin here), it no longer exists, or it is your own account — accounts never manage themselves. Open /security for your own account.";

// ─── Sessions ────────────────────────────────────────────────────────────────

export const SESSIONS_ACTIVE_ONLY_NOTE =
  "These are the sessions signed in right now, on this account.";

// ─── Reading an error ────────────────────────────────────────────────────────

interface ApiErrorShape {
  response?: {
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
  error?: { code?: string; details?: ApiErrorDetails };
}

/**
 * Builds a rejection in the envelope's own shape — used by
 * `accounts.fixtures.ts` only.
 *
 * `"NOT_FOUND"` is not in `AuthErrorCode` — it is the *generic* code
 * `_conventions.md` defines for an out-of-range `?page=` (`inventory` §9's
 * DRF paginator quirk, shared by every list in this app), which is a
 * different failure from `AUTH_USER_NOT_FOUND`'s three id-scoped causes. The
 * union is widened here, one level up from `core/auth`'s own type, rather
 * than adding a code to `AuthErrorCode` that `core/auth` itself never emits.
 */
export function ACCOUNTS_ERROR(
  code: AuthErrorCode | "NOT_FOUND",
  details: ApiErrorDetails = {},
): Error & ApiErrorShape {
  const error = new Error(code) as Error & ApiErrorShape;
  error.error = { code, details };
  return error;
}

/**
 * `authErrorCode`, widened by one code.
 *
 * `authErrorCode` reads the same envelope `core/auth` does and is typed to
 * its `AuthErrorCode` union — which is right for that module, since
 * `core/auth` never throws the generic `"NOT_FOUND"`. This one wraps it
 * rather than re-exporting it bare, because `accounts.fixtures.ts`'s
 * `paginate()` does throw that code (see `ACCOUNTS_ERROR`'s docblock), and a
 * caller comparing against it needs the literal in the return type or the
 * comparison is a compile error, not just a missed case.
 */
export function accountsErrorCode(
  error: unknown,
): AuthErrorCode | "NOT_FOUND" | undefined {
  return authErrorCode(error) as AuthErrorCode | "NOT_FOUND" | undefined;
}

export { authErrorDetails as accountsErrorDetails };

/**
 * The notification sentence for a mutation that is not one of the codes
 * handled inline (username taken, weak password, and the not-found note above
 * all get their own inline treatment at the call site — see the Error → UI
 * Behavior table in the requirements doc).
 */
export function accountsRefusalFor(error: unknown): string {
  switch (authErrorCode(error)) {
    case "AUTH_SESSION_NOT_FOUND":
      return "That device is already signed out. The list has been refreshed.";
    case "AUTH_USER_NOT_FOUND":
      return "That account could not be found. It may have been outside this console's reach all along.";
    case "AUTH_EMAIL_TAKEN":
      return EMAIL_TAKEN_MESSAGE;
    default:
      return "That could not be saved.";
  }
}
