import type { ApiErrorDetails } from "@/lib/types";

/**
 * Every string the door says, and the one helper that reads a failure's code.
 *
 * ## The rule this whole file exists to hold
 *
 * `core-INTEGRATION.md` §3: *"**An app may replace a global code with its own —
 * do not write a single global handler and assume it fires.** Check each app's
 * `INTEGRATION.md` §3 for the codes it actually emits, and branch on
 * `error.code` **per app**."*
 *
 * `authenticate` makes good on that warning twice over: 403 arrives as
 * `AUTH_INVALID_AUTHORITY` or `AUTH_MFA_MANDATORY` rather than as
 * `PERMISSION_DENIED`, an out-of-authority target arrives as a **404**, and
 * `AUTH_MFA_INVALID` is **401 at login and 400 at verify**. So this module
 * resolves its own codes and `configureAppMutations` stays the last resort.
 */

// ─── The codes, and how to read one ──────────────────────────────────────────

/** Every code `authenticate` emits. From the digest's Error codes table. */
export type AuthErrorCode =
  | "AUTH_CREDENTIALS_INVALID"
  | "AUTH_MFA_REQUIRED"
  | "AUTH_MFA_INVALID"
  | "AUTH_DEVICE_LIMIT_REACHED"
  | "AUTH_REFRESH_INVALID"
  | "AUTH_REFRESH_REUSED"
  | "AUTH_PASSWORD_INCORRECT"
  | "AUTH_PASSWORD_WEAK"
  | "AUTH_MFA_ALREADY_ENROLLED"
  | "AUTH_MFA_NOT_ENROLLED"
  | "AUTH_MFA_MANDATORY"
  | "AUTH_USER_NOT_FOUND"
  | "AUTH_INVALID_AUTHORITY"
  | "AUTH_USERNAME_TAKEN"
  | "AUTH_SESSION_NOT_FOUND"
  | "AUTH_MFA_LOCKED"
  | "AUTH_EMAIL_TAKEN"
  | "AUTH_TOKEN_INVALID"
  | "AUTH_EMAIL_NOTHING_TO_VERIFY"
  | "AUTH_PASSWORD_CHANGE_REQUIRED"
  | "AUTH_MFA_ENROLLMENT_REQUIRED"
  | "PERMISSION_DENIED"
  | "AUTHENTICATION_REQUIRED"
  | "AUTHENTICATION_FAILED"
  | "RATE_LIMIT_EXCEEDED"
  | "VALIDATION_ERROR";

/** The error envelope, as the api-client leaves it on a rejection. */
interface ApiErrorShape {
  response?: {
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
  /** The fixture path throws this directly, with no HTTP round trip. */
  error?: { code?: string; details?: ApiErrorDetails };
}

/**
 * The `error.code` from a rejection, or `undefined` when there is no envelope.
 *
 * Reads both shapes on purpose: an Axios rejection nests the envelope under
 * `response.data`, and a fixture throw carries it at the top level. Handling
 * both means **every screen's error branch is exercised under fixtures** rather
 * than first meeting real data at the Phase 10 cutover.
 */
export function authErrorCode(error: unknown): AuthErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  const code = shape?.response?.data?.error?.code ?? shape?.error?.code;
  return code as AuthErrorCode | undefined;
}

/** The `error.details` from a rejection. `{}` for every code but the two weak-password ones. */
export function authErrorDetails(error: unknown): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details ?? shape?.error?.details;
}

/**
 * Builds a rejection in the envelope's own shape.
 *
 * Was used by `auth.fixtures.ts` so the fixture server failed the way the real one
 * does — same code, same `details`. It is exported from the module rather than
 * living in the fixture file because it is the *envelope's* shape, not the
 * fixture's, and it outlives Phase 10.
 */
export function AUTH_ERROR(
  code: AuthErrorCode,
  details: ApiErrorDetails = {},
): Error & ApiErrorShape {
  const error = new Error(code) as Error & ApiErrorShape;
  error.error = { code, details };
  return error;
}

// ─── Refusals ────────────────────────────────────────────────────────────────

/**
 * The only thing a failed sign-in ever says.
 *
 * Wrong password, unknown username, a blocked account and a lockout are
 * **indistinguishable here, by design** — and by contract: §7 says login errors
 * *"are deliberately uniform"* and all four return the same
 * `AUTH_CREDENTIALS_INVALID`. Each is a fact about a real person's account, and
 * a form that distinguishes them is an oracle: an attacker learns which
 * usernames exist, for free, without one successful sign-in.
 *
 * The cost is real — somebody whose account was blocked this morning cannot tell
 * that from a typo. That person's recovery path is the line beneath the button,
 * which names who can fix it.
 */
export const SIGN_IN_REFUSAL =
  "That username and password did not sign you in.";

/**
 * What the door says instead of a reset link.
 *
 * `authenticate` §1: *"There is no registration, invitation, or forgot-password
 * flow."* So there is no `/forgot-password` route — it was deleted rather than
 * rewritten, because a whole route for one sentence is furniture and the route
 * it replaced promised an email that nothing sends.
 *
 * This is that sentence, and it does the work the missing route was pretending
 * to: it names **who** can help. A locked-out admin is reset by the store owner
 * (`POST /auth/users/<id>/reset-password/`); a locked-out owner needs somebody
 * with server access.
 */
/**
 * The answer to "Forgot password?", whatever happened. It must never suggest
 * whether the account exists, or whether it can reset by email.
 */
export const RESET_REQUEST_SENT =
  "If that account can reset by email, a link is on its way. Otherwise ask the store owner.";

export const MFA_LOCKED_REFUSAL = "Too many wrong codes. Wait 15 minutes.";

export const RATE_LIMIT_REFUSAL = "Too many attempts. Wait a minute.";

export const RESET_TOKEN_INVALID =
  "This link has expired or was already used. Ask for a new one from the sign-in page.";

/**
 * The 409 that is not a credential problem at all.
 *
 * `AUTH_DEVICE_LIMIT_REACHED` means the password was **correct** — so, unlike
 * every other failure on this screen, saying exactly what happened reveals
 * nothing. It gets its own message for that reason, and because the two ways out
 * are not guessable: sign out somewhere else, or sign in again from a device
 * that already has a slot.
 */
export const DEVICE_LIMIT_REFUSAL =
  "Three devices are already signed in to this account. Sign out on one of them, or sign in again from a device you have used before. A backup code is not used up by this.";

/** `AUTH_MFA_INVALID`. The code is replay-protected, which is the part nobody guesses. */
export const MFA_CODE_REFUSAL =
  "That code did not work. Each code can only be used once — wait for your authenticator to show the next one.";

/** Only ever shown when the request never reached the server. */
export const NETWORK_REFUSAL =
  "We could not reach the server. Check your connection and try again.";

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * The module's three routes, named once.
 *
 * The gate in `layouts/admin-layout` and the hooks here both redirect between
 * them, and a typo in any direction strands somebody who is already locked out.
 *
 * There is **no `/forgot-password`** and **no `/mfa-challenge`**: the MFA
 * challenge is a step revealed in place on the sign-in screen, because §3 allows
 * `otp_code` on the *first* login and a route would mean carrying a password
 * across a navigation.
 */
export const SIGN_IN_PATH = "/sign-in";
export const FORCE_PASSWORD_CHANGE_PATH = "/force-password-change";
export const MFA_ENROLL_PATH = "/mfa-enroll";
export const SECURITY_PATH = "/security";
export const RESET_PASSWORD_PATH = "/reset-password";

// ─── The door's brand strings ────────────────────────────────────────────────

export const APP_NAME = "Microworld";
export const APP_MASTHEAD = "microworld.np";

/**
 * The line at the foot of the column, beside the product name.
 *
 * `AuthShell` prints `brand.title` then this, so the band reads as one sentence:
 * **MICROWORLD · STAFF CONSOLE**.
 *
 * It says *staff console* rather than making a claim. This is not the
 * storefront's door — everyone who reaches it was handed a credential by the
 * owner — and the useful thing to tell them is which of the two Microworld
 * logins this is. The storefront's own sign-in lives in `mwi-web` and issues a
 * **different token**: a staff token is refused on a customer endpoint and vice
 * versa, both with `AUTHENTICATION_FAILED`.
 *
 * Passing it is also what stops the band repeating the masthead.
 */
export const APP_TAGLINE = "Staff console";

/**
 * The heading, in two lines.
 *
 * `APP_GREETING` is the lead and `SIGN_IN_HEADING` runs into the product name
 * inline — "Welcome back." / "Sign in to **Microworld**" — which is why the
 * second string ends mid-sentence. See `AuthShellProps.headingLead`.
 */
export const APP_GREETING = "Welcome back.";
export const SIGN_IN_HEADING = "Sign in to";

/**
 * What the panel says this console is.
 *
 * **Not product voice.** The clone this came from sold itself here, because its
 * door faced buyers. This one does not: everyone who reads it already works at
 * the store. So the panel does the only useful thing left — it names the
 * surface, so somebody with both Microworld logins open knows which tab they are
 * in before typing a credential into the wrong one.
 */
export const PANEL_HEADING = "The store, from behind the counter.";

export const PANEL_BODY =
  "Catalogue, storefront, deals and the company profile — one console, one login each, and every change on the record.";

/**
 * Where the terms and the privacy notice live.
 *
 * **Both are `undefined`, and that is a statement of fact: the documents do not
 * exist.** `LegalNote` renders the two names as emphasised text while they are
 * unset and as real links the moment they are set — so the door can carry the
 * notice without carrying a link to a 404.
 *
 * Shipping `"/terms"` here "for now" is the failure this seam prevents. A dead
 * link in a legal notice is worse than no link: it implies a document was
 * written, and the first person to click finds out otherwise.
 */
export const TERMS_HREF: string | undefined = undefined;
export const PRIVACY_HREF: string | undefined = undefined;

// ─── The two forced gates ────────────────────────────────────────────────────

export const FORCE_PASSWORD_HEADING = "Choose a new password";

/**
 * Why this screen is in the way, and the consequence of finishing it.
 *
 * Both halves matter. A blocking screen with no reason reads as a bug; and
 * **success revokes every session, including this one** (§7), so somebody who
 * expects to land in the app instead lands at the door and assumes it failed.
 * Saying so first turns a confusing bounce into an expected one.
 */
export const FORCE_PASSWORD_LEAD =
  "This account is still using the password it was issued with.";

export const FORCE_PASSWORD_NOTE =
  "Changing it signs you out everywhere, including here — you will sign in again with the new one.";

export const MFA_ENROLL_HEADING = "Set up two-factor sign-in";

/**
 * Mandatory for a superadmin, and the reason is worth one line.
 *
 * §7: `mfa_enrollment_required` is true *"for a superadmin who has not yet
 * enrolled"*, and `disable` is refused for that tier.
 */
export const MFA_ENROLL_LEAD =
  "The store owner's account has to be protected by an authenticator app.";

/**
 * The cost of losing the authenticator, stated before anybody commits to it.
 *
 * §9: *"MFA is TOTP-only, **no recovery/backup codes** (a deliberate concept
 * decision). A user who loses their authenticator is reset by their manager; a
 * superadmin is recovered only by the `reset_superadmin_mfa` deployment command
 * (shell access)."*
 *
 * Every other product with an authenticator hands out backup codes, so the
 * absence is not something anybody will think to check. Saying it on the
 * enrollment screen — the one moment the person is looking at the secret — is
 * the only place it can be said in time.
 */
export const MFA_BACKUP_CODES_AHEAD =
  "Once this is on you get ten backup codes, shown once. Each one signs you in if your authenticator is lost; after that, an administrator has to reset two-factor sign-in for you.";

export const MFA_BACKUP_CODES_AHEAD_SUPERADMIN =
  "Once this is on you get ten backup codes, shown once. Keep them safe: without the authenticator or a code, the owner's account can only be recovered by someone with server access.";

export const MFA_OTHERS_SIGNED_OUT =
  "Turning this on signs out every other device on this account. This one stays signed in.";

export const BACKUP_CODES_LEAD =
  "Each code works once, in place of your authenticator. They will not be shown again.";

export const MFA_PASSWORD_LEAD =
  "Confirm your password to start setting up two-factor sign-in.";

export const MFA_SECRET_ONE_SHOT =
  "This is the only time this secret is shown. Scan it or save it now.";

// ─── `/security` ─────────────────────────────────────────────────────────────

/**
 * Why the profile card has no edit control.
 *
 * §9: *"**No self-profile-edit endpoint.** `me` is read-only and `users/<id>/*`
 * is tier-below only, so a user cannot currently change their own
 * `email`/`phone`/`display_name` via the API — only a superadmin can. This bites
 * harder since the tier removal: **an admin can change nothing about their own
 * profile.**"*
 *
 * So the card says so in words. **No disabled inputs** — a greyed-out field
 * implies a save that does not exist, and the honest rendering of "you cannot
 * change this" is text, not a form nobody can submit.
 */
export const PROFILE_EMAIL_NOTE =
  "Your email is changed by the store owner, from Accounts.";

export const DEVICE_LIMIT_NOTE =
  "Three devices can be signed in at a time. A fourth sign-in is refused until one of these signs out or sits idle for 12 hours — nothing is signed out for you.";

export const DEVICES_ACTIVE_ONLY_NOTE =
  "These are the devices signed in right now. Signing one out removes it from this list.";
