"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { BrandSplash } from "@/components";
import {
  landingFor,
  SIGN_IN_PATH,
  useSessionRestore,
  useSessionUser,
} from "@/modules/core/auth";
import { useAuthStore } from "@/stores/authStore";

import type { LayoutForcedProps } from "./forced-layout.types";

/**
 * The gate for the two forced routes — `/force-password-change` and
 * `/mfa-enroll`.
 *
 * ## Why these routes need a gate of their own
 *
 * They are deliberately **outside** `(admin)`, because `LayoutAdmin` is what
 * redirects *to* them: a route inside the gate that the gate sends you to is a
 * loop. And they cannot be ungated either — without a token there is no account
 * to change a password on, and `POST /auth/mfa/enroll/` would 401 into a screen
 * that had already promised a secret.
 *
 * They also cannot use the admin chrome. A rail full of links the operator is
 * not allowed to follow is a lie about where they are, and the whole point of a
 * forced gate is that there is one way out. So they render on the pre-auth door
 * instead, and this is the layout that guards them.
 *
 * ## One expression covers every case
 *
 * `landingFor(user)` answers *"where does this account belong right now?"* from
 * the two forced flags. Comparing it to the current path resolves all four
 * situations at once, with no separate branches to keep in step:
 *
 * | Situation | `landingFor` | Effect |
 * | --- | --- | --- |
 * | Flag still set, right route | this path | render |
 * | Flag cleared — they are done | `/` | leave, into the app |
 * | Both flags set, wrong route first | the other gate | swap, in the contract's order |
 * | Never needed this gate at all | `/` | leave |
 *
 * The third row is why the comparison is worth more than a per-page flag check:
 * a freshly provisioned superadmin has **both** flags, and §7 asks for the
 * password change first because it revokes every session. A person who typed
 * `/mfa-enroll` into the address bar is moved to the one that comes first,
 * rather than being allowed to enrol and then immediately lose the session.
 *
 * `landingFor` is shared with `useSessionStart` and `LayoutAdmin`, so the door,
 * the admin gate and this one cannot disagree about the order.
 *
 * ## It restores too
 *
 * `useSessionRestore` runs here as well, so reloading *on* a forced gate — which
 * is exactly what somebody does when they are confused by one — recovers the
 * session instead of bouncing to the door and starting over.
 *
 * ### Output contract
 *
 * Loading is `BrandSplash` while the restore settles or the user loads.
 * Permission-denied is the redirect to sign-in. Every other state belongs to the
 * page inside.
 */
export function LayoutForced({ children }: LayoutForcedProps) {
  const pathname = usePathname();
  const router = useRouter();

  const accessToken = useAuthStore((state) => state.accessToken);
  const restore = useAuthStore((state) => state.restore);
  const user = useSessionUser();

  useSessionRestore();

  const restoring = restore !== "settled";
  const needsSignIn = !restoring && !accessToken;

  // Where this account actually belongs. `null` until the user is known, so
  // nothing redirects on an unknown.
  const belongs = user ? landingFor(user) : null;
  const misplaced = Boolean(belongs && belongs !== pathname);

  useEffect(() => {
    if (needsSignIn) router.replace(SIGN_IN_PATH);
    else if (belongs && misplaced) router.replace(belongs);
  }, [belongs, misplaced, needsSignIn, router]);

  // Rendering the form for one frame before bouncing would show a password
  // field to somebody who does not need one — and, worse, invite them to use it.
  if (restoring || needsSignIn || !user || misplaced) {
    return (
      <BrandSplash
        label={restoring ? "Restoring your session" : "Checking your session"}
      />
    );
  }

  return <>{children}</>;
}

export default LayoutForced;
