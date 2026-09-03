"use client";

import { Box, Group, rem, SimpleGrid, Stack, Text } from "@peppermint/ui";

import { MojitoMark } from "@/components";
import { DOT_GRID_SURFACE } from "@/config/theme";

import type { IdentityTileProps } from "./identity-grid.types";

/**
 * The ink ramp, top to bottom, as the palette tile shows it.
 *
 * Every other step, so five chips read as a scale rather than a smear. The last
 * is the ramp's own end — the near-black the product writes with — rather than
 * a fixed colour, so in dark it is still the deepest step and not a lost chip.
 */
const RAMP = [
  "var(--mantine-color-ink-1)",
  "var(--mantine-color-ink-3)",
  "var(--mantine-color-ink-5)",
  "var(--mantine-color-ink-7)",
  "var(--mantine-color-ink-9)",
];

/**
 * The neutral tile grounds, and what sits on them.
 *
 * Only the neutrals flip. The ink tile, the paper tile, and the red are the
 * same in both schemes — that is what makes them a palette rather than a mood
 * — and the two type tiles are pinned in opposite directions on purpose: one
 * shows a face on paper and one on ink, which is the whole point of having
 * two.
 */
const TILE_NEUTRAL =
  "light-dark(var(--mantine-color-ink-1), var(--mantine-color-dark-5))";
const TILE_RECESSED =
  "light-dark(var(--mantine-color-white), var(--mantine-color-dark-7))";
const TILE_QUIET =
  "light-dark(var(--mantine-color-ink-3), var(--mantine-color-ink-4))";
/**
 * Every tile carries a hairline. The panel's ground is the same paper the
 * tiles are cut from, so without an edge a paper tile is invisible in light
 * and an ink tile is invisible in dark — the edge is what makes them tiles.
 */
const TILE_EDGE =
  "1px solid light-dark(var(--mantine-color-ink-1), var(--mantine-color-dark-5))";
const INK = "var(--mantine-color-ink-8)";
const PAPER = "var(--mantine-color-white)";
const RED = "var(--mantine-color-red-6)";

/** The two voices the Brief adds to the app's own face. */
const FIGURE_FACE = "var(--font-doto), var(--mantine-font-family-monospace)";
const MONO_FACE = "var(--font-mono), var(--mantine-font-family-monospace)";

/** Mono uppercase caption under a specimen — the same eyebrow the Brief uses. */
function Caption({ children, color }: { children: string; color: string }) {
  return (
    <Text
      c={color}
      ff={MONO_FACE}
      fz={rem(10)}
      style={{ letterSpacing: "0.12em", textTransform: "uppercase" }}
    >
      {children}
    </Text>
  );
}

/** One square cell. Every tile in the grid is one of these. */
function Tile({ bg, children, radius = "lg" }: IdentityTileProps) {
  return (
    <Box
      bg={bg}
      style={{
        alignItems: "center",
        // The tiles are squares because the grid's rhythm is the whole effect;
        // one cell taller than its neighbours breaks the row.
        aspectRatio: "1",
        border: TILE_EDGE,
        borderRadius: `var(--mantine-radius-${radius})`,
        display: "flex",
        justifyContent: "center",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {children}
    </Box>
  );
}

/**
 * The brand, laid out as a specimen sheet — in the language the product now
 * speaks.
 *
 * ## What this is standing in for
 *
 * A brand-identity grid — lockups, a palette, a type specimen, the ground — is
 * the reference for this panel. Everything is drawn from what the app already
 * has: the Mojito mark, the `ink` ramp and the one red from
 * `config/theme/theme.mantine.ts`, the dot-grid paper from `surface.ts`, and
 * the two faces the root layout loads. So there is no image to license,
 * nothing to load before the panel paints, and no second place where the brand
 * can drift out of sync with the product — the specimen *is* the design
 * system, live. When the Brief's tokens move, this sheet moves with them.
 *
 * ## It is decorative, and hidden
 *
 * `aria-hidden` on the whole grid. Every cell restates something a screen-reader
 * user has already been told in words by the heading above it, or is pure
 * geometry. Announcing "412", a red square and five grey chips would be noise
 * with no way to act on it.
 *
 * ### Output contract
 *
 * Every state is N/A. Nothing here reads data, owns a record, or calls an API.
 */
export function IdentityGrid() {
  return (
    <SimpleGrid aria-hidden cols={4} spacing="sm">
      {/* 1 — the lockup, as a pill: the shape every control in the product has. */}
      <Tile bg={TILE_NEUTRAL}>
        <Group
          bg={INK}
          gap={6}
          px="xs"
          py={6}
          style={{ borderRadius: rem(999) }}
          wrap="nowrap"
        >
          <Box c={PAPER} style={{ lineHeight: 0 }}>
            <MojitoMark size={14} />
          </Box>
          <Text c={PAPER} fw={700} size="xs">
            Mojito
          </Text>
        </Group>
      </Tile>

      {/* 2 — the mark alone, which is how it appears in the collapsed rail. */}
      <Tile bg={TILE_RECESSED}>
        <Box c={TILE_QUIET} style={{ lineHeight: 0 }}>
          <MojitoMark size={40} />
        </Box>
      </Tile>

      {/* 3 — the one red. A single square, because that is the whole rule:
          red means negative or urgent, and it is never decoration. */}
      <Tile bg={TILE_RECESSED}>
        <Stack align="center" gap="xs">
          <Box bg={RED} h={rem(24)} w={rem(24)} />
          <Caption color={TILE_QUIET}>One red</Caption>
        </Stack>
      </Tile>

      {/* 4 — the ramp, as stacked chips. */}
      <Tile bg={TILE_RECESSED} radius="md">
        <Stack gap={4} h="100%" p={6} w="100%">
          {RAMP.map((swatch) => (
            <Box
              bg={swatch}
              key={swatch}
              style={{ borderRadius: rem(4), flex: 1 }}
            />
          ))}
        </Stack>
      </Tile>

      {/* 5 — the figure face on paper. Pinned light in both schemes: see
          TILE_NEUTRAL. */}
      <Tile bg={PAPER}>
        <Stack align="center" gap={2}>
          <Text c={INK} ff={FIGURE_FACE} fw={700} fz={rem(40)} lh={1}>
            412
          </Text>
          <Caption color={TILE_QUIET}>Doto</Caption>
        </Stack>
      </Tile>

      {/* 6 — the door's own ground: the dot-grid paper behind this panel. */}
      <Tile bg={DOT_GRID_SURFACE} />

      {/* 7 — the mark on ink, which is the app's own primary surface. */}
      <Tile bg={INK}>
        <Box c={PAPER} style={{ lineHeight: 0 }}>
          <MojitoMark size={40} />
        </Box>
      </Tile>

      {/* 8 — the label face on ink, pinned dark for the same reason. Together,
          5 and 8 are the claim that the two voices work on either ground. */}
      <Tile bg={INK}>
        <Stack align="center" gap={2}>
          <Text c={PAPER} ff={MONO_FACE} fw={500} fz={rem(36)} lh={1}>
            Aa
          </Text>
          <Caption color="var(--mantine-color-ink-3)">Geist Mono</Caption>
        </Stack>
      </Tile>
    </SimpleGrid>
  );
}
