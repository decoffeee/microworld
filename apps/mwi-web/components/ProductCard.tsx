"use client";

import {
  ActionIcon,
  Badge,
  Box,
  Button,
  ColorSwatch,
  Group,
  Image,
  Paper,
  Skeleton,
  Stack,
  Text,
  useHover,
  useMediaQuery,
} from "@peppermint/ui";
import { ArrowUpRightIcon } from "@peppermint/ui/icons";

import { MEDIA, SALE } from "@/config/theme/tokens";
import { discountPercent } from "@/utils/pricing";

import Link from "next/link";

import styles from "./ProductCard.module.css";

const REVEAL_PX = 52;

const SWATCH_PX = 16;

/** Line heights for the two-line title and description slots. */
const TITLE_LH = 1.2;
const DESCRIPTION_LH = 1.5;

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
        <Stack pb={{ base: "lg", lg: "xl" }}>
          <Skeleton h={MEDIA.cardImageH} />
          <Group justify="center" gap={3} px="md">
            <Skeleton h={SWATCH_PX} w={SWATCH_PX} circle />
            <Skeleton h={SWATCH_PX} w={SWATCH_PX} circle />
            <Skeleton h={SWATCH_PX} w={SWATCH_PX} circle />
          </Group>
          <Skeleton h={40} px="md" />
          <Skeleton h={36} px="md" />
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
      className={styles.card}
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
        pb={{ base: "lg", lg: "xl" }}
        style={{
          transform: revealed ? `translateY(-${REVEAL_PX}px)` : "translateY(0)",
          transition: "transform 250ms cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        <Stack>
          {/* Image and swatches sit closer together than the other rows. */}
          <Stack gap="xs">
            {/* Fixed frame: every card's image slot is the same size whatever
              dimensions the API serves. The image scales down (or up) to fit
              inside it without cropping; a product with no image keeps the
              empty slot so the card rows stay aligned. */}
            <Box
              h={MEDIA.cardImageH}
              w="100%"
              style={{ flexShrink: 0, overflow: "hidden" }}
            >
              {product.image && (
                <Image
                  h="100%"
                  w="100%"
                  fit="contain"
                  src={product.image}
                  alt={product.title}
                />
              )}
            </Box>

            {/* Every row below has a fixed height and always renders, even
              when its data is missing, so the rows line up across cards. */}
            <Group
              justify="center"
              gap={3}
              px={{ base: 0, lg: "md" }}
              h={SWATCH_PX}
              wrap="nowrap"
              style={{ overflow: "hidden" }}
            >
              {product.colors?.map((color, idx) => (
                <ColorSwatch key={idx} size={SWATCH_PX} color={color} />
              ))}
            </Group>
          </Stack>

          {/* Name, description and price read as one block: minimal gaps. */}
          <Stack gap={4}>
            <Text
              px={{ base: 0, lg: "md" }}
              lh={TITLE_LH}
              h={`${TITLE_LH * 2}em`}
              fz={{ base: "sm", lg: "md" }}
              fw={500}
              lineClamp={2}
            >
              {product.title}
            </Text>

            <Text
              px={{ base: 0, lg: "md" }}
              size="xs"
              lh={DESCRIPTION_LH}
              h={`${DESCRIPTION_LH * 2}em`}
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
                  Rs. {product.price.toLocaleString("en-IN")}
                </Text>
                {product.originalPrice && (
                  <Text
                    size="xs"
                    c="brand.6"
                    opacity={0.5}
                    td="line-through"
                    style={{ whiteSpace: "nowrap" }}
                  >
                    Rs. {product.originalPrice.toLocaleString("en-IN")}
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
