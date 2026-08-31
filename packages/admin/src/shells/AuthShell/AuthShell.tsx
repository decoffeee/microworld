"use client";

import {
  Box,
  Container,
  Flex,
  Group,
  rem,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";

import type { AuthShellProps } from "./AuthShell.types.js";

/**
 * The page ground.
 *
 * A step back from white so the form's own fields read as raised against it, and the
 * mirror of that in dark — nothing recedes above white, so light steps down and dark
 * steps up. Written as `light-dark()` rather than as two rules in a stylesheet
 * because this package ships no CSS: `@peppermint/admin` is built by `tsc`, which
 * copies no `.module.css` into `dist`, so every value here has to be expressible as a
 * Mantine prop.
 */
const PAGE_SURFACE =
  "light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-8))";

/**
 * The heading size, set here rather than taken from the type scale.
 *
 * `--mantine-h1-font-size` is 36px, which is the size of a page title above a working
 * surface. This heading has no surface under it and no second heading to outrank — it
 * sits alone in a narrow column — so it is asked for at 32px instead.
 */
const HEADING_SIZE = rem(32);

/**
 * The same heading, in the split layout.
 *
 * Smaller and lighter, because the sentence about "no second heading to outrank"
 * stops being true the moment there is a panel beside it. The two headings sit
 * either side of a hard vertical seam and are the only large type on the page,
 * so they have to read as **peers**: at 32/700 against the panel's statement,
 * this one shouts across the seam and the composition becomes an argument.
 *
 * Both values are published to the panel — see {@link HEADING_SIZE_VAR} — so the
 * peering is by construction rather than by two files agreeing to be 28.
 */
const HEADING_SIZE_SPLIT = rem(28);
const HEADING_WEIGHT_SPLIT = 600;

/**
 * The brand panel's share of the viewport, from `md` up.
 *
 * 60/40 rather than half and half, because the two columns are not peers. The form is
 * the only thing on this page anyone came to use; the panel is the room it stands in.
 * An even split reads as a choice between two things, which is the one thing this
 * page must never look like.
 *
 * The form column is never given a width of its own — it is the flex remainder, so it
 * takes 40% beside the panel and 100% when the panel is dropped below `md`. One value
 * governs the split, and there is no second number to fall out of step with it.
 */
const ASIDE_WIDTH = "60%";

/**
 * The header band's height in the split layout, fixed rather than measured.
 *
 * The two columns have to start their headings on the same line, and the panel
 * cannot ask the DOM how tall the band above it turned out to be. So the band is
 * given a height instead of taking one, and that height is published to the
 * panel as {@link HEADER_HEIGHT_VAR} — the two agree by construction rather than
 * by a number copied into two files.
 *
 * Only the split layout is pinned. The centred layout has no second column to
 * agree with, and gunaso's masthead stacks under a 48px crest that would not fit
 * here — so it keeps its intrinsic height.
 *
 * An app whose split `brand.mark` is taller than 28px needs this raised.
 */
const HEADER_BAND = rem(92);

/**
 * The custom property the split layout publishes on the aside wrapper.
 *
 * A CSS variable rather than an exported constant, because the value is a
 * *layout* fact about the box the panel is sitting in, and reading it as CSS
 * keeps the panel free of any import from this package. Panels that do not use
 * it are unaffected; the `0px` fallback makes ignoring it the safe default.
 */
const HEADER_HEIGHT_VAR = "--auth-shell-header-height";

/**
 * The heading's size and weight, published for a panel that wants to match them.
 *
 * Same reasoning as {@link HEADER_HEIGHT_VAR}: the panel's own statement should
 * be this heading's peer, and a peer defined by a number copied into another
 * package is a peer until somebody edits one of them. Read as CSS, the two
 * cannot drift.
 *
 * Line-height is deliberately *not* published — both sides can reach
 * `--mantine-h1-line-height` from the theme, and a value already in the design
 * system does not need a second name.
 */
const HEADING_SIZE_VAR = "--auth-shell-heading-size";
const HEADING_WEIGHT_VAR = "--auth-shell-heading-weight";

/**
 * The chrome every pre-auth screen shares, in both the portal and the console.
 *
 * Two layouts, one component, chosen by whether `aside` was passed:
 *
 * - **Centred** (no `aside`) — one column: the emblem at the top, the act in the
 *   middle of the viewport, the masthead again at the foot, everything centred.
 * - **Split** (`aside` given) — the same three bands compressed into a 40% column on
 *   the left and left-aligned, with the passed node filling the other 60% from `md`
 *   up. See {@link AuthShellProps.aside} for why the alignment travels with the
 *   layout rather than being a prop of its own.
 *
 * Deliberately outside `AdminShell` — there is no navigation to offer someone who is
 * not signed in, and a rail full of links that all bounce back to sign-in is a worse
 * first impression than a single column.
 *
 * Everything app-specific arrives through `brand`: the mark, the authority line, the
 * product name. The shell owns the layout and nothing else, which is why it can be one
 * component for two apps that must not look alike.
 *
 * The only breakpoint in the file is the one that drops the brand panel. A single
 * column at a readable measure is already what a phone wants, and below `md` that is
 * exactly what both layouts are.
 */
export function AuthShell({
  aside,
  brand,
  children,
  contentPadding = "xl",
  footer,
  heading,
  headerAction,
  headingLead,
  subheading,
}: AuthShellProps) {
  const isSplit = Boolean(aside);

  /* One decision, read three times. Centred everywhere, or flush left everywhere —
     a band that disagrees with its neighbours is the failure this variable prevents. */
  const align = isSplit ? "flex-start" : "center";
  const textAlign = isSplit ? "left" : "center";

  /*
    The measure every band is set to in the split — one object, spread three
    times, so the lockup, the act and the footer cannot end up on different left
    edges.

    Note what this is *not* doing: it does not pin the container left. `Container`
    keeps its auto margins, so the column's content stays optically centred in
    its 40% and keeps a real gutter on both sides. Aligning the three bands by
    dragging them all out to the page edge instead would technically line them up
    while leaving the form crammed against the seam.
  */
  const bandProps = { px: contentPadding, size: "xs" as const, w: "100%" };

  const column = (
    <Stack
      bg={PAGE_SURFACE}
      gap={0}
      mih="100dvh"
      /* No width. Beside a 60% panel this is the 40% remainder; below `md`, where the
         panel does not render, the same rule makes it the whole page. */
      style={{ flex: 1, minWidth: 0 }}
    >
      {/*
        The emblem leads, and the ministry is named under it in words.

        This is a government system and the first question at a counter terminal is
        whose it is. The crest answers it before anything is read, and the line under it
        answers it for anyone who cannot see the crest — which is also why the mark is
        `aria-hidden` at the app end: two announcements of the same fact is one too many.

        Split lays the two side by side instead of stacked: a lockup that reads left to
        right along the top of a narrow column, the way a letterhead does. Stacked and
        centred, it would be the only centred thing above a left-aligned form.
      */}
      <Box
        component="header"
        h={isSplit ? HEADER_BAND : undefined}
        p={isSplit ? undefined : "xl"}
        py={isSplit ? "xl" : undefined}
        style={
          isSplit
            ? { alignItems: "center", display: "flex" }
            : { position: "relative" }
        }
      >
        {isSplit ? (
          <Container {...bandProps}>
            {/* `space-between` with one child behaves exactly like `flex-start`,
                so the lockup does not move when no action is passed. */}
            <Group align="center" justify="space-between" wrap="nowrap">
              <Group align="center" gap="sm" wrap="nowrap">
                {brand.mark}

                <Text fw={700} lh={1.35} size="xs" tt="uppercase">
                  {brand.masthead}
                </Text>
              </Group>

              {headerAction}
            </Group>
          </Container>
        ) : (
          <Stack align="center" gap="xs">
            {brand.mark}

            <Text fw={700} lh={1.35} size="xs" ta="center" tt="uppercase">
              {brand.masthead}
            </Text>
          </Stack>
        )}

        {/* Centred layout: taken out of the flow entirely. In the flow it would
            have to be balanced by an equal-width spacer on the left to keep the
            masthead on the page's centre line, and a spacer sized to whatever an
            app passes is not a thing this shell can know. */}
        {!isSplit && headerAction ? (
          <Box style={{ position: "absolute", right: 0, top: 0 }} p="xl">
            {headerAction}
          </Box>
        ) : null}
      </Box>

      {/* `flex: 1` on main, not `justify="center"` on the page: the act sits in the
          middle of what is left after the header and footer, and a viewport too short
          to centre it scrolls instead of clipping it. `alignItems` centres the column
          horizontally in the centred layout and pins it left in the split — the
          `Container` below still carries its own auto margins, so in practice the
          split column is optically centred in its 40% with the text flush left. */}
      {/* Centred, the act sits in the middle of what is left after the header
          and footer. Split, it starts at the top instead — because there is a
          second column beside it whose first line has to agree with this one,
          and two headings a hundred pixels apart across a hard seam read as a
          mistake rather than a composition. */}
      <Box
        component="main"
        py="xl"
        style={{
          alignItems: isSplit ? "flex-start" : "center",
          display: "flex",
          flex: 1,
        }}
      >
        {/*
          `Container` owns the measure, so the shell has no width of its own to keep in
          sync. `xs` is its narrowest step (540px) and `px` narrows it further from the
          inside — which also doubles as the gutter on a viewport narrower than the
          container, where the padding is the only thing keeping the fields off the
          screen edge.
        */}
        <Container {...bandProps}>
          <Stack gap="xl">
            <Stack gap="xs">
              {/*
              One `h1`, two lines. The product name is a `span` inside it rather than a
              heading of its own: promoting it would put two `h1`s on the page, and
              demoting it to `h2` would claim the sign-in form is a section *of* the
              brand. It is one sentence — "Sign in to Gunaso" — set on two lines.
            */}
              <Title
                fw={isSplit ? HEADING_WEIGHT_SPLIT : undefined}
                fz={isSplit ? HEADING_SIZE_SPLIT : HEADING_SIZE}
                order={1}
                ta={textAlign}
              >
                {/* A greeting on its own line, when the screen wants one. Still
                    inside the same `h1` — it is the opening clause of the
                    heading, not a second heading. */}
                {headingLead ? (
                  <Text component="span" display="block" inherit>
                    {headingLead}
                  </Text>
                ) : null}
                {heading}{" "}
                {/* Without a lead, the product name takes the second line and
                    the heading is one sentence broken across two. With a lead,
                    the break has already been spent, so the name runs inline and
                    the heading stays two lines instead of becoming three. */}
                <Text
                  c="var(--mantine-primary-color-filled)"
                  component="span"
                  display={headingLead ? undefined : "block"}
                  inherit
                >
                  {brand.title}
                </Text>
              </Title>

              {subheading ? (
                <Text c="dimmed" size="xs" ta={textAlign}>
                  {subheading}
                </Text>
              ) : null}
            </Stack>

            {children}

            {/* The tag follows the content, and the rule is not a heuristic: a
                string *is* a paragraph, and a node brings its own elements and
                only wants a neutral box to be styled inside.

                `Text` renders a `<p>` by default, which is right for the string
                case and invalid for the other — a `<p>` cannot legally contain
                the block elements, or the second `<p>`, that a multi-line footer
                is made of, and the browser closes it early, dropping the rest
                out of this wrapper's typography entirely. Hard-coding `div` to
                fix that would have quietly demoted every single-line footer
                (gunaso's) out of paragraph semantics to serve a caller it does
                not have. */}
            {footer ? (
              <Text
                c="dimmed"
                component={typeof footer === "string" ? "p" : "div"}
                size="xs"
                ta={textAlign}
              >
                {footer}
              </Text>
            ) : null}
          </Stack>
        </Container>
      </Box>

      {/* The masthead a second time, at the foot. Not decoration: the header scrolls
          away on a short viewport, and whose system this is should survive that. */}
      <Box component="footer" px={isSplit ? 0 : "lg"} py="lg">
        {isSplit ? (
          <Container {...bandProps}>
            <Group gap="md" justify={align} wrap="wrap">
              <Text fw={700} size="xs" tt="uppercase">
                {brand.title}
              </Text>

              {/* The tagline when there is one, the masthead when there is not.
                  Repeating the masthead here is right when it names an authority
                  worth restating, and wrong when it is the product name again. */}
              <Text c="dimmed" size="xs" tt="uppercase">
                {brand.tagline ?? brand.masthead}
              </Text>
            </Group>
          </Container>
        ) : (
          <Group gap="md" justify={align} wrap="wrap">
            <Text fw={700} size="xs" tt="uppercase">
              {brand.title}
            </Text>

            <Text c="dimmed" size="xs" tt="uppercase">
              {brand.tagline ?? brand.masthead}
            </Text>
          </Group>
        )}
      </Box>
    </Stack>
  );

  if (!isSplit) return column;

  return (
    <Flex align="stretch" mih="100dvh" wrap="nowrap">
      {column}

      {/*
        `visibleFrom` rather than a width that collapses: below `md` the panel is not
        laid out at all, so it costs the form column nothing and cannot leave a seam
        behind. Sticky at `100dvh` so a form tall enough to scroll — a long error, a
        small viewport — scrolls past a panel that stays where it was, instead of
        dragging a two-screen-tall brand surface along with it.

        No padding, no background, no border: the node owns all three. The shell is
        holding a space open, not decorating one.
      */}
      <Box
        style={{
          alignSelf: "flex-start",
          flexShrink: 0,
          height: "100dvh",
          overflow: "hidden",
          position: "sticky",
          top: 0,
          width: ASIDE_WIDTH,
          // Where the form column's content begins, and how its heading is set.
          // A panel that wants its first line level with, and the same weight
          // as, the heading opposite reads these; one that does not is
          // unaffected.
          [HEADER_HEIGHT_VAR]: HEADER_BAND,
          [HEADING_SIZE_VAR]: HEADING_SIZE_SPLIT,
          [HEADING_WEIGHT_VAR]: HEADING_WEIGHT_SPLIT,
        }}
        visibleFrom="md"
      >
        {aside}
      </Box>
    </Flex>
  );
}
