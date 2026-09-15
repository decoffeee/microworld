"use client";

import {
  Anchor,
  Box,
  ColorSwatch,
  Divider,
  Group,
  Stack,
  Text,
  Tooltip,
} from "@peppermint/ui";
import { useState } from "react";
import { PropProductData } from "../../types";

export function ProductInfo({ product }: { product: PropProductData }) {
  const [selectedColor, setSelectedColor] = useState(0);

  return (
    <>
      <Box p="xl">
        <Text c="brand.6" size="2rem" ff="var(--font-heading)" fw={700}>
          {product.shortName}
        </Text>
      </Box>
      <Divider />
      <Box p="xl">
        <Stack>
          <Anchor size="xs">
            {(product.breadcrumbs ?? []).map((b) => b.label).join(" - ")}
          </Anchor>
          <Text size="lg">{product.fullName}</Text>
        </Stack>

        {(product.colorOptions ?? []).length > 0 && (
          <Stack mt="xl">
            <Text size="xs" c="dimmed">
              Color Options
            </Text>
            <Group gap="xs">
              {(product.colorOptions ?? []).map((color, i) => (
                <Tooltip key={i} label={color.name}>
                  <ColorSwatch
                    color={color.hex}
                    style={{
                      cursor: "pointer",
                      outline:
                        selectedColor === i
                          ? "2px solid var(--mantine-color-brand-6)"
                          : undefined,
                      outlineOffset: 2,
                    }}
                    onClick={() => setSelectedColor(i)}
                  />
                </Tooltip>
              ))}
            </Group>
          </Stack>
        )}
      </Box>
    </>
  );
}
