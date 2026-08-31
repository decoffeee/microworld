"use client";

import { Box, rem, Stack, Text } from "@peppermint/ui";

import { IdentityGrid } from "../identity-grid";
import type { AuthAsideProps } from "./auth-aside.types";

/**
 * The panel's ground, in each scheme.
 *
 * In dark it is a charcoal a step *above* the form column's near-black; in light
 * it is a grey a step *below* the column's near-white. Both directions do the
 * same job — the panel reads as a distinct plane rather than as more page — and
 * the split survives the scheme instead of only working in one of them.
 *
 * Neutral rather than the brand ramp, because the tiles carry the colour. A
 * brand-blue ground under blue, red, green and yellow accents would put the
 * palette in competition with the surface holding it.
 */
const PANEL_SURFACE =
  "light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-6))";

/** The statement, and the line under it. Both flip with the ground. */
const STATEMENT_COLOR =
  "light-dark(var(--mantine-color-dark-9), var(--mantine-color-white))";
const BODY_COLOR =
  "light-dark(var(--mantine-color-gray-7), var(--mantine-color-gray-5))";

/**
 * Two units of `xl`, rather than a number.
 *
 * `xl` is 32px, which is the right gutter for a 540px form column and far too
 * tight for a panel more than twice that wide. Doubling the token keeps the
 * value on the spacing scale instead of introducing a 64 that answers to
 * nothing.
 */
const PANEL_PADDING = "calc(var(--mantine-spacing-xl) * 2)";

/**
 * How far down the statement starts, so it sits level with the form's heading.
 *
 * `AuthShell` publishes `--auth-shell-header-height` on the box it puts this
 * panel in — the height of the brand band above the form column — and `xl` is
 * the padding that band's `main` adds under itself. Sum the two and the first
 * line on this side lands on the same baseline as the first line on the other.
 *
 * The `0px` fallback matters: it is what this resolves to if the panel is ever
 * rendered outside the shell, which would put the statement at the normal
 * padding rather than at nothing.
 */
const STATEMENT_OFFSET =
  "calc(var(--auth-shell-header-height, 0px) + var(--mantine-spacing-xl))";

/** The measure for both the copy and the grid, so their left edges agree. */
const PANEL_MEASURE = rem(560);

/**
 * The product statement, set to exactly the heading across the seam.
 *
 * Size and weight come from `AuthShell`, which publishes both on the box it puts
 * this panel in. The two headings are the only large type on the page and they
 * face each other across a hard vertical seam, so they have to read as peers —
 * and a peer defined by a number copied into this file is a peer only until
 * somebody edits the other one.
 *
 * Line-height comes from the theme instead, because both sides can already reach
 * `--mantine-h1-line-height` and a value already in the design system does not
 * need a second name. Matching it is what makes the two first lines share a cap
 * height and not merely a box top.
 *
 * The fallbacks are the shell's split values, so the panel still reads correctly
 * if it is ever rendered outside it.
 */
const STATEMENT_SIZE = "var(--auth-shell-heading-size, 1.75rem)";
const STATEMENT_WEIGHT = "var(--auth-shell-heading-weight, 600)";
const STATEMENT_LEADING = "var(--mantine-h1-line-height)";

/**
 * The brand panel beside the form: what this is, then what it looks like.
 *
 * **Nothing here is load-bearing.** `AuthShell` drops this entire node below the
 * `md` breakpoint, so a phone never sees a word of it, and no other surface
 * repeats it. That is the constraint the content is written against: it is the
 * room the form stands in, not part of the form.
 *
 * ## Why the copy stopped rotating
 *
 * This panel used to crossfade three lines on a timer, with dots and a set of
 * rules about when to stop. It now says one thing and holds still. Rotating copy
 * asks a person to wait to find out what a product is; one sentence that is true
 * does not, and this is a door, not a billboard.
 *
 * That deletion also removed the whole apparatus the rotation needed — an
 * interval, a reduced-motion branch, separate hover and focus flags, and the
 * WCAG 2.2.2 stop mechanism the dots existed to provide. Nothing here moves any
 * more, which is why there is nothing here left to get wrong.
 *
 * ## Why the heading is not a heading
 *
 * `Text`, not `Title`. The page's only `h1` is the sign-in heading in the form
 * column, and promoting this to `h2` would claim the brand copy is a section of
 * the act of signing in. It is not a section of anything — it is the wall behind
 * it.
 *
 * ### Output contract
 *
 * Every state is N/A: this component reads nothing, owns no record, and calls no
 * API. It renders two strings and a fixed composition.
 */
export function AuthAside({ body, heading }: AuthAsideProps) {
  return (
    <Box
      bg={PANEL_SURFACE}
      h="100%"
      // `px`/`pb`/`pt` rather than `p` plus a `pt` override: `padding` and
      // `padding-top` on one element is a shorthand fighting a longhand, and
      // which wins depends on the order they happen to be emitted in.
      pb={PANEL_PADDING}
      pt={STATEMENT_OFFSET}
      px={PANEL_PADDING}
      style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}
    >
      {/* The statement is pinned to the top rather than centred with everything
          else, and `pt` puts that top level with the form's heading across the
          seam. It is the first thing to read on this side, and a sentence
          floating in the vertical middle reads as a caption for whatever sits
          above it — here, nothing. */}
      <Stack
        gap="sm"
        maw={PANEL_MEASURE}
        // The copy never yields. On a viewport too short for both, the grid is
        // what gives — clipping a sentence to protect decoration would be the
        // wrong way round, and the parent's `overflow: hidden` makes that a real
        // possibility rather than a theoretical one.
        style={{ flexShrink: 0 }}
        w="100%"
      >
        <Text
          c={STATEMENT_COLOR}
          fw={STATEMENT_WEIGHT}
          fz={STATEMENT_SIZE}
          lh={STATEMENT_LEADING}
        >
          {heading}
        </Text>

        <Text c={BODY_COLOR} lh={1.55} size="sm">
          {body}
        </Text>
      </Stack>

      {/* The specimen takes whatever is left and centres itself in it. `flex: 1`
          with `minHeight: 0` rather than a margin: on a tall viewport it floats
          in the middle of the remaining space, and on a short one it gives that
          space back instead of pushing the grid off the bottom edge. */}
      <Box
        style={{
          alignItems: "center",
          display: "flex",
          flex: 1,
          minHeight: 0,
          width: "100%",
        }}
      >
        <Box maw={PANEL_MEASURE} w="100%">
          <IdentityGrid />
        </Box>
      </Box>
    </Box>
  );
}
