"use client";

import { Box, Divider, Group, SimpleGrid, Stack, Text } from "@mantine/core";
import { StarIcon } from "@phosphor-icons/react";
import type { PropProductData } from "../../types";

export function ProductSpecHighlights({
  product,
}: {
  product: PropProductData;
}) {
  return (
    <>
      <Divider />
      <Box px="xl" py="lg">
        <Stack gap="xs">
          <Text size="md" mb="md">
            Spec Highlights
          </Text>
          <SimpleGrid cols={{ base: 2, lg: 3 }} spacing="xs">
            {(product.specHighlights ?? []).map((spec: any) => (
              <Box key={spec.label}>
                <Group gap="xs" wrap="nowrap" align="flex-start">
                  <StarIcon weight="fill" size={14} />
                  <div>
                    <Text size="xs" c="dimmed">
                      {spec.label}
                    </Text>
                    <Text size="sm">{spec.value}</Text>
                  </div>
                </Group>
              </Box>
            ))}
          </SimpleGrid>
        </Stack>
      </Box>
    </>
  );
}
