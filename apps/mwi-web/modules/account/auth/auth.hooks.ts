"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { isSessionEnded, refreshSession } from "@/lib/api";
import { ERROR, hasCode, isApiError, toApiError } from "@/lib/errors";
import {
  authBridge,
  getDeviceId,
  getDeviceName,
  getTrustToken,
  hasStoredSession,
  setTrustToken,
  useAuthStore,
  type ReturnIntent,
} from "@/stores/auth";

import * as authApi from "./auth.api";
import { customerKeys } from "./auth.keys";
import type { RegisterValues, SignInValues } from "./auth.schema";
import type { CodeChallenge, LoginResult, SignInOutcome } from "./auth.types";

/*
 * No `@mantine/notifications` in this file, deliberately: every user-facing
 * message is a rendering decision and belongs to the component that has the
 * layout to place it in. A hook exposing `mutation.error` lets the sign-in screen
 * render a blocking panel for a lockout and an inline field error for a validation
 * failure — a toast fired from here could only ever do one of those.
 */

/* -------------------------------------------------------------------------- */
/* Boot restore                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Exchanges the remembered session for an access token once, at boot — the body
 * token in development, the HttpOnly cookie in staging/production (where all
 * this browser holds is the `mwi.session` hint).
 *
 * This is a `useQuery` and not a `useEffect` for two reasons, one of them a repo
 * rule: server state belongs to React Query, and an effect that fetches is a
 * blocked anti-pattern. The other is behavioural — `staleTime: Infinity` plus
 * `retry: false` is exactly the semantics wanted here. One attempt, never
 * repeated: a refresh that fails means the session is gone, and retrying an
 * already-rotated token is what revokes the entire session family.
 *
 * The plan asks for this "before first paint". A client component cannot truly
 * block paint, so the honest equivalent is the `status` field: it starts `unknown`
 * and no gated UI may decide anything until it settles. That is what
 * `useIsAuthResolved` is for — without it, a signed-in shopper sees "Sign in" flash
 * in the nav on every page load.
 */
export function useSessionRestore() {
  const setStatus = useAuthStore((state) => state.setStatus);

  return useQuery({
    queryKey: ["session", "restore"],
    queryFn: async () => {
      if (!hasStoredSession()) {
        setStatus("anonymous");
        return null;
      }

      setStatus("restoring");
      try {
        await refreshSession();
        return true;
      } catch (thrown) {
        // Expired, revoked, or a reuse trip (a 401): the session is over, and
        // there is nothing to report — they simply are not signed in any more.
        // Anything else (offline, a 5xx, a throttle) leaves the server session
        // alive, so the remembered session is kept for the next page load.
        if (isSessionEnded(toApiError(thrown))) authBridge.clear();
        else setStatus("anonymous");
        return null;
      }
    },
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** True once the session question has an answer, either way. */
export function useIsAuthResolved(): boolean {
  const status = useAuthStore((state) => state.status);
  return status === "authenticated" || status === "anonymous";
}

export function useIsSignedIn(): boolean {
  return useAuthStore((state) => state.status) === "authenticated";
}

export function useCustomer() {
  return useAuthStore((state) => state.customer);
}

/* -------------------------------------------------------------------------- */
/* Return-to intent                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Sends a signed-out shopper to sign-in, remembering where they were and what they
 * were doing.
 *
 * This is the whole difference between a working store and an abandoned cart. The
 * API has **no guest cart and no guest checkout**, so add-to-cart, wishlist and
 * review all hit this wall; dropping the shopper on the home page afterwards loses
 * the sale, and returning them to the product page without performing the action
 * they clicked loses it almost as reliably.
 *
 * Returns `true` when the caller may proceed, `false` when it has navigated away.
 */
export function useRequireAuth() {
  const router = useRouter();
  const isSignedIn = useIsSignedIn();
  const setReturnTo = useAuthStore((state) => state.setReturnTo);

  return useCallback(
    (intent: ReturnIntent): boolean => {
      if (isSignedIn) return true;
      setReturnTo(intent);
      router.push("/sign-in");
      return false;
    },
    [isSignedIn, router, setReturnTo],
  );
}

/* -------------------------------------------------------------------------- */
/* Copy the screens share                                                     */
/* -------------------------------------------------------------------------- */

/**
 * The refusal sentence for `CUSTOMERS_CREDENTIALS_INVALID`: unknown email and
 * wrong password are indistinguishable by design. A blocked account
 * (`CUSTOMERS_ACCOUNT_BLOCKED`) is a different case — the contract says to show
 * a support path, not a retry.
 */
export const CREDENTIALS_REFUSAL =
  "Those details do not match an account. Check your email and password.";

/**
 * What the sign-in screen renders for a lockout.
 *
 * A distinct, blocking state rather than the generic rate-limit toast: this 429
 * carries **no `Retry-After`**. It does carry `details.locked_until` (ISO 8601
 * UTC), which a screen may show; the 15 minutes below is the contract's lock.
 */
export const LOCKOUT_MESSAGE =
  "Too many failed attempts, so this account is locked for about 15 minutes. " +
  "Nothing is wrong with your account — wait, then try again.";

/* -------------------------------------------------------------------------- */
/* Sign in / register / sign out                                              */
/* -------------------------------------------------------------------------- */

/**
 * What every successful sign-in does, from the password step or the code step:
 * store the session, drop whatever the previous occupant cached, and return the
 * shopper to where they were.
 */
function useCompleteSignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);
  const takeReturnTo = useAuthStore((state) => state.takeReturnTo);

  return useCallback(
    (result: LoginResult) => {
      setTrustToken(result.trust_token);
      setSession(result);
      queryClient.removeQueries({ queryKey: customerKeys.all });

      const intent = takeReturnTo();
      router.push(intent?.path ?? "/account");
    },
    [queryClient, router, setSession, takeReturnTo],
  );
}

/** The challenge carried by a `CUSTOMERS_OTP_REQUIRED`, if that is what this is. */
function toCodeChallenge(thrown: unknown): CodeChallenge | null {
  if (!isApiError(thrown) || thrown.code !== ERROR.CUSTOMERS_OTP_REQUIRED) {
    return null;
  }
  const { challenge_id, expires_at } = thrown.details;
  if (typeof challenge_id !== "string" || typeof expires_at !== "string") {
    return null;
  }
  return { challenge_id, expires_at };
}

/**
 * The password step. On a trusted browser it signs in; otherwise the backend
 * emails a code and answers 401 `CUSTOMERS_OTP_REQUIRED`, which this turns into
 * the `code-required` outcome (with the challenge) rather than an error — the
 * screen moves to the code step and calls `useVerifySignIn`.
 */
export function useSignIn() {
  const completeSignIn = useCompleteSignIn();

  return useMutation({
    mutationFn: async (values: SignInValues): Promise<SignInOutcome> => {
      const attempt = () =>
        authApi.login({
          email: values.email,
          password: values.password,
          device_id: getDeviceId(),
          device_name: getDeviceName(),
          trust_token: getTrustToken(),
        });

      try {
        // A sign-in on this same device collided: the contract says retry once.
        const result = await attempt().catch((thrown: unknown) => {
          if (!hasCode(thrown, ERROR.CUSTOMERS_SESSION_CONFLICT)) throw thrown;
          return attempt();
        });
        return { kind: "signed-in", result };
      } catch (thrown) {
        const challenge = toCodeChallenge(thrown);
        if (challenge) return { kind: "code-required", challenge };
        throw thrown;
      }
    },

    onSuccess: (outcome) => {
      if (outcome.kind === "signed-in") completeSignIn(outcome.result);
    },
  });
}

/**
 * The code step: finishes the sign-in with the emailed 6-digit code.
 * `trustDevice` skips the code on this browser for 90 days.
 *
 * `CUSTOMERS_OTP_INVALID` → retype. `CUSTOMERS_CHALLENGE_INVALID` or
 * `CUSTOMERS_SESSION_CONFLICT` → back to the password step.
 */
export function useVerifySignIn() {
  const completeSignIn = useCompleteSignIn();

  return useMutation({
    mutationFn: (input: {
      challengeId: string;
      code: string;
      trustDevice: boolean;
    }) =>
      authApi.verifyLogin({
        challenge_id: input.challengeId,
        code: input.code,
        device_id: getDeviceId(),
        trust_device: input.trustDevice,
      }),

    onSuccess: completeSignIn,
  });
}

/**
 * "Send a new code". On `CUSTOMERS_OTP_RATE_LIMITED` hide the link — there is no
 * `Retry-After` to count down.
 */
export function useResendSignInCode() {
  return useMutation({
    mutationFn: (challengeId: string) =>
      authApi.resendLoginCode({
        challenge_id: challengeId,
        device_id: getDeviceId(),
      }),
  });
}

/**
 * Register. **No automatic sign-in afterwards**, and no redirect: the backend
 * answers 202 identically whether or not the address already had an account, and
 * a follow-up login would undo that (a known address with a different password
 * fails, a new one asks for a code). The screen says "check your email" either
 * way; the new account's link (or its first login code) verifies the address.
 */
export function useRegister() {
  return useMutation({
    mutationFn: (values: RegisterValues) =>
      authApi.register({
        email: values.email,
        password: values.password,
        name: values.name,
        phone: values.phone || undefined,
        newsletter_opt_in: values.newsletter_opt_in,
        marketing_opt_in: values.marketing_opt_in,
      }),
  });
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clear = useAuthStore((state) => state.clear);

  return useMutation({
    mutationFn: () => authApi.logout(),

    /**
     * `onSettled`, not `onSuccess`. A shopper who clicks sign-out has to end up
     * signed out locally even if the request never left the building — and the
     * access token expires in fifteen minutes regardless. Leaving them apparently
     * signed in because the network hiccuped is the worse failure.
     *
     * The caller can still read `mutation.error` to mention that other devices may
     * stay signed in a little longer; a 401 here is not worth mentioning at all,
     * since it means the session had already expired, which is the desired end
     * state.
     */
    onSettled: () => {
      clear();
      queryClient.removeQueries({ queryKey: customerKeys.all });
      router.push("/");
    },
  });
}
