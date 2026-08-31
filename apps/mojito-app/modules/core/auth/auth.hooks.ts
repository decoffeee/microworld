"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/authStore";

import {
  fetchMe,
  requestPasswordReset,
  signIn,
  signInWithProvider,
  signOut,
} from "./auth.api";
import {
  PROVIDER_REFUSAL,
  RESET_REQUEST_FAILURE,
  SIGN_IN_REFUSAL,
} from "./auth.constants";
import type {
  AuthProvider,
  ForgotPasswordValues,
  SignInResult,
  SignInValues,
} from "./auth.types";

export const authKeys = createQueryKeys("auth");

/**
 * Where a session begins.
 *
 * Both sign-in paths land here rather than each doing their own store write and
 * their own redirect. There is exactly one place a session starts, so there is
 * exactly one place to get it wrong.
 */
function useSessionStart() {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.signIn);

  return useCallback(
    (result: SignInResult) => {
      setSession({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: result.user,
      });
      // `replace`, not `push`: the door is not somewhere Back should return to.
      router.replace("/");
    },
    [router, setSession],
  );
}

/** Sign in with a username and password, store the session, and land on Home. */
export function useSignIn() {
  const startSession = useSessionStart();

  return useAppMutation({
    mutationFn: (values: SignInValues) => signIn(values),
    // No success notification. The screen changes, which is the feedback; a
    // toast saying "signed in" over a page that visibly just signed you in is
    // noise (.claude/DESIGN.md §1.7).
    errorMessage: SIGN_IN_REFUSAL,
    onSuccess: startSession,
  });
}

/**
 * Sign in through an identity provider.
 *
 * A separate mutation from `useSignIn`, not a flag on it, because the two have
 * different pending targets: this one's spinner belongs on the pressed provider
 * button, and sharing a mutation would light both buttons and the submit at
 * once. `mutation.variables` carries which provider is in flight, so the screen
 * can spin exactly one.
 */
export function useSignInWithProvider() {
  const startSession = useSessionStart();

  return useAppMutation({
    mutationFn: (provider: AuthProvider) => signInWithProvider(provider),
    errorMessage: PROVIDER_REFUSAL,
    onSuccess: startSession,
  });
}

/**
 * Ask for a password-reset link.
 *
 * A rejected promise here means the request never reached the server; an
 * *unknown username* resolves successfully, because the endpoint must not say
 * which usernames exist.
 *
 * **`errorMessage` is not optional here, and omitting it is a security bug.**
 * `useAppMutation` shows a red notification on every rejection unconditionally,
 * and with no `errorMessage` it falls back to `getApiErrorMessage(error)` — the
 * server's own words. On the one screen in the app that must never say whether
 * an account exists, that would put `account_not_found` in a toast beside a
 * deliberately neutral inline message.
 *
 * It is unreachable today only because `resetRequestFixture` never throws. It
 * would have fired on the first real `api.post`.
 */
export function useRequestPasswordReset() {
  return useAppMutation({
    mutationFn: (values: ForgotPasswordValues) => requestPasswordReset(values),
    errorMessage: RESET_REQUEST_FAILURE,
  });
}

/**
 * The signed-in user.
 *
 * Reads the store first — the sign-in response already carried the user — and
 * only queries when the store is empty. Enabled off the access token so a
 * signed-out app never fires it.
 */
export function useSessionUser() {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);

  const query = useQuery({
    queryKey: authKeys.detail("me"),
    queryFn: fetchMe,
    enabled: Boolean(accessToken) && !user,
  });

  return user ?? query.data ?? null;
}

/**
 * Sign out.
 *
 * The local session is cleared **whether or not the server call succeeds**. A
 * failed logout that leaves someone apparently signed in is the worse of the
 * two failures.
 */
export function useSignOut() {
  const router = useRouter();
  const clear = useAuthStore((state) => state.signOut);

  return useCallback(async () => {
    try {
      await signOut();
    } finally {
      clear();
      router.replace("/sign-in");
    }
  }, [clear, router]);
}
