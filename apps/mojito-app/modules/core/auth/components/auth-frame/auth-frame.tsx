"use client";

import { AuthShell } from "@peppermint/admin";
import { Box } from "@peppermint/ui";

import { MojitoMark } from "@/components";

import {
  APP_MASTHEAD,
  APP_NAME,
  PANEL_BODY,
  PANEL_HEADING,
} from "../../auth.constants";
import { AuthAside } from "../auth-aside";
import type { AuthFrameProps } from "./auth-frame.types";

/** The mark in the header lockup, sized to sit level with the masthead beside it. */
const MARK_SIZE = 28;

/**
 * The app's identity at the door.
 *
 * The layout — the 40% form column, the 60% brand panel, the header and footer
 * bands — belongs to `AuthShell` in `@peppermint/admin`. This file is only the
 * half that must *not* be shared: the mark, the product name, and the panel.
 *
 * Passing `aside` is what puts the shell into its split layout; there is no
 * variant to select. Every pre-auth screen in this app passes it, so every one
 * of them is the same 40/60 door — a person who lands on password reset from
 * sign-in should not feel the page change shape underneath them.
 *
 * The mark is an inline path rather than an image, so there is no asset to ship
 * and nothing to load before the door paints. It is decorative and renders
 * `aria-hidden`: the masthead beside it is the tagline, and the product name it
 * stands for is the accented half of the heading below.
 */
export function AuthFrame({
  title,
  lead,
  description,
  children,
  footer,
}: AuthFrameProps) {
  return (
    <AuthShell
      aside={<AuthAside body={PANEL_BODY} heading={PANEL_HEADING} />}
      brand={{
        /* The mark draws in `currentColor`, so the accent is set on the wrapper
           rather than baked into the glyph — the same value the heading's second
           line uses, which is what makes the lockup and the heading read as one
           brand rather than two blues. `lineHeight: 0` keeps the box the height
           of the drawing, so the row centres on the glyph and not on a phantom
           text baseline under it. */
        mark: (
          <Box
            c="var(--mantine-primary-color-filled)"
            style={{ lineHeight: 0 }}
          >
            <MojitoMark size={MARK_SIZE} />
          </Box>
        ),
        masthead: APP_MASTHEAD,
        title: APP_NAME,
      }}
      footer={footer}
      heading={title}
      headingLead={lead}
      subheading={description}
    >
      {children}
    </AuthShell>
  );
}
