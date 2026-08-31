"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { AdminShell } from "@peppermint/admin";
import { Anchor, Badge, Center, Loader, Text } from "@peppermint/ui";
import {
  ChatTextIcon,
  GearIcon,
  ShieldIcon,
  SignOutIcon,
  TranslateIcon,
} from "@peppermint/ui/icons";

import { useSessionUser, useSignOut } from "@/modules/core/auth";
import { useAuthStore } from "@/stores/authStore";

import { useStaffBreadcrumbs } from "./staff-layout.hooks";
import { STAFF_NAVIGATION } from "./staff-layout.navigation";
import type { LayoutStaffProps } from "./staff-layout.types";

/**
 * The staff portal's chrome, and its authentication gate.
 *
 * A client component because it reads the pathname and the session — the `app/`
 * layout above it stays a Server Component and only re-exports this one.
 *
 * The brand goes in `brand`, so it sits at the top of the navbar level with the
 * header; the header itself carries the trail.
 *
 * Search has no handler yet. It is deliberately present and inert rather than
 * absent: the shape of the chrome should not change when the finder lands.
 *
 * ## The gate
 *
 * Everything under `(staff)` requires a session, so the check lives here rather
 * than in twenty modules. Two states are distinct and must stay that way:
 *
 * - **no token** → replace with `/sign-in`. `replace`, not `push`, so Back does
 *   not walk into a page that will bounce again.
 * - **token but flagged** → replace with `/password-renewal`. Nothing on the
 *   server enforces that flag; if this check is removed the whole portal opens
 *   to an account holding a password an administrator typed.
 *
 * The redirect runs in an effect and the tree renders a spinner until it
 * settles. Redirecting during render is a React error, and rendering the portal
 * for one frame before bouncing shows a signed-out person the operator's chrome.
 */
export function LayoutStaff({ children }: LayoutStaffProps) {
  const pathname = usePathname();
  const router = useRouter();
  const breadcrumbs = useStaffBreadcrumbs(pathname);

  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useSessionUser();
  const handleSignOut = useSignOut();

  const needsSignIn = !accessToken;
  const needsRenewal = Boolean(accessToken) && user?.mustChangePassword;

  useEffect(() => {
    if (needsSignIn) router.replace("/sign-in");
    else if (needsRenewal) router.replace("/password-renewal");
  }, [needsRenewal, needsSignIn, router]);

  if (needsSignIn || needsRenewal) {
    return (
      <Center mih="100dvh">
        <Loader aria-label="Checking your session" size="sm" />
      </Center>
    );
  }

  return (
    <AdminShell
      brand={
        <>
          {/* The mark carries the brand colour, not the row behind it — a
              filled bar is a block of colour that means nothing, where a
              coloured logo is the one place brand colour is the message.
              `weight` is set explicitly because the shell's chrome context
              renders every other icon bold. */}
          <ShieldIcon
            color="var(--mantine-primary-color-filled)"
            size={18}
            weight="fill"
          />
          <Text fw={700} size="xs">
            MOHA | Gunaso Portal
          </Text>
        </>
      }
      brandCollapsed={
        <ShieldIcon
          color="var(--mantine-primary-color-filled)"
          size={18}
          weight="fill"
        />
      }
      breadcrumbs={breadcrumbs}
      linkComponent={Link}
      navigation={STAFF_NAVIGATION}
      pathname={pathname}
      persistKey="gunaso-staff"
      search={{ placeholder: "Search", shortcut: "⌘K" }}
      user={{
        name: user?.fullName ?? "—",
        email: user?.email ?? "",
        // The portal holds one session at a time, so there is no list of
        // accounts to switch between — "switch" here means end this session and
        // sign in as somebody else, which is exactly what sign-out does. The
        // control is above the identity block rather than inside its menu
        // because a registry desk shared between two staff accounts reaches for
        // it constantly.
        onAddAccount: () => void handleSignOut(),
        addAccountLabel: "Sign in as someone else",
        badge: (
          // The role is a fact about the account, read from it rather than
          // hard-coded. There are only two in this release, and the portal only
          // ever runs as the first.
          <Badge color="teal" size="xs" variant="light">
            {user?.isSuperuser ? "Administrator" : "Registry staff"}
          </Badge>
        ),
        menu: [
          {
            key: "settings",
            label: "Settings",
            icon: <GearIcon size={14} />,
            href: "/settings",
          },
          {
            key: "language",
            label: "Language",
            icon: <TranslateIcon size={14} />,
            disabled: true,
            disabledReason: "Not built yet — single locale",
          },
          {
            key: "help",
            label: "Need help?",
            icon: <ChatTextIcon size={14} />,
            disabled: true,
            disabledReason: "Not built yet — no support channel",
          },
          {
            key: "sign-out",
            label: "Sign out",
            icon: <SignOutIcon size={14} />,
            onClick: () => void handleSignOut(),
            destructive: true,
          },
        ],
        menuFooter: (
          <>
            v0.0.0 ·{" "}
            <Anchor c="dimmed" href="/terms" inherit underline="always">
              Terms &amp; Conditions
            </Anchor>
          </>
        ),
      }}
    >
      {children}
    </AdminShell>
  );
}
