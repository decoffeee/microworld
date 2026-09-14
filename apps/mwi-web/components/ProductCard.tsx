"use client";

import {
  ActionIcon,
  Badge,
  Box,
  Button,
  ColorSwatch,
  Paper,
  Stack,
  Text,
  Image,
  Group,
  Skeleton,
} from "@mantine/core";
import { useHover, useMediaQuery } from "@mantine/hooks";
import { MEDIA, SALE } from "@/config/theme/tokens";
import { discountPercent } from "@/utils/pricing";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import Link from "next/link";

const REVEAL_PX = 52;

const DEFAULT_GROUP = "product";

export interface Product {
  id: string;
  group?: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  colors?: string[];
}

interface ProductCardProps {
  product?: Product;
  isLoading?: boolean;
  /** Corner flag, e.g. "Sale". Rendered red and upper-cased in the top-left. */
  badge?: string;
  href?: string;
  onClick?: () => void;
}

export function ProductCard({
  product,
  isLoading = false,
  badge,
  href,
  onClick,
}: ProductCardProps) {
  const { ref, hovered } = useHover<HTMLAnchorElement>();
  /**
   * Touch devices fire mouseenter on tap but never mouseleave, which would
   * leave the card stuck in its revealed (shifted-up) state. Tapping the card
   * already navigates, so the reveal is desktop-only.
   */
  const canHover = useMediaQuery("(hover: hover)", true);
  const revealed = hovered && canHover;

  if (isLoading) {
    return (
      <Paper withBorder>
        <Stack pb="md">
          <Skeleton h={MEDIA.cardImageH} />
          <Group justify="center" gap={3} px="md">
            <Skeleton h={16} w={16} circle />
            <Skeleton h={16} w={16} circle />
            <Skeleton h={16} w={16} circle />
          </Group>
          <Skeleton h={20} px="md" />
          <Skeleton h={40} px="md" />
          <Skeleton h={20} px="md" />
        </Stack>
      </Paper>
    );
  }

  if (!product) return null;

  const productHref =
    href ?? `/${product.group ?? DEFAULT_GROUP}/${product.id}`;
  const discount = discountPercent(product.price, product.originalPrice);

  return (
    <Paper
      bg="gray.0"
      ref={ref}
      withBorder
      component={Link}
      href={productHref}
      display="block"
      style={{
        color: "inherit",
        textDecoration: "none",
        cursor: "pointer",
        overflow: "hidden",
        position: "relative",
        background: revealed ? "var(--mantine-color-gray-0)" : "var(--bg-main)",
        transition: "background 200ms ease",
      }}
      onClick={onClick}
    >
      {/* Outside the block below so the flag stays put while the card
          content slides up on hover. */}
      {badge && (
        <Badge
          radius="xs"
          size="sm"
          variant="filled"
          color={SALE.color}
          tt="uppercase"
          pos="absolute"
          top={8}
          left={8}
          style={{ zIndex: 2, letterSpacing: "0.06em" }}
        >
          {badge}
        </Badge>
      )}

      <Box
        px={{ base: "xs", lg: "lg" }}
        pb="sm"
        style={{
          transform: revealed ? `translateY(-${REVEAL_PX}px)` : "translateY(0)",
          transition: "transform 250ms cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        <Stack>
          <Image
            px={{ base: "md", lg: "xl" }}
            h={MEDIA.cardImageH}
            fit="contain"
            src={product.image}
            alt={product.title}
          />

          {product.colors && product.colors.length > 0 && (
            <Group justify="center" gap={3} px={{ base: 0, lg: "md" }}>
              {product.colors.map((color, idx) => (
                <ColorSwatch key={idx} size={16} color={color} />
              ))}
            </Group>
          )}

          <Text
            px={{ base: 0, lg: "md" }}
            lh={1.2}
            fz={{ base: "sm", lg: "md" }}
            fw={500}
          >
            {product.title}
          </Text>

          <Text
            px={{ base: 0, lg: "md" }}
            size="xs"
            opacity={0.75}
            lineClamp={2}
          >
            {product.description}
          </Text>

          <Group
            justify="space-between"
            px={{ base: 0, lg: "md" }}
            gap="xs"
            wrap="nowrap"
            align="center"
          >
            {/* Each amount stays on one line; the pair wraps as a unit when
                the card is only half a phone screen wide. */}
            <Group gap={6} wrap="wrap" style={{ minWidth: 0 }}>
              <Text size="sm" fw={500} style={{ whiteSpace: "nowrap" }}>
                Rs. {product.price.toLocaleString()}
              </Text>
              {product.originalPrice && (
                <Text
                  size="xs"
                  c="brand.6"
                  opacity={0.5}
                  td="line-through"
                  style={{ whiteSpace: "nowrap" }}
                >
                  Rs. {product.originalPrice.toLocaleString()}
                </Text>
              )}
              {discount !== null && (
                <Text
                  size="xs"
                  fw={600}
                  c={SALE.textColor}
                  style={{ whiteSpace: "nowrap" }}
                >
                  {discount}% off
                </Text>
              )}
            </Group>
            <ActionIcon component="div" color="dark" variant="subtle">
              <ArrowUpRightIcon weight="bold" />
            </ActionIcon>
          </Group>
        </Stack>
      </Box>

      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          transform: revealed ? "translateY(0)" : `translateY(${REVEAL_PX}px)`,
          transition: "transform 250ms cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        <Button component="div" fullWidth size="sm" variant="filled">
          View Details
        </Button>
      </div>
    </Paper>
  );
}
