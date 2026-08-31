"use client";

import { AuthShell } from "@peppermint/admin";
import { SparkleIcon } from "@peppermint/ui/icons";

import { APP_MASTHEAD, APP_NAME } from "../../auth.constants";
import type { AuthFrameProps } from "./auth-frame.types";

/**
 * The app's identity at the door.
 *
 * The layout — the brand header, the centred column, the footer band — belongs
 * to `AuthShell` in `@peppermint/admin`. This file is only the half that must
 * *not* be shared: the mark and the product name.
 *
 * The mark is a Phosphor glyph rather than an image, so there is no asset to
 * ship and nothing to load before the door paints. It is `aria-hidden` because
 * the masthead beneath it carries the same meaning in words.
 */
export function AuthFrame({
  title,
  description,
  children,
  footer,
}: AuthFrameProps) {
  return (
    <AuthShell
      brand={{
        mark: (
          <SparkleIcon
            aria-hidden
            color="var(--mantine-primary-color-filled)"
            size={40}
            weight="fill"
          />
        ),
        masthead: APP_MASTHEAD,
        title: APP_NAME,
      }}
      footer={footer}
      heading={title}
      subheading={description}
    >
      {children}
    </AuthShell>
  );
}
