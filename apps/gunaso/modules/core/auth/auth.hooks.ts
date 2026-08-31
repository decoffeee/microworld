"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/authStore";

import {
  changePassword,
  fetchMe,
  fetchSessions,
  revokeSession,
  signIn,
  signOut,
} from "./auth.api";
import { SIGN_IN_REFUSAL } from "./auth.constants";
import type { PasswordChangeValues, SignInValues } from "./auth.types";

export const authKeys = createQueryKeys("auth");

/**
 * Sign in, then route on the account's own answer.
 *
 * `mustChangePassword` decides the destination. **Nothing on the server forces
 * the renewal — the portal does**, which is why the branch lives here, at the
 * one place a session begins, rather than in a guard that a later route could
 * be reached around.
 */
export function useSignIn() {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.signIn);

  return useAppMutation({
    mutationFn: (values: SignInValues) => signIn(values),
    // No success notification. The screen changes, which is the feedback; a
    // toast saying "signed in" over a page that visibly just signed you in is
    // noise (.claude/DESIGN.md §1.7).
    errorMessage: SIGN_IN_REFUSAL,
    onSuccess: (result) => {
      setSession({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: result.user,
      });
      router.replace(
        result.user.mustChangePassword ? "/password-renewal" : "/",
      );
    },
  });
}

/**
 * Change the password.
 *
 * Used by both the forced renewal screen and the settings panel, because they
 * are the same act with different framing. `onDone` is where they differ.
 */
export function useChangePassword(onDone?: () => void) {
  const setUser = useAuthStore((state) => state.setUser);

  return useAppMutation({
    mutationFn: (values: PasswordChangeValues) => changePassword(values),
    successMessage: "Password changed. Every other device has been signed out.",
    onSuccess: (user) => {
      setUser(user);
      onDone?.();
    },
  });
}

/** This account's own sessions. */
export function useSessions() {
  return useQuery({
    queryKey: authKeys.list({ scope: "self" }),
    queryFn: fetchSessions,
  });
}

export function useRevokeSession() {
  return useAppMutation({
    mutationFn: (sessionId: string) => revokeSession(sessionId),
    successMessage: "That session has been ended.",
    invalidateKeys: [authKeys.lists()],
  });
}

/**
 * The signed-in operator.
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
 * failed logout that leaves the operator apparently signed in is the worse of
 * the two failures at a shared counter terminal.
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
