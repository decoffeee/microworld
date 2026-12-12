/**
 * The shopper's session.
 *
 * **The access token lives in memory only.** Where the refresh credential lives
 * depends on the backend's deployment (`customers` §3, contract 2.0+):
 *
 * - **Staging and production** never put it in a response body. It is an
 *   HttpOnly cookie (`microworld_customer_refresh`) the browser sends on the
 *   session calls, so no script here can read it. All this file keeps is a
 *   non-secret hint, `mwi.session`, that a session exists — without it, a boot
 *   restore would spend a refresh call (60/min/IP) on every anonymous visitor.
 * - **Development** returns `refresh` (and, after trusting a device,
 *   `trust_token`) in the body and expects them back in the body. Those are kept
 *   in `localStorage` because there is nowhere else they can survive a reload.
 *   That only ever happens against a development backend.
 *
 * This store holds **session state only**. The profile it caches is the one the
 * login response returned, so the account screen has something to render before
 * its own `GET /customers/me/` resolves; React Query owns the authoritative copy.
 */

import { create } from "zustand";

import type { Profile } from "@/modules/account/auth/auth.types";

/* -------------------------------------------------------------------------- */
/* Storage — every access wrapped                                             */
/* -------------------------------------------------------------------------- */

/**
 * `localStorage` throws, it does not merely return null: Safari private mode, a
 * blocked-site-data setting, and an iframe with storage partitioning all raise on
 * access rather than degrading. Every read and write goes through these.
 *
 * A failure is not an error worth surfacing — it means "this browser will not
 * remember the session", and the shopper simply signs in again. It must never
 * take the page down.
 */
/**
 * Development only — staging/production keep the refresh token in a cookie.
 * Named apart from the 1.x client's `mwi.refresh`, so a token that client left
 * behind is never sent in place of the cookie; that key is dropped on load.
 */
const REFRESH_KEY = "mwi.dev_refresh";
const LEGACY_REFRESH_KEY = "mwi.refresh";
/** Non-secret: "a session exists, try a cookie refresh at boot". */
const SESSION_HINT_KEY = "mwi.session";
/** Development only — staging/production keep the device trust in a cookie. */
const TRUST_KEY = "mwi.trust_token";
const DEVICE_KEY = "mwi.device_id";

function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Storage unavailable — the session simply will not survive a reload. */
  }
}

function clearLocal(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* As above. */
  }
}

/* -------------------------------------------------------------------------- */
/* device_id                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * A client-chosen stable string identifying this browser.
 *
 * The backend uses it to replace a prior session on the same device rather than
 * accumulating one per login, and to evict the least-recently-used session when a
 * sixth device signs in (`customers` §7). So it must be generated **once** and
 * reused on every login from this browser — a fresh id per login would burn
 * through the five-session budget and silently sign the shopper out elsewhere.
 *
 * When storage is unavailable the per-tab fallback is the honest outcome: the
 * device looks new on each load, which costs a session slot but never blocks
 * signing in.
 */
if (typeof window !== "undefined") clearLocal(LEGACY_REFRESH_KEY);

let inMemoryDeviceId: string | null = null;

function newDeviceId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getDeviceId(): string {
  if (inMemoryDeviceId) return inMemoryDeviceId;

  const stored = readLocal(DEVICE_KEY);
  if (stored) {
    inMemoryDeviceId = stored;
    return stored;
  }

  const created = newDeviceId();
  writeLocal(DEVICE_KEY, created);
  inMemoryDeviceId = created;
  return created;
}

/**
 * The device-trust secret `login/verify/` returns in development when the shopper
 * ticks "trust this device". Sent back on the next `login/` so the code step is
 * skipped. In staging/production it is a cookie and this is always undefined.
 *
 * It survives sign-out on purpose, as the cookie does: trust belongs to the
 * browser, not the session.
 */
export function getTrustToken(): string | undefined {
  return readLocal(TRUST_KEY) ?? undefined;
}

export function setTrustToken(token: string | undefined): void {
  if (token) writeLocal(TRUST_KEY, token);
}

/** A human-readable label shown in the backend's session list. Optional there. */
export function getDeviceName(): string | undefined {
  if (typeof navigator === "undefined") return undefined;
  return navigator.userAgent.slice(0, 120);
}

/* -------------------------------------------------------------------------- */
/* The store                                                                  */
/* -------------------------------------------------------------------------- */

export type AuthStatus =
  /** Before `restore()` has run. The UI must not decide anything yet. */
  | "unknown"
  /** A stored refresh token is being exchanged for an access token. */
  | "restoring"
  | "authenticated"
  | "anonymous";

interface AuthState {
  /**
   * The 15-minute customer JWT. **In memory only** — never written to storage.
   * Read it per request; never capture it once at module scope.
   */
  access: string | null;
  /**
   * The opaque, single-use, rotating refresh credential — **development only**.
   * In staging/production it is an HttpOnly cookie and this stays `null`.
   */
  refresh: string | null;
  customer: Profile | null;
  status: AuthStatus;

  /**
   * Where to send the shopper back to after signing in, and what to replay.
   *
   * The plan calls this "the difference between a working store and an abandoned
   * cart": because the API has no guest cart, add-to-cart, wishlist and review all
   * bounce a signed-out shopper to sign-in, and dropping them on the home page
   * afterwards loses the sale.
   */
  returnTo: ReturnIntent | null;

  setSession: (session: {
    access: string;
    refresh?: string;
    customer?: Profile;
  }) => void;
  setAccess: (access: string, refresh?: string) => void;
  setCustomer: (customer: Profile) => void;
  clear: () => void;
  setStatus: (status: AuthStatus) => void;
  setReturnTo: (intent: ReturnIntent | null) => void;
  takeReturnTo: () => ReturnIntent | null;
}

/**
 * What the shopper was trying to do when they hit the sign-in wall.
 *
 * `path` is where to return; `action` is what to replay once the session exists.
 * Both are needed — returning to the product page without adding the item is the
 * bug this type exists to prevent.
 */
export interface ReturnIntent {
  path: string;
  action?:
    | { kind: "add-to-cart"; variant: string; quantity: number }
    | { kind: "wishlist-add"; product: string }
    | { kind: "review"; product: string }
    | { kind: "checkout" };
}

/**
 * Records a new session. A body refresh token (development) is kept; without one
 * (staging/production, cookie transport) any stale development token is dropped,
 * so it can never be sent in place of the cookie. Either way the hint is set.
 */
function storeRefresh(refresh: string | undefined): void {
  if (refresh) writeLocal(REFRESH_KEY, refresh);
  else clearLocal(REFRESH_KEY);
  writeLocal(SESSION_HINT_KEY, "1");
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  access: null,
  refresh: null,
  customer: null,
  status: "unknown",
  returnTo: null,

  setSession: ({ access, refresh, customer }) => {
    storeRefresh(refresh);
    set((state) => ({
      access,
      refresh: refresh ?? null,
      customer: customer ?? state.customer,
      status: "authenticated",
    }));
  },

  /** The refresh response returns `{ access, refresh? }` only — no profile. */
  setAccess: (access, refresh) => {
    storeRefresh(refresh);
    set({ access, refresh: refresh ?? null, status: "authenticated" });
  },

  setCustomer: (customer) => set({ customer }),

  clear: () => {
    clearLocal(REFRESH_KEY);
    clearLocal(SESSION_HINT_KEY);
    // The device id and trust token deliberately survive: they identify the
    // browser, not the session, and reusing the id on the next login is what
    // stops sessions piling up.
    set({ access: null, refresh: null, customer: null, status: "anonymous" });
  },

  setStatus: (status) => set({ status }),

  setReturnTo: (returnTo) => set({ returnTo }),

  /** Reading an intent consumes it — it must not replay twice. */
  takeReturnTo: () => {
    const intent = get().returnTo;
    if (intent) set({ returnTo: null });
    return intent;
  },
}));

/* -------------------------------------------------------------------------- */
/* Non-React access, for the axios interceptor                               */
/* -------------------------------------------------------------------------- */

/**
 * `lib/api.ts` runs outside React and must read the *current* token on every
 * request — capturing it once would send a token that expired fifteen minutes ago
 * and turn every call into a refresh.
 */
export const authBridge = {
  getAccess: () => useAuthStore.getState().access,
  /**
   * The development body token, or `null` (cookie transport). Storage first: it
   * is shared by every tab, so after another tab rotates the token this tab's
   * in-memory copy is the stale one.
   */
  getRefresh: () =>
    readLocal(REFRESH_KEY) ?? useAuthStore.getState().refresh ?? null,
  /**
   * Whether there is a session worth refreshing: one in memory, or one this
   * browser remembers. With the cookie transport there is no token to look at,
   * so the hint is the only signal.
   */
  hasSession: () =>
    Boolean(useAuthStore.getState().access) || hasStoredSession(),
  setAccess: (access: string, refresh?: string) =>
    useAuthStore.getState().setAccess(access, refresh),
  clear: () => useAuthStore.getState().clear(),
};

/** At boot, before any React code runs: does this browser remember a session? */
export function hasStoredSession(): boolean {
  return readLocal(SESSION_HINT_KEY) === "1" || Boolean(readLocal(REFRESH_KEY));
}
