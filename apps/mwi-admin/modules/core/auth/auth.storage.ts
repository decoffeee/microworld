/**
 * The two things this browser remembers between sessions — and neither is a
 * credential.
 *
 * `stores/authStore.ts` holds the session **in memory with no `persist`**,
 * because a refresh token in `localStorage` turns every XSS into a permanent
 * session theft. That decision is older than either value here and outranks
 * both, so both were designed to fit it.
 *
 * ## Why every call is wrapped
 *
 * **`localStorage` throws** — it does not return null — in Safari's private mode
 * and wherever site data is blocked by policy. An unguarded read here would
 * crash the sign-in page, which is the one page nobody can route around. Every
 * failure is swallowed and treated as "not stored", which is the correct
 * behaviour for storage that will not store.
 */

const REMEMBERED_USERNAME_KEY = "mwi-admin-remembered-username";
const DEVICE_ID_KEY = "mwi-admin-device-id";

/**
 * What "Remember me" actually remembers: the username, and nothing else.
 *
 * **It deliberately does not keep you signed in.** A username is barely a
 * secret: it is printed on screen as you type it, the browser's own autofill
 * already stores it, and on its own it opens nothing. Keeping it saves the one
 * piece of typing a returning admin does every session, at a risk that does not
 * resemble the one we declined.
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

/**
 * This browser's `device_id` — required on **every** login.
 *
 * ## What it is
 *
 * A client-generated stable string, up to 255 characters, **not validated by
 * the server** (`authenticate` §3): *"a UUID is recommended but not
 * server-validated; any stable non-empty string works."* Generated once here,
 * persisted, and reused on every login from this browser.
 *
 * ## Why losing it costs something
 *
 * **One active session per device, at most three devices concurrently.** A login
 * with a *new* `device_id` while three are already active is
 * `AUTH_DEVICE_LIMIT_REACHED` (409). Re-logging in on an **existing** id revokes
 * and replaces that device's session and **uses no new slot**.
 *
 * So a lost id is not a lost session — it is a **burned slot**, and after three
 * of them the door stops opening until somebody signs out elsewhere. That is the
 * whole reason this is persisted rather than generated per load.
 *
 * ## Why a failed write still returns an id
 *
 * When storage is blocked, this hands back a fresh id anyway. The consequence is
 * that such a browser burns a slot on every sign-in — which is bad, and is
 * strictly better than the alternative, which is a door that cannot be used at
 * all. A person in a private window should be able to sign in once.
 *
 * `crypto.randomUUID` is available in every browser this app supports and needs
 * no polyfill; it is guarded only because the whole function has to be.
 */
export function readOrCreateDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;

    const fresh = crypto.randomUUID();
    window.localStorage.setItem(DEVICE_ID_KEY, fresh);
    return fresh;
  } catch {
    // Storage is blocked. Return a usable id that will not survive the reload —
    // see the docblock for why that is the right trade.
    try {
      return crypto.randomUUID();
    } catch {
      // `crypto` itself is unavailable, which means a non-secure context. The
      // server accepts any stable non-empty string, so a time-and-random
      // fallback is contract-valid; it is only ever reached on http:// to a
      // non-localhost host, which this app is not deployed to.
      return `mwi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    }
  }
}

/**
 * A label for this device, sent as the optional `device_name`.
 *
 * Free text up to 255 characters, and it comes back on the `Session` read shape
 * — which is the whole point: on `/security` it is the only thing that
 * distinguishes one row from another, and an IP address is not something a
 * person recognises their own laptop by.
 *
 * Derived from the user agent rather than asked for. A "name this device" prompt
 * on the sign-in page would be a question in front of somebody who came to do
 * one thing, and the answer it gets is worse than the guess.
 *
 * Deliberately coarse. It says *what kind of thing this is*, which is enough to
 * tell three rows apart, and it avoids parsing a user-agent string into a
 * version number that will be wrong within a year.
 */
export function describeThisDevice(): string {
  try {
    const ua = window.navigator.userAgent;
    const platform = /iPhone|iPad|iPod/i.test(ua)
      ? "iOS"
      : /Android/i.test(ua)
        ? "Android"
        : /Macintosh|Mac OS X/i.test(ua)
          ? "Mac"
          : /Windows/i.test(ua)
            ? "Windows"
            : /Linux/i.test(ua)
              ? "Linux"
              : "Unknown device";

    const browser =
      // Order matters: Edge and Chrome both claim Safari, and Chrome claims
      // Edge's engine. Test the most specific claim first.
      /Edg\//.test(ua)
        ? "Edge"
        : /OPR\//.test(ua)
          ? "Opera"
          : /Chrome\//.test(ua)
            ? "Chrome"
            : /Firefox\//.test(ua)
              ? "Firefox"
              : /Safari\//.test(ua)
                ? "Safari"
                : undefined;

    return browser ? `${platform} · ${browser}` : platform;
  } catch {
    return "Unknown device";
  }
}
