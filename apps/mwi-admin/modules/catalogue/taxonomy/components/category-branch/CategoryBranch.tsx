"use client";

import {
  Badge,
  Box,
  Button,
  Card,
  CloseButton,
  Group,
  SimpleGrid,
  Stack,
  Text,
} from "@peppermint/ui";
import { CubeIcon, FolderIcon, PlusIcon } from "@peppermint/ui/icons";

import { categorySummary, isLeaf } from "../../taxonomy.utils";
import { CategoryActions } from "../category-actions";
import { CategoryKind } from "../category-kind";
import classes from "./CategoryBranch.module.css";
import type {
  BranchCardProps,
  BranchRowProps,
  CategoryBranchProps,
} from "./CategoryBranch.types";

/**
 * Everything inside one top-level category, opened under its department's
 * carousel.
 *
 * The API caps the tree at three levels, so a branch has a fixed shape:
 * second-level categories are **cards** in a grid, and third-level ones are
 * **rows** inside their card. Every category at every level carries the same
 * controls (`CategoryActions`), so no level needs a separate place to edit it.
 */
export function CategoryBranch({
  root,
  productTypes,
  handlers,
  onClose,
}: CategoryBranchProps) {
  return (
    <Box
      aria-label={`Inside ${root.name}`}
      className={classes.branch}
      component="section"
      p="md"
    >
      <Stack gap="md">
        <Group justify="space-between" wrap="nowrap">
          <Stack gap={0} style={{ minWidth: 0 }}>
            <Text fw={600} size="sm" truncate>
              Inside {root.name}
            </Text>
            <Text c="dimmed" size="xs">
              {categorySummary(root)}
            </Text>
          </Stack>

          <Group gap="xs" wrap="nowrap">
            <Button
              leftSection={<PlusIcon aria-hidden size={14} />}
              onClick={() => handlers.onAddChild(root)}
              size="xs"
              variant="default"
            >
              Add a category inside
            </Button>
            <CloseButton aria-label={`Close ${root.name}`} onClick={onClose} />
          </Group>
        </Group>

        {root.children.length === 0 ? (
          <EmptyBranch root={root} />
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }} spacing="md">
            {root.children.map((child) => (
              <BranchCard
                handlers={handlers}
                key={child.id}
                node={child}
                productTypes={productTypes}
                siblings={root.children}
              />
            ))}
          </SimpleGrid>
        )}
      </Stack>
    </Box>
  );
}

/** An empty branch, worded for what the category is. A folder with nothing in
 *  it can hold nothing at all, which is the case risk 1 exists for. */
function EmptyBranch({ root }: Pick<CategoryBranchProps, "root">) {
  return (
    <Text c="dimmed" size="sm">
      {isLeaf(root)
        ? "Nothing inside yet. Products are filed directly in this category."
        : "Nothing inside yet. A folder cannot hold products, so add a category inside it or give it a product type."}
    </Text>
  );
}

function BranchCard({
  node,
  siblings,
  productTypes,
  handlers,
}: BranchCardProps) {
  return (
    <Card
      aria-label={node.name}
      component="article"
      p="sm"
      radius="sm"
      withBorder
    >
      <Stack className={!node.is_active ? classes.inactive : undefined} gap={6}>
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
      </Stack>

      {node.children.length > 0 ? (
        <Stack gap={0} mt="sm">
          {node.children.map((child) => (
            <BranchRow
              handlers={handlers}
              key={child.id}
              node={child}
              productTypes={productTypes}
              siblings={node.children}
            />
          ))}
        </Stack>
      ) : null}

      <Card.Section inheritPadding mt="sm" py="xs" withBorder>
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

function BranchRow({ node, siblings, productTypes, handlers }: BranchRowProps) {
  return (
    <Group className={classes.row} gap="xs" py={6} wrap="nowrap">
      <Group
        className={!node.is_active ? classes.inactive : undefined}
        gap={6}
        style={{ flex: 1, minWidth: 0 }}
        wrap="nowrap"
      >
        <Box c="dimmed" style={{ lineHeight: 0 }}>
          {isLeaf(node) ? (
            <CubeIcon aria-hidden size={13} />
          ) : (
            <FolderIcon aria-hidden size={13} />
          )}
        </Box>
        <Text size="xs" truncate>
          {node.name}
        </Text>
        <CategoryKind node={node} productTypes={productTypes} size="xs" />
        {!node.is_active ? (
          <Badge color="gray" size="xs" variant="outline">
            hidden
          </Badge>
        ) : null}
      </Group>

      <CategoryActions
        axis="vertical"
        handlers={handlers}
        node={node}
        siblings={siblings}
        variant="compact"
      />
    </Group>
  );
}
