"use client";

import { useState } from "react";

import {
  Badge,
  Box,
  Button,
  Card,
  Group,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import {
  CaretDownIcon,
  CaretRightIcon,
  CubeIcon,
  FolderIcon,
  PlusIcon,
  SquaresFourIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import { AuthedImage } from "@/components";

import { categorySummary, flattenTree, isLeaf } from "../../taxonomy.utils";
import { CategoryActions } from "../category-actions";
import type { CategoryHandlers } from "../category-actions";
import { CategoryKind } from "../category-kind";
import classes from "./CategoryTree.module.css";
import type {
  CategoryItemProps,
  CategoryTreeProps,
  DepartmentGroup,
  DepartmentItemProps,
  TreeExpansion,
  TreeToggleProps,
} from "./CategoryTree.types";

/** The edge of a category's image, shown beside its name. */
const IMAGE_SIZE = 20;

const groupKey = (group: DepartmentGroup) =>
  `department:${group.department?.id ?? "missing"}`;

/**
 * Every department and category as one explorer-style tree.
 *
 * Departments are the top rows and start open. A category with something
 * inside has a caret, and its name is the button that opens it. Any number of
 * rows can be open at once, so two branches can be compared side by side.
 *
 * Each category is one compact row: kind glyph, name, its image at icon size,
 * **whether it can hold products** (`CategoryKind`, AI.md risk 1), the counts,
 * then the same controls at every level.
 *
 * ## Lists and buttons, not `role="tree"`
 *
 * Every row carries its own controls. The ARIA tree pattern expects one
 * focusable item per row and takes over the arrow keys, which would put Edit
 * and the menu out of keyboard reach. Nested lists with disclosure buttons
 * (`aria-expanded`) are the plain-HTML equivalent.
 *
 * ## Adding opens the parent
 *
 * "Add inside" and "Add category" open the row they were pressed on, so the
 * new category is on screen when the modal closes.
 */
export function CategoryTree({
  groups,
  productTypes,
  handlers,
  onAddRoot,
}: CategoryTreeProps) {
  const [open, setOpen] = useState(() => new Set(groups.map(groupKey)));

  const reveal = (key: string) =>
    setOpen((current) => new Set(current).add(key));

  const expansion: TreeExpansion = {
    isOpen: (key) => open.has(key),
    toggle: (key) =>
      setOpen((current) => {
        const next = new Set(current);
        if (!next.delete(key)) next.add(key);
        return next;
      }),
  };

  const treeHandlers: CategoryHandlers = {
    ...handlers,
    onAddChild: (parent) => {
      reveal(parent.id);
      handlers.onAddChild(parent);
    },
  };

  const expandAll = () =>
    setOpen(
      new Set([
        ...groups.map(groupKey),
        ...groups.flatMap((group) =>
          flattenTree(group.roots).map((node) => node.id),
        ),
      ]),
    );

  return (
    <Card p={0} radius="sm" withBorder>
      <Card.Section inheritPadding px="sm" py={6} withBorder>
        <Group gap="xs" justify="flex-end">
          <Button onClick={expandAll} size="compact-xs" variant="subtle">
            Expand all
          </Button>
          <Button
            onClick={() => setOpen(new Set())}
            size="compact-xs"
            variant="subtle"
          >
            Collapse all
          </Button>
        </Group>
      </Card.Section>

      <Box
        aria-label="Categories by department"
        className={classes.list}
        component="ul"
      >
        {groups.map((group) => (
          <DepartmentItem
            expansion={expansion}
            group={group}
            handlers={treeHandlers}
            key={groupKey(group)}
            onAddRoot={(departmentId) => {
              reveal(groupKey(group));
              onAddRoot(departmentId);
            }}
            productTypes={productTypes}
          />
        ))}
      </Box>
    </Card>
  );
}

function DepartmentItem({
  group,
  productTypes,
  handlers,
  expansion,
  onAddRoot,
}: DepartmentItemProps) {
  const { department, roots } = group;
  const key = groupKey(group);
  const name = department?.name ?? "Department missing";
  const isOpen = expansion.isOpen(key);

  return (
    <li className={classes.department}>
      <Box className={classes.row} data-depth={0}>
        <Box className={classes.main}>
          <TreeToggle onToggle={() => expansion.toggle(key)} open={isOpen}>
            <Text c={department ? undefined : "red"} className={classes.glyph}>
              {department ? (
                <SquaresFourIcon aria-hidden size={16} />
              ) : (
                <WarningIcon aria-hidden size={16} />
              )}
            </Text>
            <Text fw={600} size="sm" truncate>
              {name}
            </Text>
          </TreeToggle>
          <Badge color="gray" size="sm" tt="none" variant="light">
            {roots.length} {roots.length === 1 ? "category" : "categories"}
          </Badge>
          {department && !department.is_active ? (
            <Badge color="gray" size="xs" variant="outline">
              hidden
            </Badge>
          ) : null}
        </Box>

        {department ? (
          <Button
            leftSection={<PlusIcon aria-hidden size={12} />}
            onClick={() => onAddRoot(department.id)}
            size="compact-xs"
            variant="subtle"
          >
            Add category
          </Button>
        ) : null}
      </Box>

      {isOpen && roots.length === 0 ? (
        <Text c="dimmed" className={classes.empty} size="xs">
          No categories in this department yet.
        </Text>
      ) : null}

      {isOpen && roots.length > 0 ? (
        <ul className={classes.list}>
          {roots.map((root) => (
            <CategoryItem
              expansion={expansion}
              handlers={handlers}
              key={root.id}
              node={root}
              productTypes={productTypes}
              siblings={roots}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function CategoryItem({
  node,
  siblings,
  productTypes,
  handlers,
  expansion,
}: CategoryItemProps) {
  const hasChildren = node.children.length > 0;
  const isOpen = hasChildren && expansion.isOpen(node.id);

  return (
    <li>
      <Box className={classes.row} data-depth={node.depth}>
        <Box
          className={classes.main}
          data-inactive={!node.is_active || undefined}
        >
          <TreeToggle
            onToggle={() => expansion.toggle(node.id)}
            open={hasChildren ? isOpen : null}
          >
            <Box className={classes.glyph}>
              {isLeaf(node) ? (
                <CubeIcon aria-hidden size={14} />
              ) : (
                <FolderIcon aria-hidden size={14} />
              )}
            </Box>
            <Text size="sm" truncate>
              {node.name}
            </Text>
          </TreeToggle>
          {node.image_url ? (
            <Box flex="none">
              <AuthedImage
                alt={`${node.name} image`}
                size={IMAGE_SIZE}
                src={node.image_url}
                unavailableLabel=""
              />
            </Box>
          ) : null}
          <CategoryKind node={node} productTypes={productTypes} size="xs" />
          {!node.is_active ? (
            <Badge color="gray" size="xs" variant="outline">
              hidden
            </Badge>
          ) : null}
        </Box>

        <Text c="dimmed" className={classes.meta} size="xs" visibleFrom="sm">
          {categorySummary(node)}
        </Text>
        <CategoryActions handlers={handlers} node={node} siblings={siblings} />
      </Box>

      {isOpen ? (
        <ul className={classes.list}>
          {node.children.map((child) => (
            <CategoryItem
              expansion={expansion}
              handlers={handlers}
              key={child.id}
              node={child}
              productTypes={productTypes}
              siblings={node.children}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/**
 * The caret and label of a row. A row with something inside is a button; one
 * without is plain text with the caret's space kept, so names stay aligned.
 */
function TreeToggle({ open, onToggle, children }: TreeToggleProps) {
  if (open === null) {
    return (
      <Box className={classes.toggle}>
        <Box className={classes.caret} />
        {children}
      </Box>
    );
  }

  return (
    <UnstyledButton
      aria-expanded={open}
      className={classes.toggle}
      onClick={onToggle}
    >
      <Box className={classes.caret}>
        {open ? (
          <CaretDownIcon aria-hidden size={12} />
        ) : (
          <CaretRightIcon aria-hidden size={12} />
        )}
      </Box>
      {children}
    </UnstyledButton>
  );
}
