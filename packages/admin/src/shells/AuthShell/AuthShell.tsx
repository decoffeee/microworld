"use client";

import {
  Box,
  Center,
  Container,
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
 * The chrome every pre-auth screen shares, in both the portal and the console.
 *
 * One centred column: the emblem at the top, the act in the middle of the viewport,
 * the masthead again at the foot. Deliberately outside `AdminShell` — there is no
 * navigation to offer someone who is not signed in, and a rail full of links that all
 * bounce back to sign-in is a worse first impression than a single column.
 *
 * Everything app-specific arrives through `brand`: the mark, the authority line, the
 * product name. The shell owns the layout and nothing else, which is why it can be one
 * component for two apps that must not look alike.
 *
 * No breakpoint anywhere. A single centred column at a readable measure is already
 * what a phone wants; the only thing that changes on a narrow screen is how much empty
 * space sits either side of it.
 */
export function AuthShell({
  brand,
  children,
  contentPadding = "xl",
  footer,
  heading,
  subheading,
}: AuthShellProps) {
  return (
    <Stack bg={PAGE_SURFACE} gap={0} mih="100dvh">
      {/*
        The emblem leads, and the ministry is named under it in words.

        This is a government system and the first question at a counter terminal is
        whose it is. The crest answers it before anything is read, and the line under it
        answers it for anyone who cannot see the crest — which is also why the mark is
        `aria-hidden` at the app end: two announcements of the same fact is one too many.
      */}
      <Box component="header" p="xl">
        <Stack align="center" gap="xs">
          {brand.mark}

          <Text fw={700} lh={1.35} size="xs" ta="center" tt="uppercase">
            {brand.masthead}
          </Text>
        </Stack>
      </Box>

      {/* `flex: 1` on main, not `justify="center"` on the page: the act sits in the
          middle of what is left after the header and footer, and a viewport too short
          to centre it scrolls instead of clipping it. */}
      <Center component="main" py="xl" style={{ flex: 1 }}>
        {/*
          `Container` owns the measure, so the shell has no width of its own to keep in
          sync. `xs` is its narrowest step (540px) and `px` narrows it further from the
          inside — which also doubles as the gutter on a viewport narrower than the
          container, where the padding is the only thing keeping the fields off the
          screen edge.
        */}
        <Container px={contentPadding} size="xs" w="100%">
          <Stack gap="xl">
            <Stack gap="xs">
              {/*
              One `h1`, two lines. The product name is a `span` inside it rather than a
              heading of its own: promoting it would put two `h1`s on the page, and
              demoting it to `h2` would claim the sign-in form is a section *of* the
              brand. It is one sentence — "Sign in to Gunaso" — set on two lines.
            */}
              <Title fz={HEADING_SIZE} order={1} ta="center">
                {heading}{" "}
                <Text
                  c="var(--mantine-primary-color-filled)"
                  component="span"
                  display="block"
                  inherit
                >
                  {brand.title}
                </Text>
              </Title>

              {subheading ? (
                <Text c="dimmed" size="xs" ta="center">
                  {subheading}
                </Text>
              ) : null}
            </Stack>

            {children}

            {footer ? (
              <Text c="dimmed" size="xs" ta="center">
                {footer}
              </Text>
            ) : null}
          </Stack>
        </Container>
      </Center>

      {/* The masthead a second time, at the foot. Not decoration: the header scrolls
          away on a short viewport, and whose system this is should survive that. */}
      <Box component="footer" p="lg">
        <Group gap="md" justify="center" wrap="wrap">
          <Text fw={700} size="xs" tt="uppercase">
            {brand.title}
          </Text>

          <Text c="dimmed" size="xs" tt="uppercase">
            {brand.masthead}
          </Text>
        </Group>
      </Box>
    </Stack>
  );
}
