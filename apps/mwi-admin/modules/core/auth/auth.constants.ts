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
 * The module's two routes, named once.
 *
 * The forms link to each other in both directions, and a typo in either
 * direction strands somebody who is already locked out. Both are re-exported
 * from the module barrel so `app/` and the layouts read the same two strings.
 */
export const SIGN_IN_PATH = "/sign-in";
export const FORGOT_PASSWORD_PATH = "/forgot-password";

/** The product name, shown on the door. */
export const APP_NAME = "Microworld";

/**
 * The line beside the mark, at the top of the column.
 *
 * Just the name. The lockup's whole job is to say whose door this is before
 * anything else is read, and a tagline up there answers a question nobody has
 * asked yet.
 */
export const APP_MASTHEAD = "Microworld";

/**
 * The line at the foot of the column, beside the product name.
 *
 * `AuthShell` prints `brand.title` and then this, so the band reads as one
 * sentence: **MICROWORLD · STAFF CONSOLE**. It goes at the bottom rather than
 * the top because it is a label on the door, not a greeting through it.
 *
 * Passing it is also what stops the band repeating the masthead — without a
 * tagline the shell prints the masthead there, which would read
 * "MICROWORLD · MICROWORLD".
 *
 * It says *staff console* rather than a claim about the product. This is not the
 * storefront's door: everyone who reaches it was handed a credential by the
 * owner, and the useful thing to tell them is which of the two Microworld
 * logins this is. The storefront's own sign-in lives in `mwi-web` and issues a
 * different token entirely — a staff token is refused on a customer endpoint,
 * and a customer token here.
 */
export const APP_TAGLINE = "Staff console";

/**
 * The heading, in two lines.
 *
 * `APP_GREETING` is the lead and `SIGN_IN_HEADING` runs into the product name
 * inline — "Welcome back." / "Sign in to **Microworld**" — which is why
 * the second string ends mid-sentence. See `AuthShellProps.headingLead`.
 */
export const APP_GREETING = "Welcome back.";
export const SIGN_IN_HEADING = "Sign in to";

/**
 * What the panel says this console is.
 *
 * **Not product voice.** The clone this was taken from sold itself here, because
 * its door faced buyers. This one does not: everyone who reads it already works
 * at the store. So the panel does the only useful thing left — it names the
 * surface, so somebody with both Microworld logins open knows which tab they
 * are in before they start typing a credential into the wrong one.
 *
 * One statement, held still.
 */
export const PANEL_HEADING = "The store, from behind the counter.";

export const PANEL_BODY =
  "Catalogue, stock, orders, customers and the company profile — one console, one login each, and every change on the record.";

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
