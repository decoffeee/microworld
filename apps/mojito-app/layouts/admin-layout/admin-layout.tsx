"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { AdminShell } from "@peppermint/admin";
import { Box, Text } from "@peppermint/ui";
import { SignOutIcon } from "@peppermint/ui/icons";

import { BrandSplash, MojitoMark } from "@/components";
import { ADMIN_SURFACE } from "@/config/theme";
import { useSessionUser, useSignOut } from "@/modules/core/auth";
import { useAuthStore } from "@/stores/authStore";

import { useAdminBreadcrumbs } from "./admin-layout.hooks";
import { ADMIN_NAVIGATION } from "./admin-layout.navigation";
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
 * No `search` config, still. There are pages to find things on now — Watches
 * and Stories each carry their own search, scoped to what that list actually
 * matches — but a global finder is a module of its own and nobody has built it.
 * The control is omitted rather than rendered inert: a search box that searches
 * nothing promises a finder that does not exist, and the rail already names
 * `Search` as the row where it will live.
 *
 * ## The gate
 *
 * Everything under `(admin)` requires a session, so the check lives here rather
 * than in each module. With no token, `replace` to `/sign-in` — `replace`, not
 * `push`, so Back does not walk into a page that will bounce again.
 *
 * The redirect runs in an effect and the tree renders `BrandSplash` until it
 * settles. Redirecting during render is a React error, and rendering the chrome
 * for one frame before bouncing shows a signed-out person the admin surface.
 */
export function LayoutAdmin({ children }: LayoutAdminProps) {
  const pathname = usePathname();
  const router = useRouter();

  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useSessionUser();
  const handleSignOut = useSignOut();

  // The address is part of the trail on the root page — see
  // `useAdminBreadcrumbs` for why it appends there and nowhere else.
  const breadcrumbs = useAdminBreadcrumbs(pathname, user?.email);

  const needsSignIn = !accessToken;

  useEffect(() => {
    if (needsSignIn) router.replace("/sign-in");
  }, [needsSignIn, router]);

  if (needsSignIn) {
    // The brand rather than a spinner. This frame is on screen for as long as it
    // takes to read a token out of memory and call `replace` — a spinner sized
    // for a network wait, on a wait there is no network in, reads as a stall.
    return <BrandSplash label="Checking your session" />;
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
            <MojitoMark size={BRAND_MARK_SIZE} />
          </Box>
          <Text fw={700} size="xs">
            Mojito
          </Text>
        </>
      }
      // Collapsed, the mark is alone — the word beside it is what the rail just
      // took away — so here it carries the name instead of hiding from it.
      brandCollapsed={
        <Box c="var(--mantine-primary-color-filled)" style={{ lineHeight: 0 }}>
          <MojitoMark size={BRAND_MARK_SIZE} title="Mojito" />
        </Box>
      }
      breadcrumbs={breadcrumbs}
      linkComponent={Link}
      navigation={ADMIN_NAVIGATION}
      pathname={pathname}
      persistKey="mojito-admin"
      // The app's paper, in place of the shell's own neutral. It goes on the
      // shell's root so it runs unbroken behind the rail and the page — see
      // `config/theme/surface.ts` for how the two schemes share it.
      surface={ADMIN_SURFACE}
      user={{
        name: user?.fullName ?? "—",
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
      {children}
    </AdminShell>
  );
}
