/**
 * The only thing a failed sign-in ever says.
 *
 * Wrong password, unknown username, and a disabled account are
 * **indistinguishable here, by design**. Each is a fact about a real person's
 * account, and a form that distinguishes them is an oracle: an attacker learns
 * which usernames exist, for free, without a single successful sign-in.
 *
 * The cost is real — someone whose account was disabled this morning cannot
 * tell that from a typo. That is what the recovery line is for: it names the
 * one path that resolves all of them.
 */
export const SIGN_IN_REFUSAL =
  "That username and password did not sign you in. Check both, then contact an administrator if it keeps failing.";

/** The product name, shown on the door. */
export const APP_NAME = "Mojito";

/**
 * The line above the product name.
 *
 * Named "Mojito" as well, because there is no separate authority behind this
 * app to name. `AuthShell` requires a masthead; repeating the product is
 * honest, where inventing an organisation would not be.
 */
export const APP_MASTHEAD = "Mojito";

export const APP_SUBTITLE = "Sign in to reach the Mojito admin.";
