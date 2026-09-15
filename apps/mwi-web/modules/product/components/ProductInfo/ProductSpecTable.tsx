"use client";

import { Box, Divider, Grid, Stack, Text } from "@peppermint/ui";
import type { PropProductData } from "../../types";

export function ProductSpecTable({ product }: { product: PropProductData }) {
  return (
    <>
      <Divider />
      <Box p="xl">
        <Stack gap="xs">
          <Text size="md" mb="md">
            Specifications
          </Text>
          {(product.specifications ?? []).map((spec) => (
            <Grid key={spec.label} columns={5} gap={0}>
              <Grid.Col span={2}>
                <Text size="xs" c="dimmed">
                  {spec.label}
                </Text>
              </Grid.Col>
              <Grid.Col span={3}>
                <Text size="xs">{spec.value}</Text>
              </Grid.Col>
            </Grid>
          ))}
        </Stack>
      </Box>
    </>
  );
}
