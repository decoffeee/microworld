"use client";

import {
  Box,
  Group,
  rem,
  Stack,
  Text,
  UnstyledButton,
  useFocusWithin,
} from "@peppermint/ui";

import { MojitoMark } from "@/components";

import { useSlideRotation } from "./auth-aside.hooks";
import type { AuthAsideProps } from "./auth-aside.types";

/**
 * The panel's ground — one flat brand shade, in both schemes.
 *
 * Not `light-dark()`, which every other surface in this app uses. The form
 * column already answers the colour scheme: it steps down from white in light
 * and up from black in dark. This panel is the constant the column moves
 * against, and it reads correctly either way — deep blue is a strong figure
 * beside near-white and a clear one beside near-black. Giving it a dark variant
 * would mean both halves of the page shift together, which is the one thing that
 * would flatten the split.
 */
const PANEL_SURFACE = "var(--mantine-color-brand-9)";

/**
 * Two units of `xl`, rather than a number.
 *
 * `xl` is 32px, which is the right gutter for a 540px form column and far too
 * tight for a panel more than twice that wide. Doubling the token keeps the
 * value on the spacing scale instead of introducing a 64 that answers to
 * nothing.
 */
const PANEL_PADDING = "calc(var(--mantine-spacing-xl) * 2)";

/** How long the crossfade runs. Long enough to read as a dissolve, short enough not to be a wait. */
const FADE_MS = 400;

/**
 * The brand panel beside the sign-in form.
 *
 * **Nothing here is load-bearing.** `AuthShell` drops this entire node below the
 * `md` breakpoint, so a phone never sees a word of it, and no other surface
 * repeats it. That is the constraint the content is written against: it is the
 * room the form stands in, not part of the form.
 *
 * ## Why this is not `@peppermint/ui/carousel`
 *
 * Mantine's `Carousel` is an Embla wrapper — a drag-and-scroll engine for
 * content a person swipes through. This panel crossfades three pieces of text on
 * a timer and never scrolls. Using it would mean pulling Embla and a stylesheet
 * into the one route in the app that must paint fastest, adding
 * `embla-carousel-autoplay` as a dependency the repo does not have, and then
 * fighting a horizontal-translate engine into a dissolve. The primitive rule
 * says reach for the primitive that owns the job; this is not the job it owns.
 *
 * ## Why the titles are not headings
 *
 * They are `Text`, not `Title`. The page's only `h1` is the sign-in heading in
 * the shell, and marking these as `h2` would claim the brand copy is a section
 * of the act of signing in. It is not a section of anything — it is the wall
 * behind it.
 *
 * ### Output contract
 *
 * Every state is N/A: this component reads nothing, owns no record, and calls no
 * API. Its only state is which of three static strings is visible, and the one
 * preference it honours — reduced motion — is handled in `useSlideRotation`.
 */
export function AuthAside({ slides }: AuthAsideProps) {
  const { animated, focusIn, focusOut, index, pointerIn, pointerOut, select } =
    useSlideRotation(slides.length);

  // `useFocusWithin`, not bare onFocus/onBlur. `blur` bubbles when focus moves
  // from one dot to the next, so the naive version reported a leave while focus
  // was still inside the panel — restarting the interval on every Tab press.
  // This hook checks `relatedTarget` and only reports a leave that actually left.
  //
  // It feeds its own pair of flags, separate from the pointer's: the two devices
  // must not be able to cancel each other. See `useSlideRotation`.
  const { ref: focusRef } = useFocusWithin({
    onBlur: focusOut,
    onFocus: focusIn,
  });

  return (
    <Box
      bg={PANEL_SURFACE}
      c="var(--mantine-color-white)"
      h="100%"
      onMouseEnter={pointerIn}
      onMouseLeave={pointerOut}
      p={PANEL_PADDING}
      ref={focusRef}
      style={{
        alignItems: "flex-start",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/*
        The mark again, enormous and bleeding off the bottom corner, one ramp step
        lighter than the ground it sits on.

        A watermark rather than an illustration: the panel needs enough form that
        it does not read as an empty coloured rectangle, and the cheapest honest
        way to give it that is the brand it already has. There is no asset to
        commission, nothing to load, and nothing that can look dated separately
        from the logo.
      */}
      <Box
        aria-hidden
        c="var(--mantine-color-brand-8)"
        style={{
          bottom: rem(-120),
          lineHeight: 0,
          position: "absolute",
          right: rem(-110),
          transform: "rotate(-12deg)",
        }}
      >
        <MojitoMark size={560} />
      </Box>

      <Stack gap="xl" maw={rem(520)} style={{ position: "relative" }}>
        {/*
          All slides in one grid cell, so the box is as tall as the tallest of
          them and the dots below never move between slides. Absolute positioning
          would have needed a hand-tuned min-height that goes stale the first
          time somebody rewrites a line.
        */}
        <Box style={{ display: "grid" }}>
          {slides.map((slide, position) => {
            const active = position === index;

            return (
              <Stack
                // Inactive slides are in the DOM for the crossfade, so they must
                // be hidden from assistive tech and unreachable by the pointer —
                // otherwise the panel announces three headlines at once.
                aria-hidden={!active}
                gap="sm"
                key={slide.title}
                style={{
                  gridArea: "1 / 1",
                  opacity: active ? 1 : 0,
                  pointerEvents: active ? undefined : "none",
                  transition: animated
                    ? `opacity ${FADE_MS}ms ease`
                    : undefined,
                }}
              >
                <Text fw={700} fz={rem(34)} lh={1.15}>
                  {slide.title}
                </Text>

                <Text c="var(--mantine-color-gray-4)" lh={1.55} size="sm">
                  {slide.body}
                </Text>
              </Stack>
            );
          })}
        </Box>

        {/* One slide is not a carousel, so it gets no controls. */}
        {slides.length > 1 ? (
          <Group gap="xs">
            {slides.map((slide, position) => {
              const active = position === index;

              return (
                // Named by what it shows, not by its number — nobody knows what
                // is on slide 3, and "Show slide 3" is a question, not a label.
                <UnstyledButton
                  aria-current={active ? "true" : undefined}
                  aria-label={`Show: ${slide.title}`}
                  key={slide.title}
                  onClick={() => select(position)}
                  style={{
                    backgroundColor: active
                      ? "var(--mantine-color-white)"
                      : "var(--mantine-color-brand-7)",
                    borderRadius: "50%",
                    height: rem(8),
                    transition: animated
                      ? `background-color ${FADE_MS}ms ease`
                      : undefined,
                    width: rem(8),
                  }}
                  type="button"
                />
              );
            })}
          </Group>
        ) : null}
      </Stack>
    </Box>
  );
}
