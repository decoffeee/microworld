/**
 * The words on `/security`, and the one thing they all have in common: each
 * states a limit the contract imposes that the operator would otherwise have to
 * discover by hitting it.
 */

export const SECURITY_HEADING = "Your account";

export const SECURITY_LEAD =
  "Your password, two-factor sign-in, and the devices you are signed in on.";

/** Section titles — the operator's words, not the endpoints'. */
export const PROFILE_TITLE = "Your details";
export const PASSWORD_TITLE = "Password";
export const MFA_TITLE = "Two-factor sign-in";
export const DEVICES_TITLE = "Your devices";

/**
 * Why changing a password ends the session, said before it does.
 *
 * `authenticate` §7: *"After a successful password change every session
 * (including the current one) is invalidated by design; treat a `200` as 'now
 * redirect to login'."*
 *
 * A form whose success looks like a sign-out is the kind of thing an operator
 * reports as a bug — and then stops trusting. One sentence in front of it turns
 * that into an expected step.
 */
export const PASSWORD_REVOKES_NOTE =
  "Changing your password signs you out on every device, including this one. You will sign in again with the new password.";

/** What two-factor is, in one line, for somebody who has not used one. */
export const MFA_OFF_LEAD =
  "Add a second step to your sign-in: a six-digit code from an app on your phone.";

export const MFA_ON_LEAD =
  "Your sign-in asks for a six-digit code from your authenticator app.";

/**
 * Why a superadmin has no "turn it off" control.
 *
 * §7: `disable` requires *"the account is not a superadmin"*, and returns
 * `AUTH_MFA_MANDATORY` (403) otherwise. The control is hidden rather than
 * disabled — a disabled switch invites a click and then explains nothing — and
 * this line is what replaces it.
 */
export const MFA_MANDATORY_NOTE =
  "Two-factor sign-in cannot be turned off on the store owner's account.";

/**
 * What turning it off costs, stated on the control that does it.
 *
 * `disable` also **revokes every session** (§7), which is not something anybody
 * would predict from a toggle.
 */
export const MFA_DISABLE_NOTE =
  "Turning it off signs you out on every device, including this one.";
