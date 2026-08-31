"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { AdminShell } from "@peppermint/admin";
import { Center, Loader, Text } from "@peppermint/ui";
import { SignOutIcon, SparkleIcon } from "@peppermint/ui/icons";

import { useSessionUser, useSignOut } from "@/modules/core/auth";
import { useAuthStore } from "@/stores/authStore";

import { useAdminBreadcrumbs } from "./admin-layout.hooks";
import { ADMIN_NAVIGATION } from "./admin-layout.navigation";
import type { LayoutAdminProps } from "./admin-layout.types";

/**
 * The admin chrome, and its authentication gate.
 *
 * A client component because it reads the pathname and the session — the `app/`
 * layout above it stays a Server Component and only re-exports this one.
 *
 * The brand goes in `brand`, so it sits at the top of the navbar level with the
 * header; the header itself carries the trail.
 *
 * No `search` config: there is one page and nothing to find. The control is
 * omitted rather than rendered inert, because a search box over a single screen
 * promises a finder that does not exist.
 *
 * ## The gate
 *
 * Everything under `(admin)` requires a session, so the check lives here rather
 * than in each module. With no token, `replace` to `/sign-in` — `replace`, not
 * `push`, so Back does not walk into a page that will bounce again.
 *
 * The redirect runs in an effect and the tree renders a spinner until it
 * settles. Redirecting during render is a React error, and rendering the chrome
 * for one frame before bouncing shows a signed-out person the admin surface.
 */
export function LayoutAdmin({ children }: LayoutAdminProps) {
  const pathname = usePathname();
  const router = useRouter();
  const breadcrumbs = useAdminBreadcrumbs(pathname);

  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useSessionUser();
  const handleSignOut = useSignOut();

  const needsSignIn = !accessToken;

  useEffect(() => {
    if (needsSignIn) router.replace("/sign-in");
  }, [needsSignIn, router]);

  if (needsSignIn) {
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
          <SparkleIcon
            color="var(--mantine-primary-color-filled)"
            size={18}
            weight="fill"
          />
          <Text fw={700} size="xs">
            Mojito
          </Text>
        </>
      }
      brandCollapsed={
        <SparkleIcon
          color="var(--mantine-primary-color-filled)"
          size={18}
          weight="fill"
        />
      }
      breadcrumbs={breadcrumbs}
      linkComponent={Link}
      navigation={ADMIN_NAVIGATION}
      pathname={pathname}
      persistKey="mojito-admin"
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
