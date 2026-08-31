"use client";

import { Box, Group, rem, SimpleGrid, Stack, Text } from "@peppermint/ui";
import {
  ChartLineUpIcon,
  MegaphoneSimpleIcon,
  TargetIcon,
  UsersIcon,
} from "@peppermint/ui/icons";
import type { Icon } from "@peppermint/ui/icons";

import { MojitoMark } from "@/components";

import type { IdentityTileProps } from "./identity-grid.types";

/**
 * The four accents in the icon quad.
 *
 * Mantine's stock hues rather than the brand ramp, and that is the point of the
 * quad: it is the one tile that shows the palette *doing* something, so it has
 * to hold four distinguishable colours. A quad drawn from a single ramp would be
 * four shades of the same blue and would read as a gradient, not a system.
 *
 * The icons name the four things the product is about — reach, targeting,
 * performance, audience — so the tile is a legend rather than decoration.
 */
const QUAD: { bg: string; fg: string; icon: Icon }[] = [
  {
    bg: "var(--mantine-color-blue-6)",
    fg: "var(--mantine-color-white)",
    icon: MegaphoneSimpleIcon,
  },
  {
    bg: "var(--mantine-color-red-6)",
    fg: "var(--mantine-color-white)",
    icon: TargetIcon,
  },
  {
    bg: "var(--mantine-color-green-7)",
    fg: "var(--mantine-color-white)",
    icon: ChartLineUpIcon,
  },
  {
    // Dark glyph on yellow, alone among the four. Yellow-6 is the one hue here
    // white does not survive on, and a legend nobody can read is worse than an
    // inconsistent one.
    bg: "var(--mantine-color-yellow-5)",
    fg: "var(--mantine-color-dark-9)",
    icon: UsersIcon,
  },
];

/**
 * The ramp, top to bottom, as the palette tile shows it.
 *
 * The last chip is the extreme end of the scale rather than a fixed white, so in
 * light mode it is the near-black the ramp actually runs to. A white chip on a
 * light tile would be a swatch you cannot see.
 */
const PALETTE = [
  "var(--mantine-color-brand-3)",
  "var(--mantine-color-brand-5)",
  "var(--mantine-color-brand-7)",
  "var(--mantine-color-brand-9)",
  "light-dark(var(--mantine-color-dark-9), var(--mantine-color-white))",
];

/**
 * The neutral tile grounds, and what sits on them.
 *
 * Only the neutrals flip. The four accents and the brand tile are the same in
 * both schemes — that is what makes them a palette rather than a mood — and the
 * two type specimens are pinned in opposite directions on purpose: one shows the
 * face on a light ground and one on a dark, which is the entire point of having
 * two, and a pair that both followed the scheme would always be showing the same
 * thing twice.
 */
const TILE_NEUTRAL =
  "light-dark(var(--mantine-color-gray-3), var(--mantine-color-dark-4))";
const TILE_RECESSED =
  "light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-5))";
const TILE_HAIRLINE =
  "light-dark(var(--mantine-color-gray-6), var(--mantine-color-gray-5))";

/** One square cell. Every tile in the grid is one of these. */
function Tile({ bg, children, radius = "xl" }: IdentityTileProps) {
  return (
    <Box
      bg={bg}
      style={{
        alignItems: "center",
        // The tiles are squares because the grid's rhythm is the whole effect;
        // one cell taller than its neighbours breaks the row.
        aspectRatio: "1",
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
 * The brand, laid out as a specimen sheet.
 *
 * ## What this is standing in for
 *
 * A brand-identity grid — logo lockups, a palette, a type specimen, an icon set
 * — was the reference for this panel. The reference itself was another company's
 * identity sheet with their wordmark in it, which is not a thing to put on
 * somebody else's login page, so the *language* was rebuilt here rather than the
 * asset reused.
 *
 * Everything is drawn from what the app already has: the Mojito mark, the brand
 * ramp, Mantine's stock accents, the Phosphor set, and the theme's own type. So
 * there is no image to license, nothing to load before the panel paints, and no
 * second place where the brand can drift out of sync with the product — the
 * specimen *is* the design system, live.
 *
 * ## It is decorative, and hidden
 *
 * `aria-hidden` on the whole grid. Every cell restates something a screen-reader
 * user has already been told in words by the heading above it, or is pure
 * geometry. Announcing "Aa", a crosshair and five colour chips would be noise
 * with no way to act on it.
 *
 * ### Output contract
 *
 * Every state is N/A. Nothing here reads data, owns a record, or calls an API.
 */
export function IdentityGrid() {
  return (
    <SimpleGrid aria-hidden cols={4} spacing="sm">
      {/* 1 — the lockup, the way it appears on a light ground. */}
      <Tile bg={TILE_NEUTRAL}>
        <Group
          bg="var(--mantine-color-dark-9)"
          gap={6}
          px="xs"
          py={6}
          style={{ borderRadius: rem(999) }}
          wrap="nowrap"
        >
          <Box c="var(--mantine-color-white)" style={{ lineHeight: 0 }}>
            <MojitoMark size={14} />
          </Box>
          <Text c="var(--mantine-color-white)" fw={700} size="xs">
            Mojito
          </Text>
        </Group>
      </Tile>

      {/* 2 — the mark alone, which is how it appears in the collapsed rail. */}
      <Tile bg={TILE_RECESSED}>
        <Box c={TILE_HAIRLINE} style={{ lineHeight: 0 }}>
          <MojitoMark size={40} />
        </Box>
      </Tile>

      {/* 3 — the accents, each carrying the thing it stands for. */}
      <Tile bg="transparent" radius="md">
        <SimpleGrid cols={2} h="100%" spacing={6} w="100%">
          {QUAD.map(({ bg, fg, icon: QuadIcon }) => (
            <Box
              bg={bg}
              c={fg}
              key={bg}
              style={{
                alignItems: "center",
                borderRadius: "var(--mantine-radius-md)",
                display: "flex",
                justifyContent: "center",
              }}
            >
              <QuadIcon size={20} weight="fill" />
            </Box>
          ))}
        </SimpleGrid>
      </Tile>

      {/* 4 — the ramp, as stacked chips. */}
      <Tile bg={TILE_RECESSED} radius="md">
        <Stack gap={4} h="100%" p={6} w="100%">
          {PALETTE.map((swatch) => (
            <Box
              bg={swatch}
              key={swatch}
              style={{ borderRadius: rem(4), flex: 1 }}
            />
          ))}
        </Stack>
      </Tile>

      {/* 5 — the type on a light ground. Pinned light in both schemes: see
          TILE_NEUTRAL. */}
      <Tile bg="var(--mantine-color-white)">
        <Stack align="center" gap={2}>
          <Text c="var(--mantine-color-dark-9)" fw={500} fz={rem(44)} lh={1}>
            Aa
          </Text>
          <Text c="var(--mantine-color-dark-2)" fw={500} size="xs">
            Stack Sans
          </Text>
        </Stack>
      </Tile>

      {/* 6 — the crosshair: the grid the rest of it is set on.
          Two rules rather than an icon, because it is a registration mark and
          not a glyph — it wants hairlines that stay hairlines at any tile size. */}
      <Tile bg={TILE_RECESSED}>
        <Box
          style={{
            backgroundColor: TILE_HAIRLINE,
            height: "1px",
            position: "absolute",
            width: "56%",
          }}
        />
        <Box
          style={{
            backgroundColor: TILE_HAIRLINE,
            height: "56%",
            position: "absolute",
            width: "1px",
          }}
        />
      </Tile>

      {/* 7 — the mark on brand, which is the app's own primary surface. */}
      <Tile bg="var(--mantine-color-brand-6)">
        <Box c="var(--mantine-color-white)" style={{ lineHeight: 0 }}>
          <MojitoMark size={40} />
        </Box>
      </Tile>

      {/* 8 — the same face on a dark ground, pinned dark for the same reason.
          Together, 5 and 8 are the claim that the type works either way. */}
      <Tile bg="var(--mantine-color-dark-8)">
        <Stack align="center" gap={2}>
          <Text c="var(--mantine-color-white)" fw={500} fz={rem(44)} lh={1}>
            Aa
          </Text>
          <Text c="var(--mantine-color-dark-2)" fw={500} size="xs">
            Headline
          </Text>
        </Stack>
      </Tile>
    </SimpleGrid>
  );
}
