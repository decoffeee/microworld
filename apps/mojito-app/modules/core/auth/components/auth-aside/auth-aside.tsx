"use client";

import { Box, rem, Stack, Text } from "@peppermint/ui";

import { IdentityGrid } from "../identity-grid";
import type { AuthAsideProps } from "./auth-aside.types";

/**
 * The panel's ground — one flat charcoal, in both schemes.
 *
 * Not `light-dark()`, which every other surface in this app uses. The form
 * column already answers the colour scheme: it steps down from white in light
 * and up from black in dark. This panel is the constant the column moves
 * against, and giving it a scheme of its own would mean both halves of the page
 * shift together, which is the one thing that would flatten the split.
 *
 * Charcoal rather than the brand ramp, because the tiles below carry the colour.
 * A brand-blue ground under blue, red, green and yellow accents would put the
 * palette in competition with the surface holding it.
 */
const PANEL_SURFACE = "var(--mantine-color-dark-6)";

/**
 * Two units of `xl`, rather than a number.
 *
 * `xl` is 32px, which is the right gutter for a 540px form column and far too
 * tight for a panel more than twice that wide. Doubling the token keeps the
 * value on the spacing scale instead of introducing a 64 that answers to
 * nothing.
 */
const PANEL_PADDING = "calc(var(--mantine-spacing-xl) * 2)";

/** The measure for both the copy and the grid, so their left edges agree. */
const PANEL_MEASURE = rem(560);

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
      p={PANEL_PADDING}
      style={{
        alignItems: "flex-start",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {/* The copy leads and the specimen follows. Somebody reading across the
          seam meets the sentence before the decoration, which is the order those
          two things deserve. */}
      <Stack gap="xl" maw={PANEL_MEASURE} w="100%">
        <Stack gap="sm">
          <Text c="var(--mantine-color-white)" fw={700} fz={rem(34)} lh={1.15}>
            {heading}
          </Text>

          <Text c="var(--mantine-color-gray-5)" lh={1.55} size="sm">
            {body}
          </Text>
        </Stack>

        <IdentityGrid />
      </Stack>
    </Box>
  );
}
