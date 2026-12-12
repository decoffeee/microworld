"use client";

import { AuthShell } from "@peppermint/admin";
import { Button, Group } from "@peppermint/ui";
import { SignOutIcon } from "@peppermint/ui/icons";

import { ColorSchemeToggle } from "@/components";

import {
  APP_MASTHEAD,
  APP_NAME,
  APP_TAGLINE,
  PANEL_BODY,
  PANEL_HEADING,
} from "../../auth.constants";
import { useSignOut } from "../../auth.hooks";
import { AuthAside } from "../auth-aside";
import type { AuthFrameProps } from "./auth-frame.types";

/**
 * The app's identity at the door.
 *
 * The layout — the 40% form column, the 60% brand panel, the header and footer
 * bands — belongs to `AuthShell` in `@peppermint/admin`. This file is only the
 * half that must *not* be shared: the product name and the panel.
 *
 * Passing `aside` is what puts the shell into its split layout; there is no
 * variant to select. Every pre-auth screen in this app passes it, so every one
 * of them is the same 40/60 door — a person who lands on password reset from
 * sign-in should not feel the page change shape underneath them.
 *
 * The lockup at the top says only the product's name; the tagline goes in the
 * footer band instead, via `brand.tagline`. A claim is the right thing to leave
 * somebody with and the wrong thing to greet them with — and passing a tagline
 * is also what stops the band printing the masthead twice.
 *
 * No mark: the lockup is the `microworld.np` wordmark alone (`APP_MASTHEAD`).
 */
export function AuthFrame({
  title,
  lead,
  description,
  children,
  footer,
  allowSignOut = false,
}: AuthFrameProps) {
  const signOut = useSignOut();

  return (
    <AuthShell
      aside={<AuthAside body={PANEL_BODY} heading={PANEL_HEADING} />}
      brand={{
        masthead: APP_MASTHEAD,
        tagline: APP_TAGLINE,
        title: APP_NAME,
      }}
      footer={footer}
      // The one thing a signed-out person is allowed to change. It sits in the
      // header band rather than in the form, because a display preference inside
      // the credential fields reads as a step in signing in.
      headerAction={
        allowSignOut ? (
          <Group gap="xs" wrap="nowrap">
            <Button
              leftSection={<SignOutIcon aria-hidden />}
              onClick={() => void signOut()}
              size="xs"
              variant="subtle"
            >
              Sign out
            </Button>
            <ColorSchemeToggle />
          </Group>
        ) : (
          <ColorSchemeToggle />
        )
      }
      heading={title}
      headingLead={lead}
      subheading={description}
    >
      {children}
    </AuthShell>
  );
}
