/**
 * The reset token, read **once** from the URL fragment (`#token=…`).
 *
 * Cached at module scope because the page clears the fragment right after the
 * first read (`history.replaceState`) — a second read would find nothing. On
 * the server there is no `location`, so the server snapshot is `undefined`
 * ("not read yet") rather than `null` ("no token").
 */
let captured: string | null | undefined;

export function readResetToken(): string | null {
  if (captured !== undefined) return captured;
  const match = /(?:^|&)token=([^&]+)/.exec(window.location.hash.slice(1));
  captured = match?.[1] ? decodeURIComponent(match[1]) : null;
  return captured;
}

export function readResetTokenOnServer(): undefined {
  return undefined;
}

/** Nothing changes the snapshot after the first read. */
export function subscribeToNothing(): () => void {
  return () => {};
}

/** Takes the token out of the address bar, history entry included. */
export function clearTokenFromUrl(): void {
  if (!window.location.hash) return;
  window.history.replaceState(
    null,
    "",
    window.location.pathname + window.location.search,
  );
}
