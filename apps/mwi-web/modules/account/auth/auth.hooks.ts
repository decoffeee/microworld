"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { refreshSession } from "@/lib/api";
import { toApiError, type ApiError } from "@/lib/errors";
import {
  authBridge,
  getDeviceId,
  getDeviceName,
  useAuthStore,
  type ReturnIntent,
} from "@/stores/auth";

import * as authApi from "./auth.api";
import { customerKeys } from "./auth.keys";
import type { RegisterValues, SignInValues } from "./auth.schema";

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
 * Exchanges the stored refresh token for an access token once, at boot.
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
      const stored = authBridge.storedRefresh();
      if (!stored) {
        setStatus("anonymous");
        return null;
      }

      setStatus("restoring");
      try {
        await refreshSession(stored);
        return true;
      } catch {
        // Expired, revoked, or a reuse trip. `lib/api.ts` has already cleared the
        // session; there is nothing to report to the shopper — they were not
        // signed in, they simply are not any more.
        authBridge.clear();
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
 * One refusal sentence for invalid credentials *and* a blocked account.
 *
 * The API returns two different codes but they must read identically to the
 * shopper: disclosing which would confirm that an email has an account, which the
 * backend deliberately hides — by response *and* by timing. Two messages here
 * would undo that on the client.
 */
export const CREDENTIALS_REFUSAL =
  "Those details do not match an account. Check your email and password.";

/**
 * What the sign-in screen renders for a lockout.
 *
 * A distinct, blocking state rather than the generic rate-limit toast: this 429 is
 * the one in the whole project that carries **no `Retry-After`**, so there is no
 * countdown to show and any "try again in N seconds" copy would be invented. The
 * exact duration is open question #21; the 15 minutes below is from the contract's
 * own side-effects note on login, not a guess.
 */
export const LOCKOUT_MESSAGE =
  "Too many failed attempts, so this account is locked for about 15 minutes. " +
  "Nothing is wrong with your account — wait, then try again.";

/**
 * Why there is no "Forgot password?" link, for the reader who comes to add one.
 *
 * There is no outbound email channel in the backend at all, and no staff-side
 * reset either — `customers` §9 is explicit that "the forgot-password screen cannot
 * be built against this version". A link to a screen that cannot work is worse than
 * no link, so the sign-in footer points at the store's real contact details
 * instead. Open question #2.
 */
export const NO_PASSWORD_RESET_NOTE =
  "Forgotten your password? We cannot reset it online yet — please contact the " +
  "store and we will sort it out.";

/* -------------------------------------------------------------------------- */
/* Sign in / register / sign out                                              */
/* -------------------------------------------------------------------------- */

export function useSignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);
  const takeReturnTo = useAuthStore((state) => state.takeReturnTo);

  return useMutation({
    mutationFn: (values: SignInValues) =>
      authApi.login({
        email: values.email,
        password: values.password,
        device_id: getDeviceId(),
        device_name: getDeviceName(),
      }),

    onSuccess: (result) => {
      setSession(result);
      // The previous occupant of this cache was either nobody or a different
      // shopper. Either way, none of it is theirs.
      queryClient.removeQueries({ queryKey: customerKeys.all });

      const intent = takeReturnTo();
      router.push(intent?.path ?? "/account");
    },
  });
}

/**
 * Register, then sign in with the same credentials.
 *
 * The contract returns a Profile and **no tokens** from registration — "log in
 * next". Making the shopper retype what they just typed is a needless drop-off, so
 * the second call is made for them. It is a real second request, against a
 * 20/min/IP throttle that is ample for it.
 *
 * If the login half fails the account still exists, which is why the error is
 * re-coded rather than passed through: a shopper told "registration failed" will
 * try again and hit `CUSTOMERS_EMAIL_TAKEN` on an account that is already theirs.
 */
export function useRegister() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);
  const takeReturnTo = useAuthStore((state) => state.takeReturnTo);

  return useMutation({
    mutationFn: async (values: RegisterValues) => {
      const profile = await authApi.register({
        email: values.email,
        password: values.password,
        name: values.name,
        phone: values.phone || undefined,
        newsletter_opt_in: values.newsletter_opt_in,
        marketing_opt_in: values.marketing_opt_in,
      });

      try {
        const session = await authApi.login({
          email: values.email,
          password: values.password,
          device_id: getDeviceId(),
          device_name: getDeviceName(),
        });
        return { profile, session };
      } catch (thrown) {
        const wrapped: ApiError = {
          ...toApiError(thrown),
          code: "REGISTERED_BUT_NOT_SIGNED_IN",
          message:
            "Your account was created, but we could not sign you in. " +
            "Please sign in with the details you just chose.",
        };
        throw wrapped;
      }
    },

    onSuccess: ({ session }) => {
      setSession(session);
      queryClient.removeQueries({ queryKey: customerKeys.all });

      const intent = takeReturnTo();
      router.push(intent?.path ?? "/account");
    },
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
