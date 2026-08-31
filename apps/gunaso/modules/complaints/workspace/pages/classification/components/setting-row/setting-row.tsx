"use client";

import { Box, Grid, Stack, Text } from "@peppermint/ui";

import type { SettingRowProps } from "./setting-row.types";

/**
 * One setting: what it is on the left, what it is set to on the right.
 *
 * **The question:** what does this record say, and what would I change it to?
 *
 * Classification is not really a form — nobody fills it in once, top to bottom,
 * from a blank page. It is a set of decisions about a record that mostly
 * already has values, revisited one at a time. A stacked form makes every visit
 * a pass over eleven labelled boxes; a settings list lets the eye run down the
 * left column, stop at the one line that is wrong, and change only that.
 *
 * **The control must not carry its own `label` prop** — the name on the left is
 * the only one, and a second would be read twice and drawn twice. The name here
 * is presentational, so every control passed in **must** carry an `aria-label`
 * matching it; without one the field is unnamed to a screen reader. That is the
 * cost of this layout, and it is paid at each call site deliberately rather
 * than hidden behind a generated id the caller has to remember to spread.
 *
 * Output contract: pure layout, no data and no states of its own. Loading,
 * error, disabled and validation all belong to the control passed in. N/A here
 * by design.
 */
export function SettingRow({
  label,
  description,
  required,
  children,
  align = "center",
}: SettingRowProps) {
  return (
    <Grid
      align={align === "center" ? "center" : "flex-start"}
      gap="md"
      px="md"
      py="sm"
    >
      <Grid.Col span={{ base: 12, sm: 5 }}>
        <Stack gap={2}>
          <Text component="span" fw={500} size="sm">
            {label}
            {required && (
              <Text aria-hidden c="red" component="span" ml={3}>
                *
              </Text>
            )}
          </Text>
          {description && (
            <Text c="dimmed" size="xs">
              {description}
            </Text>
          )}
        </Stack>
      </Grid.Col>

      <Grid.Col span={{ base: 12, sm: 7 }}>
        <Box>{children}</Box>
      </Grid.Col>
    </Grid>
  );
}
