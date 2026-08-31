"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/authStore";

import { fetchMe, signIn, signOut } from "./auth.api";
import { SIGN_IN_REFUSAL } from "./auth.constants";
import type { SignInValues } from "./auth.types";

export const authKeys = createQueryKeys("auth");

/** Sign in, store the session, and land on Home. */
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
      // `replace`, not `push`: the door is not somewhere Back should return to.
      router.replace("/");
    },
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
