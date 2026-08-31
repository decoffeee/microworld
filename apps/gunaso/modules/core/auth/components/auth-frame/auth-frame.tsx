"use client";

import Image from "next/image";

import { AuthShell } from "@peppermint/admin";

import { MINISTRY_NAME, PORTAL_NAME } from "../../auth.constants";
import type { AuthFrameProps } from "./auth-frame.types";

/** The emblem is 474 × 400; the mark is sized off its height to keep it undistorted. */
const EMBLEM_HEIGHT = 48;
const EMBLEM_WIDTH = Math.round((474 / 400) * EMBLEM_HEIGHT);

/**
 * The portal's identity at the door.
 *
 * The layout — the emblem header, the centred column, the footer band — belongs to
 * `AuthShell` in `@peppermint/admin`, because it is the same layout the console uses.
 * This file is only the half that must *not* be shared: the national emblem, the
 * ministry line, and the product name.
 *
 * The ministry is named above the product, not below it. This is a government system
 * and the first question at a counter terminal is whose it is; the brand answers a
 * question nobody asked first.
 *
 * `priority` on the emblem: it is the topmost thing on the page and the only image on
 * it, so letting it arrive lazily buys nothing and costs the first impression.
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
          <Image
            alt=""
            aria-hidden
            height={EMBLEM_HEIGHT}
            priority
            src="/img/nepal.png"
            width={EMBLEM_WIDTH}
          />
        ),
        masthead: MINISTRY_NAME,
        title: PORTAL_NAME,
      }}
      footer={footer}
      heading={title}
      subheading={description}
    >
      {children}
    </AuthShell>
  );
}
