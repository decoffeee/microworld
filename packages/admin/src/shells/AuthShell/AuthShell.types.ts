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
  /**
   * A closing line for the footer band, in place of the masthead.
   *
   * The band prints `title` and then this — so a tagline here makes the foot of
   * the column read as one sentence ("MOJITO · INTELLIGENT MARKETING DONE
   * RIGHT") while the lockup at the top still says only the product's name.
   *
   * Without it the band repeats the masthead, which is right when the masthead
   * is an authority worth restating and wrong when it is the product name again.
   */
  tagline?: string;
}

export interface AuthShellProps {
  /** Identity of the app behind this door. See {@link AuthShellBrand}. */
  brand: AuthShellBrand;
  /** The screen's own heading, e.g. `"Sign in to"`. The page's only `h1`. */
  heading: string;
  /**
   * An opening line above the heading, e.g. `"It's nice to see you again!"`.
   *
   * Still inside the same `h1` — it is the heading's first clause, not a second
   * heading, so it adds no element to the document outline.
   *
   * **It also changes where the product name sits.** Without a lead the heading
   * is one sentence broken across two lines, and `brand.title` takes the second
   * one: "Sign in to" / *Gunaso*. With a lead that break is already spent, so
   * the name runs inline instead and the heading stays two lines rather than
   * becoming three: "It's nice to see you again!" / "Log in to *Mojito*".
   *
   * Which means `heading` should read as the first half of a sentence the
   * product name completes either way — the lead only decides whether that
   * sentence gets a line to itself.
   */
  headingLead?: string;
  /** One line under the heading. Optional — most screens have one. */
  subheading?: ReactNode;
  /** The form, or whatever the screen is actually for. */
  children: ReactNode;
  /** A closing note under the content, set apart and subdued. */
  footer?: ReactNode;
  /**
   * A control at the far end of the header band — a colour-scheme toggle, a
   * language picker, anything a signed-out person is allowed to change.
   *
   * It goes here rather than in `children` because it is not part of the act.
   * A display preference sitting inside the credential form reads as a step in
   * signing in, and it would move down the page as the form grows.
   *
   * In the split it sits opposite the lockup. In the centred layout it is pinned
   * to the top corner rather than placed in the flow, so the masthead underneath
   * stays genuinely centred instead of being pushed off-axis by whatever this is.
   */
  headerAction?: ReactNode;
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
  /**
   * A brand panel beside the form, filling 60% of the viewport from the `md`
   * breakpoint up.
   *
   * **Passing this switches the shell's layout**, and that is the whole of the
   * split API — there is no `variant` prop and no ratio to pass. Absent, the shell
   * is one centred column and every band is centre-aligned. Present, the three
   * bands compress into a 40% column on the left, left-aligned, and this node owns
   * the remaining 60%.
   *
   * The alignment flip is not decoration. A centred heading over a 40% column has
   * two ragged edges and no line for the eye to return to; against a hard vertical
   * seam, one flush left edge is the only thing that reads as deliberate.
   *
   * Below `md` the panel is not rendered at all and the form column takes the full
   * width — so **nothing load-bearing goes in here**. It is a brand surface: a
   * value proposition, an illustration, an atmosphere. A phone will never see it.
   *
   * The node is given the full 60% and a `100dvh` sticky viewport; it paints its
   * own background and owns its own padding. The shell does not frame it.
   */
  aside?: ReactNode;
}
