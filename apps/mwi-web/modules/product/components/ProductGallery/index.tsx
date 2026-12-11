"use client";

import {
  Badge,
  Box,
  Button,
  Divider,
  Grid,
  Group,
  Image,
  Text,
} from "@peppermint/ui";
import { ShoppingCartIcon } from "@peppermint/ui/icons";

import { useState } from "react";
import { Countdown } from "@/components/Countdown";
import { SALE } from "@/config/theme/tokens";
import { useWhatsAppNumber } from "@/modules/company";
import { discountPercent } from "@/utils/pricing";
import type { PropProductData } from "../../types";
import { buildWhatsAppOrderUrl } from "../../whatsapp";

export function ProductGallery({ product }: { product: PropProductData }) {
  const [selectedImage, setSelectedImage] = useState(0);
  const whatsappNumber = useWhatsAppNumber();
  const discount = discountPercent(product.price, product.mrp);
  const onSale = discount !== null;

  if (!product.images || product.images?.length == 0) {
    return <>No Product Images</>;
  }

  return (
    <div
      style={{
        height: "calc(100vh - 90px)",
        position: "sticky",
        top: 93,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* The active image takes every pixel the thumbnails and the order bar
          leave free; it scales to fit without cropping. */}
      <Box flex={1} mih={0} pt="xl" px="xl">
        <Image
          h="100%"
          w="100%"
          src={product?.images[selectedImage]}
          alt={product.shortName}
          fit="contain"
        />
      </Box>

      <Group justify="center" gap="xs" px="xl" pb="sm">
        {product?.images.map((src, i) => (
          <Image
            key={i}
            p={6}
            h={64}
            w={64}
            radius="lg"
            src={src}
            alt={`${product.shortName} view ${i + 1}`}
            style={{
              cursor: "pointer",

              outline: "var(--mantine-color-grayu-6)",
              background:
                selectedImage === i
                  ? "var(--mantine-color-brand-1)"
                  : undefined,
              borderRadius: "var(--mantine-radius-xs)",
            }}
            onClick={() => setSelectedImage(i)}
          />
        ))}
      </Group>

      <div style={{ flexShrink: 0 }}>
        <Divider />
        <Grid columns={7} gap={0} align="center">
          <Grid.Col span={5} px="xl" py="lg">
            <Group>
              <div>
                <Text size="2rem">
                  {product.currency} {product.price}
                </Text>
                <Group gap="xs">
                  {product.mrp && (
                    <Text size="xs" td="line-through" c="dimmed">
                      {product.currency} {product.mrp}
                    </Text>
                  )}
                  {onSale && (
                    <Badge
                      radius="xs"
                      size="sm"
                      variant="filled"
                      color={SALE.color}
                      tt="uppercase"
                      style={{ letterSpacing: "0.06em" }}
                    >
                      {discount}% off
                    </Badge>
                  )}
                </Group>
                {onSale && product.dealEndsAt && (
                  <Countdown endsAt={product.dealEndsAt} />
                )}
              </div>
              <div>
                <Text size="xs" c="brand.6" fw={799}>
                  {product.inStock ? "IN STOCK" : "OUT OF STOCK"}
                </Text>
                {product.freeShipping && (
                  <Text size="xs">FREE SHIPPING AVAILABLE</Text>
                )}
              </div>
            </Group>
          </Grid.Col>
          <Grid.Col span={2}>
            <Button
              fullWidth
              size="xl"
              h={100}
              leftSection={<ShoppingCartIcon weight="fill" />}
              disabled={!product.inStock}
              style={{ fontSize: "var(--mantine-font-size-md)" }}
              component="a"
              href={
                product.inStock
                  ? buildWhatsAppOrderUrl(product, whatsappNumber)
                  : undefined
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              {product.inStock ? "Place Order" : "Out of Stock"}
            </Button>
          </Grid.Col>
        </Grid>
        <Divider />
      </div>
    </div>
  );
}
