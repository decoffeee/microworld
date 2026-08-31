/**
 * The only thing a failed sign-in ever says.
 *
 * Wrong password, unknown username, an account that has not been activated, one
 * that is locked, and one that is disabled are **indistinguishable here, by
 * design**. Each of the five is a fact about a real person's account, and a form
 * that distinguishes them is an oracle: an attacker learns which usernames exist
 * and which are locked out, for free, without a single successful sign-in.
 *
 * The cost is real — an operator whose account was disabled this morning cannot
 * tell that from a typo. That is what the recovery line below is for: it names
 * the one path that resolves all five.
 */
export const SIGN_IN_REFUSAL =
  "That username and password did not sign you in. Check both, then contact an administrator if it keeps failing.";

/**
 * There is no self-service reset, and the copy says so rather than linking
 * nowhere. A "forgot your password?" link that opens a page saying "ask an
 * administrator" costs a navigation to deliver one sentence.
 */
export const NO_RESET_NOTICE =
  "There is no password reset link. An administrator has to set a new password for you.";

/** Enforced by the backend; stated up front rather than after a rejection. */
export const PASSWORD_MIN_LENGTH = 12;

export const PASSWORD_RULE =
  "At least 12 characters. Mix letters, digits and symbols.";

/**
 * Two consequences of changing a password, both surprising enough to state
 * before the operator commits rather than after.
 */
export const PASSWORD_CHANGE_CONSEQUENCE =
  "Changing your password signs you out of every other device immediately. This one stays signed in.";

export const SESSION_LIMIT_NOTICE =
  "Five sessions at once is the limit. Signing in on a sixth device ends the oldest one silently — which is usually how a mysterious sign-out is explained.";

export const SESSION_LIFETIME_NOTICE =
  "Sessions idle out after 30 minutes and end for good after 7 days.";

export const MINISTRY_NAME = "Ministry of Home Affairs · Government of Nepal";

/**
 * The panel's headline, and deliberately not the brand word.
 *
 * "Gunaso" names the software; it does not tell a district officer at a counter
 * terminal what the screen behind the credential is for. The mandate does, so the
 * mandate leads and the brand word follows in the line beneath it.
 */
export const PORTAL_NAME = "National Grievance Redressal Portal";

export const PORTAL_SUBTITLE =
  "Gunaso — the official register for public complaints filed with the Government of Nepal, from lodging through to resolution.";
