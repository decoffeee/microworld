/**
 * The fixtures seam.
 *
 * The backend is not reachable during this build (plan decision #6), so every
 * `*.api.ts` in the app is written twice over: the **real** `api.*` call, which is
 * type-checked now and is what ships, and a fixture branch in front of it that
 * lets the whole storefront run with no server.
 *
 * Why a runtime flag rather than stubbed bodies: the real call exists and compiles
 * from day one, so Phase 8's cutover is deleting an `if` and a fixtures file — not
 * writing thirty-odd request bodies for the first time against a live server, with
 * nothing already proven.
 *
 * The flag is deliberately **opt-in**. A deploy that forgets to set it serves real
 * data; a deploy that forgets to *unset* it would serve a fake shop, which is far
 * worse than an error page. Absent means live.
 */
export const FIXTURES_ENABLED = process.env.NEXT_PUBLIC_USE_FIXTURES === "true";

/**
 * Simulated latency, so loading and pending states are actually visible while
 * developing against fixtures. Without it every skeleton flashes for one frame and
 * the states the contract requires go untested.
 */
const FIXTURE_DELAY_MS = 220;

export function fixtureDelay<T>(value: T, ms = FIXTURE_DELAY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

/**
 * Throws the way the API does, so a fixture can exercise a real failure branch —
 * a locked account, a price change at checkout — and the UI's handling of it.
 */
export function fixtureError(
  code: string,
  message: string,
  options: { status?: number; details?: Record<string, unknown> } = {},
): never {
  throw {
    code,
    message,
    details: options.details ?? {},
    status: options.status ?? 400,
    isNetworkError: false,
  };
}
