const REMEMBERED_USERNAME_KEY = "mwi-admin-remembered-username";

/**
 * What "Remember me" actually remembers: the username, and nothing else.
 *
 * **It deliberately does not keep you signed in.** `stores/authStore.ts` holds
 * the session in memory with no `persist`, because a refresh token in
 * `localStorage` turns every XSS into a permanent session theft. That decision
 * is older than this checkbox and outranks it — so the checkbox was built to fit
 * it rather than the other way round.
 *
 * A username is a different kind of secret, which is to say barely one: it is
 * printed on the screen as you type it, it is what the browser's own autofill
 * already stores, and on its own it opens nothing. Keeping it saves the one
 * piece of typing a returning admin does every session, at a risk that does not
 * resemble the one we declined.
 *
 * If this is ever meant to keep a session alive across a reload, the answer is
 * an HttpOnly cookie — not widening what this file writes.
 *
 * ## Why every call is wrapped
 *
 * `localStorage` **throws** rather than returning null in Safari's private mode
 * and wherever site data is blocked by policy. An unguarded read here would
 * crash the sign-in page — the one page a person cannot route around — to save
 * them typing eight characters. Every failure is swallowed and treated as "not
 * remembered", which is the correct behaviour for storage that will not store.
 */
export function readRememberedUsername(): string | undefined {
  try {
    return window.localStorage.getItem(REMEMBERED_USERNAME_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

export function writeRememberedUsername(username: string): void {
  try {
    window.localStorage.setItem(REMEMBERED_USERNAME_KEY, username);
  } catch {
    // Nothing to recover. The box stays ticked for this session and simply has
    // nothing to show for it on the next one.
  }
}

export function forgetRememberedUsername(): void {
  try {
    window.localStorage.removeItem(REMEMBERED_USERNAME_KEY);
  } catch {
    // As above.
  }
}
