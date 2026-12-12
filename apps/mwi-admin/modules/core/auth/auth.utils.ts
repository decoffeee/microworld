import { SIGN_IN_PATH } from "./auth.constants";

/** The query parameter that carries where to go back to after signing in. */
const RETURN_PARAM = "next";

/**
 * The sign-in URL, remembering `from` when it is a page worth returning to.
 *
 * Used when a session is lost (the API client's auth failure, the admin gate on
 * a cold load), never on a deliberate sign-out — someone who signed out does
 * not want to be put back where they were.
 */
export function signInHref(from?: string | null): string {
  const path = from ? returnPathFrom(from) : null;
  if (!path || path === "/") return SIGN_IN_PATH;
  return `${SIGN_IN_PATH}?${RETURN_PARAM}=${encodeURIComponent(path)}`;
}

/**
 * A same-origin path from untrusted input, or `null`.
 *
 * The value arrives in the URL, so anyone can write it: only a path on this
 * app is accepted (no scheme, no `//host`, no backslash tricks), and never the
 * sign-in page itself.
 */
export function returnPathFrom(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw.includes("\\")) return null;
  try {
    const base = "https://admin.invalid";
    const url = new URL(raw, base);
    if (url.origin !== base) return null;
    if (url.pathname === SIGN_IN_PATH) return null;
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

/** The return path carried on the current sign-in URL, read at call time. */
export function returnPathFromLocation(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  return returnPathFrom(params.get(RETURN_PARAM));
}
