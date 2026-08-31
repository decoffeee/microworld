import type { AuthProvider } from "./auth.types";

/**
 * The only thing a failed sign-in ever says.
 *
 * Wrong password, unknown username, and a disabled account are
 * **indistinguishable here, by design**. Each is a fact about a real person's
 * account, and a form that distinguishes them is an oracle: an attacker learns
 * which usernames exist, for free, without a single successful sign-in.
 *
 * The cost is real — someone whose account was disabled this morning cannot
 * tell that from a typo. The recovery path used to be spelled out here for
 * exactly that person; it is now the reset link sitting a few pixels above the
 * message, which is a better answer than a clause telling them to go find one.
 *
 * One line, because it renders in a single-line alert under the button. Any
 * addition here has to earn a second line on the one screen where somebody has
 * just failed at something.
 */
export const SIGN_IN_REFUSAL =
  "That username and password did not sign you in.";

/**
 * The one thing a failed provider sign-in says.
 *
 * Same reasoning as `SIGN_IN_REFUSAL`, one step further out: the provider's own
 * error ("no Mojito account is linked to that Google address") answers the
 * enumeration question for a *different* directory, which is worse, not better.
 */
export const PROVIDER_REFUSAL =
  "That sign-in did not go through. Try again or use your password.";

/**
 * The module's two routes, named once.
 *
 * The forms link to each other in both directions, and a typo in either
 * direction strands somebody who is already locked out. Both are re-exported
 * from the module barrel so `app/` and the layouts read the same two strings.
 */
export const SIGN_IN_PATH = "/sign-in";
export const FORGOT_PASSWORD_PATH = "/forgot-password";

/** The product name, shown on the door. */
export const APP_NAME = "Mojito";

/**
 * The line beside the mark, at the top of the column.
 *
 * Just the name. The lockup's whole job is to say whose door this is before
 * anything else is read, and a tagline up there answers a question nobody has
 * asked yet.
 */
export const APP_MASTHEAD = "Mojito";

/**
 * The line at the foot of the column, beside the product name.
 *
 * `AuthShell` prints `brand.title` and then this, so the band reads as one
 * sentence: **MOJITO · INTELLIGENT MARKETING DONE RIGHT**. It goes at the
 * bottom rather than the top because a claim is the right thing to leave
 * somebody with and the wrong thing to greet them with.
 *
 * Passing it is also what stops the band repeating the masthead — without a
 * tagline the shell prints the masthead there, which would be "MOJITO · MOJITO".
 */
export const APP_TAGLINE = "Intelligent marketing done right";

/**
 * The heading, in two lines.
 *
 * `APP_GREETING` is the lead and `SIGN_IN_HEADING` runs into the product name
 * inline — "It's nice to see you again!" / "Log in to **Mojito**" — which is why
 * the second string ends mid-sentence. See `AuthShellProps.headingLead`.
 */
export const APP_GREETING = "It's nice to see you again!";
export const SIGN_IN_HEADING = "Log in to";

/**
 * The identity providers offered above the credential form.
 *
 * Order is not alphabetical and not a preference — it is the order a person
 * scans, and the top slot is the one that gets pressed without reading. Google
 * leads because a workspace admin almost certainly has a Google identity;
 * Apple follows because a smaller share of them do.
 *
 * Adding a third provider is a real cost: every always-visible option slows
 * every sign-in for everyone (Hick's law). Three is the ceiling before this
 * block needs a "more ways to sign in" disclosure instead.
 */
export const AUTH_PROVIDERS: AuthProvider[] = ["google", "apple"];

/** How each provider names itself on its button. */
export const PROVIDER_LABELS: Record<AuthProvider, string> = {
  apple: "Apple",
  google: "Google",
};

/**
 * What the panel says Mojito is.
 *
 * **This is product voice, not interface copy** — the only text in the module
 * that is neither a label, an error, nor a legal notice. It lives here so there
 * is exactly one file to open when the positioning changes.
 *
 * One statement, held still. It replaced three lines that rotated on a timer:
 * rotating copy asks somebody to wait to find out what a product is, and a door
 * is not a billboard.
 */
export const PANEL_HEADING = "Intelligent marketing, in one console.";

export const PANEL_BODY =
  "Mojito brings your audiences, campaigns and spend into a single view — then surfaces what changed, what it cost, and what to do about it next.";

/**
 * Where the terms and the privacy notice live.
 *
 * **Both are `undefined` today, and that is a statement of fact: the documents
 * do not exist.** The end note renders the two names as plain emphasised text
 * while they are unset, and as real links the moment they are set — so the door
 * can carry the notice without carrying a link to a 404.
 *
 * Shipping `"/terms"` here "for now" is the failure this seam exists to prevent.
 * A dead link in a legal notice is worse than no link: it implies a document was
 * written, and the first person to click it finds out otherwise.
 *
 * Set both in the same change that publishes the documents.
 */
export const TERMS_HREF: string | undefined = undefined;
export const PRIVACY_HREF: string | undefined = undefined;

/**
 * The neutral answer to every password-reset request.
 *
 * Shown whether or not the username exists — same reasoning as
 * `SIGN_IN_REFUSAL`. A reset form that says "no such account" is the cheapest
 * account-enumeration oracle there is, because it needs no password at all.
 */
export const RESET_ACKNOWLEDGEMENT =
  "If that account exists, a reset link is on its way to the email address on file. It can take a few minutes to arrive.";

/**
 * The one thing a failed reset *request* says.
 *
 * This is not a refusal — an unknown username still gets
 * `RESET_ACKNOWLEDGEMENT`. This fires only when the request never reached the
 * server, which is the one failure worth telling somebody about, because
 * retrying is a real fix for it.
 */
export const RESET_REQUEST_FAILURE =
  "We could not send that request. Check your connection and try again.";
