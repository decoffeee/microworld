import type { ReactNode } from "react";

import type { MantineSpacing } from "@peppermint/ui";

/**
 * Who this door belongs to.
 *
 * Every field is supplied by the app, not the shell: the portal and the console are
 * one credential apart, and somebody who signs into both in the same minute has to
 * be able to tell which door they are at before reading a word. A shell that hard-
 * coded a mark or a product name would erase exactly the difference that matters
 * most on the only screen a person sees before typing a credential.
 */
export interface AuthShellBrand {
  /**
   * The emblem at the top of the page — a national crest, a Phosphor icon, anything
   * renderable, already sized and coloured by the app. Decorative: the masthead
   * under it carries the same meaning in words, so pass `aria-hidden` on the node.
   */
  mark?: ReactNode;
  /** The authority behind the app, e.g. the ministry line. Under the mark, and in the footer. */
  masthead: string;
  /**
   * The product name.
   *
   * Appears twice: as the accented second line of the heading, and in the footer.
   * Not as a heading of its own — see the note in `packages/admin/docs/AuthShell.md`.
   */
  title: string;
}

export interface AuthShellProps {
  /** Identity of the app behind this door. See {@link AuthShellBrand}. */
  brand: AuthShellBrand;
  /** The screen's own heading, e.g. `"Sign in to"`. The page's only `h1`. */
  heading: string;
  /** One line under the heading. Optional — most screens have one. */
  subheading?: ReactNode;
  /** The form, or whatever the screen is actually for. */
  children: ReactNode;
  /** A closing note under the content, set apart and subdued. */
  footer?: ReactNode;
  /**
   * Horizontal padding inside the content `Container`.
   *
   * The container is fixed at Mantine's `xs` size (540px); this is how the measure is
   * narrowed from the inside, and it doubles as the gutter on a viewport narrower
   * than the container itself.
   *
   * @default "xl"
   */
  contentPadding?: MantineSpacing;
}
