"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { AdminShell } from "@peppermint/admin";
import { spotlight } from "@peppermint/ui";
import { Box, Text } from "@peppermint/ui";
import { SignOutIcon } from "@peppermint/ui/icons";

import { BrandSplash, MicroworldMark } from "@/components";
import { ADMIN_SURFACE } from "@/config/theme";
import {
  landingFor,
  SIGN_IN_PATH,
  useSessionRestore,
  useSessionUser,
  useSignOut,
} from "@/modules/core/auth";
import { useIsSuperadmin } from "@/lib/superadmin";
import { useAuthStore } from "@/stores/authStore";

import { useAdminBreadcrumbs } from "./admin-layout.hooks";
import { CommandPalette } from "./components/command-palette";
import { navigationFor } from "./admin-layout.navigation";
import type { LayoutAdminProps } from "./admin-layout.types";

/**
 * The mark in the navbar, at the size the shell's chrome icons run.
 *
 * 18, not the door's 28: this one sits in a row of navigation glyphs and has to
 * be a peer of them. On the door it is the first thing on the page and has
 * nothing to be a peer of.
 */
const BRAND_MARK_SIZE = 18;

/**
 * The admin chrome, and its authentication gate.
 *
 * A client component because it reads the pathname and the session — the `app/`
 * layout above it stays a Server Component and only re-exports this one.
 *
 * The brand goes in `brand`, so it sits at the top of the navbar level with the
 * header; the header itself carries the trail.
 *
 * `search` opens the command palette — a **button**, not an input, which is
 * the shell's own distinction: search here means "open the finder", and a box
 * you can type into that then hands off to a palette is two interactions
 * pretending to be one.
 *
 * **The button is not decoration; it is the only discoverable way in.**
 * `Spotlight` registers Cmd/Ctrl-K itself, and a palette reachable only by a
 * shortcut is reachable only by someone who was told the shortcut. The
 * `shortcut` hint on the button is how they get told.
 *
 * ## The gate
 *
 * Everything under `(admin)` requires a session, so the check lives here rather
 * than in each module — **one gate, nowhere else.** Redirects use `replace`,
 * not `push`, so Back does not walk into a page that will bounce again; they run
 * in an effect, because redirecting during render is a React error; and the tree
 * renders `BrandSplash` until it settles, because rendering the chrome for one
 * frame shows a signed-out person the admin surface.
 *
 * It answers three questions in order, and the order is the contract's.
 *
 * ### 1. Is there a session to recover?
 *
 * `useSessionRestore` makes **one** `POST /auth/refresh/` on a cold load. In
 * production the refresh credential is a `Secure; HttpOnly` cookie the browser
 * sends by itself, so the app can recover a session without ever having held a
 * secret — and `authStore` still persists nothing.
 *
 * Until that settles the gate must not decide. `restore === "pending"` renders
 * the splash; bouncing to the door in that window is the exact failure the
 * restore exists to remove, and it would fire on every reload.
 *
 * In development the credential comes back in the response body instead, so the
 * restore always fails and a reload signs you out. That difference belongs to
 * the contract, not to this file.
 *
 * ### 2. Is there a session at all?
 *
 * No token, restore settled → `/sign-in`.
 *
 * ### 3. Is this account allowed past the forced gates?
 *
 * A token is not enough. `must_change_password` and `mfa_enrollment_required`
 * each block the whole app, and `landingFor` owns the order: **password change
 * first**, because §7 says so — it revokes every session, so it has to happen
 * before the thing that does not.
 *
 * The flags are read from `user`, never from the login response's duplicate
 * copies, so a soft navigation cannot slip past a gate on a stale value.
 *
 * `landingFor` is shared with `useSessionStart`, so the route the door sends
 * somebody to and the route this gate keeps them on cannot disagree.
 */
export function LayoutAdmin({ children }: LayoutAdminProps) {
  const pathname = usePathname();
  const router = useRouter();

  const accessToken = useAuthStore((state) => state.accessToken);
  const restore = useAuthStore((state) => state.restore);
  const user = useSessionUser();
  const handleSignOut = useSignOut();

  // One boot-time attempt to recover a session from the production refresh
  // cookie. A no-op once anything has settled it.
  useSessionRestore();

  // The address is part of the trail on the root page — see
  // `useAdminBreadcrumbs` for why it appends there and nowhere else.
  const breadcrumbs = useAdminBreadcrumbs(pathname, user?.email);
  const isSuperadmin = useIsSuperadmin();

  const restoring = restore !== "settled";
  const needsSignIn = !restoring && !accessToken;
  // A signed-in account can still be blocked by a forced gate. `null` while the
  // user is still loading, so nothing redirects on an unknown.
  const forcedRoute =
    !needsSignIn && user && landingFor(user) !== "/" ? landingFor(user) : null;

  // A token with no user yet. Unreachable today — `useSessionStart` and
  // `useSessionRestore` both write the token and the user in one `set`, and
  // neither settles `restore` until that write lands — but the gate has to hold
  // whether or not that stays true. Without this term a token-without-user
  // renders the console **with every forced gate skipped**, because
  // `forcedRoute` is `null` on an unknown user and cannot say otherwise. That
  // is the one failure this whole layout exists to prevent, so it does not
  // depend on a store's write order.
  const userUnknown = !restoring && Boolean(accessToken) && !user;

  /**
   * The rail this account gets. `/accounts` is superadmin-only and is **not
   * rendered at all** for an `admin` — hidden rather than disabled, because a
   * greyed row nobody can open advertises a room they are locked out of.
   *
   * This is not the guard. The route refuses on its own, because a URL can be
   * typed and only the route can say no.
   *
   * `useIsSuperadmin` rather than reading `authority_type` here: the helper's
   * own docblock asks for tier-named checks to be few and findable, since every
   * one of them is a line to revisit when the real per-app split arrives.
   */
  const navigation = navigationFor(isSuperadmin);

  useEffect(() => {
    if (needsSignIn) router.replace(SIGN_IN_PATH);
    else if (forcedRoute) router.replace(forcedRoute);
  }, [forcedRoute, needsSignIn, router]);

  if (restoring || needsSignIn || userUnknown || forcedRoute) {
    // The brand rather than a spinner. On the common path this frame is on
    // screen for as long as it takes to read a token out of memory and call
    // `replace` — a spinner sized for a network wait, on a wait there is no
    // network in, reads as a stall. The restore is the one case with a real
    // request behind it, and it says so.
    return (
      <BrandSplash
        label={restoring ? "Restoring your session" : "Checking your session"}
      />
    );
  }

  return (
    <AdminShell
      brand={
        <>
          {/* The mark carries the brand colour, not the row behind it — a
              filled bar is a block of colour that means nothing, where a
              coloured logo is the one place brand colour is the message.
              The colour sits on the wrapper because the mark draws in
              `currentColor`; `lineHeight: 0` keeps the row centred on the
              glyph rather than on a text baseline the svg does not have. */}
          <Box
            c="var(--mantine-primary-color-filled)"
            style={{ lineHeight: 0 }}
          >
            <MicroworldMark size={BRAND_MARK_SIZE} />
          </Box>
          <Text fw={700} size="xs">
            Microworld
          </Text>
        </>
      }
      // Collapsed, the mark is alone — the word beside it is what the rail just
      // took away — so here it carries the name instead of hiding from it.
      brandCollapsed={
        <Box c="var(--mantine-primary-color-filled)" style={{ lineHeight: 0 }}>
          <MicroworldMark size={BRAND_MARK_SIZE} title="Microworld" />
        </Box>
      }
      breadcrumbs={breadcrumbs}
      linkComponent={Link}
      navigation={navigation}
      pathname={pathname}
      persistKey="mwi-admin"
      search={{
        placeholder: "Find anything",
        shortcut: "⌘K",
        onTrigger: spotlight.open,
      }}
      // The app's paper, in place of the shell's own neutral. It goes on the
      // shell's root so it runs unbroken behind the rail and the page — see
      // `config/theme/surface.ts` for how the two schemes share it.
      surface={ADMIN_SURFACE}
      user={{
        name: user?.display_name || user?.full_name || "—",
        email: user?.email ?? "",
        // The app holds one session at a time, so there is no list of accounts
        // to switch between — "switch" here means end this session and sign in
        // as somebody else, which is exactly what sign-out does.
        onAddAccount: () => void handleSignOut(),
        addAccountLabel: "Sign in as someone else",
        menu: [
          {
            key: "sign-out",
            label: "Sign out",
            icon: <SignOutIcon size={14} />,
            onClick: () => void handleSignOut(),
            destructive: true,
          },
        ],
      }}
    >
      <CommandPalette />
      {children}
    </AdminShell>
  );
}
