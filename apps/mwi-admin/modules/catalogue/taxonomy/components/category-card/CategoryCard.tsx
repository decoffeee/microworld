"use client";

import { Badge, Box, Button, Card, Group, Stack, Text } from "@peppermint/ui";
import {
  CaretDownIcon,
  CaretUpIcon,
  CubeIcon,
  FolderIcon,
} from "@peppermint/ui/icons";

import { AuthedImage } from "@/components";

import { categorySummary, isLeaf } from "../../taxonomy.utils";
import { CategoryActions } from "../category-actions";
import { CategoryKind } from "../category-kind";
import classes from "./CategoryCard.module.css";
import type { CategoryCardProps } from "./CategoryCard.types";

/** How many child names the card previews before "+N more". */
const PREVIEW = 3;

/**
 * A top-level category, as one card in its department's carousel.
 *
 * Top to bottom: the header image (or the kind glyph when there is none), the
 * name, **whether it can hold products**, the counts, a preview of what is
 * inside, then the actions. The kind badge sits directly under the name
 * because it is the fact that matters most (AI.md, risk 1).
 *
 * "Show inside" opens the branch under the carousel rather than inside the
 * card. A card in a carousel has a fixed width, and a depth-3 branch does not
 * fit in one.
 */
export function CategoryCard({
  node,
  siblings,
  productTypes,
  handlers,
  open,
  onToggleOpen,
}: CategoryCardProps) {
  const className = [
    classes.card,
    open ? classes.open : "",
    !node.is_active ? classes.inactive : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Card
      aria-label={node.name}
      className={className}
      component="article"
      p="md"
      radius="sm"
      withBorder
    >
      <Card.Section className={classes.media}>
        <CardMedia node={node} />
      </Card.Section>

      <Stack className={classes.body} gap="xs" mt="sm">
        <Group gap="xs" justify="space-between" wrap="nowrap">
          <Text fw={600} size="sm" truncate>
            {node.name}
          </Text>
          {!node.is_active ? (
            <Badge color="gray" size="xs" variant="outline">
              hidden
            </Badge>
          ) : null}
        </Group>

        <Group gap="xs">
          <CategoryKind node={node} productTypes={productTypes} size="xs" />
        </Group>

        <Text c="dimmed" size="xs">
          {categorySummary(node)}
        </Text>

        <ChildPreview node={node} open={open} onToggleOpen={onToggleOpen} />
      </Stack>

      <Card.Section inheritPadding mt="md" py="xs" withBorder>
        <CategoryActions
          axis="horizontal"
          handlers={handlers}
          node={node}
          siblings={siblings}
          variant="buttons"
        />
      </Card.Section>
    </Card>
  );
}

function CardMedia({ node }: Pick<CategoryCardProps, "node">) {
  if (node.image_url) {
    return (
      <AuthedImage
        alt={`${node.name} header image`}
        fit="cover"
        height={88}
        src={node.image_url}
        unavailableLabel="Image unavailable"
        width="100%"
      />
    );
  }

  return (
    <Box className={classes.placeholder}>
      {isLeaf(node) ? (
        <CubeIcon aria-hidden size={28} />
      ) : (
        <FolderIcon aria-hidden size={28} />
      )}
    </Box>
  );
}

function ChildPreview({
  node,
  open,
  onToggleOpen,
}: Pick<CategoryCardProps, "node" | "open" | "onToggleOpen">) {
  const shown = node.children.slice(0, PREVIEW);
  const more = node.children.length - shown.length;

  if (node.children.length === 0) {
    return (
      <Text c="dimmed" size="xs">
        Nothing inside yet.
      </Text>
    );
  }

  return (
    <Stack align="flex-start" gap={6}>
      <Group gap={4}>
        {shown.map((child) => (
          <Badge
            color="gray"
            key={child.id}
            size="sm"
            tt="none"
            variant="light"
          >
            {child.name}
          </Badge>
        ))}
        {more > 0 ? (
          <Badge color="gray" size="sm" tt="none" variant="transparent">
            +{more} more
          </Badge>
        ) : null}
      </Group>

      <Button
        aria-expanded={open}
        onClick={() => onToggleOpen(node)}
        rightSection={
          open ? (
            <CaretUpIcon aria-hidden size={12} />
          ) : (
            <CaretDownIcon aria-hidden size={12} />
          )
        }
        size="compact-xs"
        variant="subtle"
      >
        {open ? "Hide inside" : "Show inside"}
      </Button>
    </Stack>
  );
}
