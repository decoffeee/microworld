"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { attachSession, onSessionLost } from "@/lib/api";
import { useSessionRestore } from "@/modules/account/auth";
import { authBridge, useAuthStore } from "@/stores/auth";

/**
 * Wires the session store into the axios instance, and restores the session at boot.
 *
 * **`attachSession` runs at module scope, not in an effect.** An effect runs after
 * the first render, by which time a query on a mounted page may already be in
 * flight — and it would go out with no `Authorization` header, get a 401, and
 * trigger a refresh the shopper did not need. The bridge has no React dependency,
 * so there is no reason to wait for the render cycle.
 */
attachSession(authBridge);

/**
 * Mounted once, inside the providers and the router.
 *
 * Renders nothing. It exists for the two side effects that need to be inside React:
 * the session-lost redirect needs the router, and the boot restore is a query.
 */
export function AppSession() {
  const router = useRouter();
  const setReturnTo = useAuthStore((state) => state.setReturnTo);

  /**
   * What happens when a session cannot be saved — a refresh that failed, or a
   * reuse trip that revoked the whole family.
   *
   * The shopper is sent to sign-in with their current location remembered, so a
   * token expiring mid-browse costs them a sign-in rather than their place. No
   * action is attached: the interceptor cannot know what they were doing, only
   * where they were.
   *
   * Registering a callback is not fetching, so this effect is the right tool.
   */
  useEffect(() => {
    onSessionLost(() => {
      const here =
        typeof window === "undefined"
          ? "/"
          : `${window.location.pathname}${window.location.search}`;

      // Bouncing someone who is already on an auth screen would loop.
      if (here.startsWith("/sign-in") || here.startsWith("/register")) return;

      setReturnTo({ path: here });
      router.push("/sign-in");
    });
  }, [router, setReturnTo]);

  useSessionRestore();

  return null;
}
