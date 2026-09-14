/**
 * The shopper's session.
 *
 * Decision #5 of the build plan: **the access token lives in memory only, the
 * refresh token in `localStorage`.** The trade is deliberate — a shopper who
 * reloads mid-purchase keeps their cart instead of being thrown back to sign-in,
 * at the cost of a refresh credential readable by any script on this origin.
 *
 * The backend explicitly hands this decision to the client: the HttpOnly-cookie
 * transport used by the staff surface was never wired for customers, and
 * `customers` §9 states that where the client stores the refresh token "is
 * currently the client's problem". That is logged as open question #4 — if the
 * cookie transport ships, this file is the only place that changes.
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
const REFRESH_KEY = "mwi.refresh";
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
  /** The opaque, single-use, rotating refresh credential. Not a JWT. */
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
    refresh: string;
    customer?: Profile;
  }) => void;
  setAccess: (access: string, refresh: string) => void;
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

export const useAuthStore = create<AuthState>()((set, get) => ({
  access: null,
  refresh: null,
  customer: null,
  status: "unknown",
  returnTo: null,

  setSession: ({ access, refresh, customer }) => {
    writeLocal(REFRESH_KEY, refresh);
    set((state) => ({
      access,
      refresh,
      customer: customer ?? state.customer,
      status: "authenticated",
    }));
  },

  /** The refresh response returns `{ access, refresh }` only — no profile. */
  setAccess: (access, refresh) => {
    writeLocal(REFRESH_KEY, refresh);
    set({ access, refresh, status: "authenticated" });
  },

  setCustomer: (customer) => set({ customer }),

  clear: () => {
    clearLocal(REFRESH_KEY);
    // The device id deliberately survives: it identifies the browser, not the
    // session, and reusing it on the next login is what stops sessions piling up.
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
  getRefresh: () => useAuthStore.getState().refresh,
  setAccess: (access: string, refresh: string) =>
    useAuthStore.getState().setAccess(access, refresh),
  clear: () => useAuthStore.getState().clear(),
  /** The refresh token found in storage at boot, before any React code runs. */
  storedRefresh: () => readLocal(REFRESH_KEY),
};
