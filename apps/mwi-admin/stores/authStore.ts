"use client";

import { create } from "zustand";

import type { User } from "@/modules/core/auth";

/** How far the boot-time session restore has got. */
export type RestoreState = "idle" | "pending" | "settled";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  /**
   * Whether the one boot-time `POST /auth/refresh/` has been attempted.
   *
   * The gate needs three answers, not two: *no session*, *a session*, and
   * **"ask me again in a moment"**. Without the third it would bounce a signed-in
   * operator to the door on every reload, in the window before the restore
   * answers — which is the exact failure the restore exists to remove.
   *
   * `"settled"` means *attempted*, not *succeeded*. A failed restore is a
   * settled one, and the gate then does what it always did.
   */
  restore: RestoreState;

  signIn: (input: {
    accessToken: string;
    refreshToken?: string;
    user: User;
  }) => void;
  setTokens: (tokens: { access: string; refresh?: string }) => void;
  setUser: (user: User) => void;
  beginRestore: () => void;
  settleRestore: () => void;
  signOut: () => void;
}

/**
 * The session.
 *
 * Zustand rather than context because `lib/api.ts` has to read the token from
 * **outside React** — an Axios interceptor is not in a render tree — and this
 * store exposes `getState()` for exactly that.
 *
 * ## The token is not the session
 *
 * An access token names a server-side session row, and one whose `exp` is still
 * in the future **can still be rejected** because that row was revoked: a block,
 * a logout, a password change or an MFA change all take effect immediately,
 * regardless of token lifetime.
 *
 * So nothing here decodes a token to decide liveness, and nothing schedules a
 * refresh off `exp`. **The only authority is a 401.**
 *
 * ## Still in memory only, with no `persist`
 *
 * Writing a refresh token to `localStorage` makes every XSS a permanent session
 * theft. That has not changed, and the restore below does not change it.
 *
 * What changed is that the *backend* offers a transport this app can use without
 * holding anything: in production the refresh credential is a
 * `Secure; HttpOnly; SameSite` cookie that **JavaScript cannot read**, which the
 * browser sends on its own. So a reload can recover a session by asking the
 * server, rather than by having kept a secret.
 *
 * The trade that was accepted — *"a reload signing the operator out is
 * correct"* — was accepted for a tool used occasionally. This one is a shop
 * counter, where an accidental refresh is routine; and the answer the old note
 * pointed at (*"the answer is an HttpOnly cookie set by the backend, not
 * `localStorage`"*) is the one now being taken. **Nothing in this file persists
 * anything.**
 *
 * In development the credential comes back in the response body instead, so
 * there is no cookie and the restore simply fails — a reload signs you out, and
 * that difference between the two environments is the contract's, not ours.
 */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  restore: "idle",

  signIn: ({ accessToken, refreshToken, user }) =>
    set({
      accessToken,
      refreshToken: refreshToken ?? null,
      user,
      // A fresh sign-in settles the question the restore was asking.
      restore: "settled",
    }),

  // Called by the api client after a successful refresh. The refresh credential
  // rotates on every use; when the server does not send a new one in the body —
  // which is every production response — the old one stays valid, and in
  // production "the old one" is a cookie this app never had.
  setTokens: ({ access, refresh }) =>
    set((state) => ({
      accessToken: access,
      refreshToken: refresh ?? state.refreshToken,
    })),

  setUser: (user) => set({ user }),

  beginRestore: () => set({ restore: "pending" }),

  /**
   * The restore is over, however it went.
   *
   * Deliberately does **not** touch the session: a successful restore has
   * already called `signIn`, and a failed one had nothing to clear. Keeping the
   * two concerns apart is what stops a late-resolving restore from wiping a
   * session the user established by signing in while it was in flight.
   */
  settleRestore: () => set({ restore: "settled" }),

  signOut: () =>
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      // Stays settled. Re-attempting a restore after a deliberate sign-out would
      // undo it — in production the cookie may still be live for a moment, and
      // the operator asked to leave.
      restore: "settled",
    }),
}));

/** Read the token from outside React — for the Axios interceptors only. */
export const authTokens = {
  getAccess: () => useAuthStore.getState().accessToken,
  getRefresh: () => useAuthStore.getState().refreshToken,
};
