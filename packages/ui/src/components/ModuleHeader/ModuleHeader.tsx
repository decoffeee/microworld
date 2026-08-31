"use client";

import {
  Box,
  Divider,
  Group,
  Stack,
  Text,
  VisuallyHidden,
} from "@mantine/core";

import type { ModuleHeaderProps } from "./ModuleHeader.types.js";

/**
 * The page-level header — the second of the three navigation levels.
 *
 * `AdminShell`'s own header answers *where am I* (the trail, global search, the
 * account). This one answers *what is this page, and what do I do here*: the
 * entity, how much of it there is, the question the page exists to answer, and
 * the primary action. Keeping the two apart is what stops navigation levels
 * competing for the same attention (.claude/DESIGN.md Layer 1) — which is why
 * this component deliberately renders no breadcrumb of its own.
 *
 * Three slots around an optional centre. The side columns share
 * `flex: 1 1 auto`: they size to their own content and then split whatever is
 * left over, so `center` still lands on the midline whenever the sides are
 * balanced — but a genuinely wide action slot takes the width it needs instead
 * of being capped at half the row.
 *
 * A zero basis (`flex: 1 1 0`) was the earlier rule. It centred `center`
 * unconditionally, at the price of forcing both sides to exactly half the row:
 * a right slot wider than that overflowed its box and, being `justify-end`,
 * spilled leftward across the title. Absolute positioning is worse still — an
 * out-of-flow centre lets a long title run underneath it. Content-basis flex
 * keeps the common case centred and makes the uncommon one merely off-centre
 * rather than overlapping.
 */
export function ModuleHeader({
  title,
  count,
  countLabel,
  description,
  center,
  right,
  withDivider = false,
  sticky = false,
}: ModuleHeaderProps) {
  const stickyStyle = sticky
    ? ({
        position: "sticky",
        top: 0,
        zIndex: 2,
        backgroundColor: "var(--mantine-color-body)",
      } as const)
    : undefined;

  return (
    <Box style={stickyStyle}>
      <Group align="center" gap="md" px="md" py="sm" wrap="nowrap">
        <Stack gap={2} miw={0} style={{ flex: "1 1 auto" }}>
          <Group align="baseline" gap={8} miw={0} wrap="nowrap">
            <Text fw={600} size="sm" truncate>
              {title}
            </Text>
            {count !== undefined && (
              <Text c="dimmed" fz={11} style={{ flexShrink: 0 }}>
                <span aria-hidden>{count.toLocaleString()}</span>
                <VisuallyHidden>
                  {countLabel ?? `${count.toLocaleString()} records`}
                </VisuallyHidden>
              </Text>
            )}
          </Group>
          {description && (
            <Text c="dimmed" size="xs" truncate>
              {description}
            </Text>
          )}
        </Stack>

        {center && <Box style={{ flexShrink: 0 }}>{center}</Box>}

        <Group
          gap={6}
          justify="flex-end"
          miw={0}
          style={{ flex: "1 1 auto" }}
          wrap="nowrap"
        >
          {right}
        </Group>
      </Group>

      {withDivider && <Divider />}
    </Box>
  );
}
