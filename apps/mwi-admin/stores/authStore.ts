"use client";

import { create } from "zustand";

import type { SessionUser } from "@/modules/core/auth";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: SessionUser | null;

  signIn: (input: {
    accessToken: string;
    refreshToken: string;
    user: SessionUser;
  }) => void;
  setTokens: (tokens: { access: string; refresh?: string }) => void;
  setUser: (user: SessionUser) => void;
  signOut: () => void;
}

/**
 * The session.
 *
 * Zustand rather than context because `lib/api.ts` has to read the token from
 * outside React — an Axios interceptor is not in a render tree — and this store
 * exposes `getState()` for exactly that.
 *
 * **The token is not the session.** An access token names a server-side session
 * row; one whose `exp` is still in the future can still be rejected because that
 * row was revoked. So nothing here decodes a token to decide liveness, and
 * nothing schedules a refresh off `exp`. The only authority is a 401.
 *
 * Deliberately in memory only, with no `persist` middleware. Writing a refresh
 * token to `localStorage` makes every XSS a permanent session theft. A reload
 * signing the operator out is the correct trade; when it stops being acceptable
 * the answer is an HttpOnly cookie set by the backend, not `localStorage`.
 */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  refreshToken: null,
  user: null,

  signIn: ({ accessToken, refreshToken, user }) =>
    set({ accessToken, refreshToken, user }),

  // Called by the api client after a successful refresh. The refresh token may
  // rotate; when the server does not send a new one the old one stays valid.
  setTokens: ({ access, refresh }) =>
    set((state) => ({
      accessToken: access,
      refreshToken: refresh ?? state.refreshToken,
    })),

  setUser: (user) => set({ user }),

  signOut: () => set({ accessToken: null, refreshToken: null, user: null }),
}));

/** Read the token from outside React — for the Axios interceptors only. */
export const authTokens = {
  getAccess: () => useAuthStore.getState().accessToken,
  getRefresh: () => useAuthStore.getState().refreshToken,
};
