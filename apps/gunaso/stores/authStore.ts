"use client";

import { create } from "zustand";

import type { SessionUser } from "@/modules/core/auth";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: SessionUser | null;
  /**
   * True once the store has read whatever persistence there is.
   *
   * Guards render until then: a component that decides "signed out" from an
   * unhydrated store bounces a signed-in operator to sign-in on every reload.
   */
  hydrated: boolean;

  signIn: (input: {
    accessToken: string;
    refreshToken: string;
    user: SessionUser;
  }) => void;
  setTokens: (tokens: { access: string; refresh?: string }) => void;
  setUser: (user: SessionUser) => void;
  signOut: () => void;
  markHydrated: () => void;
}

/**
 * The session.
 *
 * Zustand rather than context because `lib/api.ts` has to read the token from
 * outside React — an Axios interceptor is not in a render tree — and this store
 * exposes `getState()` for exactly that.
 *
 * **The token is not the session.** Every access token names a server-side
 * session row; a token whose `exp` is still in the future can still be rejected
 * because that row was revoked, expired, or displaced by a sixth sign-in. So
 * nothing here decodes a token to decide liveness, and nothing schedules a
 * refresh off `exp`. The only authority is a 401 from the server.
 *
 * Deliberately in memory only, with no `persist` middleware. Writing a refresh
 * token to `localStorage` makes every XSS a permanent session theft, and this
 * application handles citizens' confidential identities. A reload signing the
 * operator out is the correct trade for now; when it stops being acceptable the
 * answer is an HttpOnly cookie set by the backend — which the API already
 * supports in production transport — not `localStorage`.
 */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  hydrated: false,

  signIn: ({ accessToken, refreshToken, user }) =>
    set({ accessToken, refreshToken, user, hydrated: true }),

  // Called by the api client after a successful refresh. The refresh token may
  // rotate; when the server does not send a new one the old one stays valid.
  setTokens: ({ access, refresh }) =>
    set((state) => ({
      accessToken: access,
      refreshToken: refresh ?? state.refreshToken,
    })),

  setUser: (user) => set({ user }),

  signOut: () =>
    set({ accessToken: null, refreshToken: null, user: null, hydrated: true }),

  markHydrated: () => set({ hydrated: true }),
}));

/** Read the token from outside React — for the Axios interceptors only. */
export const authTokens = {
  getAccess: () => useAuthStore.getState().accessToken,
  getRefresh: () => useAuthStore.getState().refreshToken,
};
