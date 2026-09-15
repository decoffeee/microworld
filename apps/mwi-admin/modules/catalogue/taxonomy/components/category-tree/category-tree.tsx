"use client";

import { useState } from "react";

import {
  Badge,
  Box,
  Group,
  Menu,
  Stack,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import {
  CaretDownIcon,
  CaretRightIcon,
  CubeIcon,
  DotsThreeVerticalIcon,
  FolderIcon,
  PlusIcon,
  TrashIcon,
  TreeStructureIcon,
} from "@peppermint/ui/icons";

import { isLeaf, MAX_CATEGORY_DEPTH } from "../../taxonomy.utils";
import classes from "./category-tree.module.css";
import type {
  CategoryTreeProps,
  CategoryTreeRowProps,
} from "./category-tree.types";

/** How far each level indents. One `md` of spacing reads as a level at a glance. */
const INDENT = 20;

/**
 * The category tree — the one screen in this module that is not a table.
 *
 * ## Why a tree and not a `DataTableShell`
 *
 * `GET /inventory/categories/` returns **the full tree, flat**, and the shape
 * the operator needs is the hierarchy. A table of 40 rows with a `parent` UUID
 * column is technically the same data and unusable: the question this screen
 * answers — *where can a product actually live?* — is about position, and a flat
 * list has none.
 *
 * ## The one thing this screen exists to make obvious
 *
 * **A structural category cannot hold products, and nothing else says so.**
 *
 * §4: *"`product_type` null on structural parents — only categories with a
 * `product_type` ('leaves') can hold products."* There is no warning later: the
 * product form simply will not offer the category, and
 * `INVENTORY_PRODUCT_CATEGORY_INVALID` is the only thing that would ever
 * mention it — by which point somebody has built a category tree that cannot
 * receive stock.
 *
 * So the distinction is the loudest thing on each row:
 *
 * - a **leaf** carries its bound type as a filled `CubeIcon` badge — *"holds
 *   Laptop"*;
 * - a **structural** node carries a quiet `FolderIcon` and the word *"folder"*.
 *
 * Two different glyphs, two different words, two different weights. Not a
 * colour — `design-system.md` has two colour jobs and neither is "category
 * kind", and colour alone would fail the operator this matters most to.
 *
 * ## Depth
 *
 * The API caps the tree at three levels. A node already at 3 has **no "Add
 * inside" action at all** rather than an action that 400s — the constraint is
 * expressed by the absent control, which is the same rule the superadmin deletes
 * follow.
 *
 * ## Drag to reorder
 *
 * Native HTML5 drag-and-drop, not a library. The tree is small, the gesture is
 * one-dimensional, and the two drop intents — *before this row* and *inside this
 * row* — are distinguishable from the pointer's position within the row. A
 * drag-and-drop library would be a dependency for an interaction that is forty
 * lines.
 *
 * Every drop writes **`parent` and `display_order` only**, through
 * `reorderCategory` — never the whole form shape, which would carry a stale
 * `product_type` from a row nobody opened and silently change a category's type.
 *
 * ### Output contract
 *
 * Empty is the caller's — this component renders nothing for an empty array and
 * the tab says what to do. Loading and request-failed are the caller's too.
 * Permission-denied is the absent delete action. Read-only and conflicting-edits
 * are N/A: a drop is a `PATCH` and the tree refetches after it.
 */
export function CategoryTree({
  nodes,
  departments,
  productTypes,
  ...rowProps
}: CategoryTreeProps) {
  // Grouped by department at the root, because a category's department is
  // inherited down and immutable relative to its parent — so the department is
  // a property of a whole branch, not of each row, and repeating it per row
  // would be noise.
  const byDepartment = departments
    .map((department) => ({
      department,
      roots: nodes.filter((node) => node.department === department.id),
    }))
    .filter((group) => group.roots.length > 0);

  // A department that no longer exists, or one the list did not return. Shown
  // rather than dropped — an unreachable category is one nobody can fix.
  const orphans = nodes.filter(
    (node) =>
      !departments.some((department) => department.id === node.department),
  );

  return (
    <Stack gap="lg">
      {byDepartment.map(({ department, roots }) => (
        <Stack gap={2} key={department.id}>
          <Group gap="xs" justify="space-between">
            <Text c="dimmed" fw={600} size="xs" tt="uppercase">
              {department.name}
              {!department.is_active ? " · hidden" : ""}
            </Text>
          </Group>

          {roots.map((node) => (
            <CategoryTreeRow
              isRoot
              key={node.id}
              node={node}
              productTypes={productTypes}
              {...rowProps}
            />
          ))}
        </Stack>
      ))}

      {orphans.length > 0 ? (
        <Stack gap={2}>
          <Text c="red" fw={600} size="xs" tt="uppercase">
            Department missing
          </Text>
          {orphans.map((node) => (
            <CategoryTreeRow
              isRoot
              key={node.id}
              node={node}
              productTypes={productTypes}
              {...rowProps}
            />
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
}

/** One node and its subtree. */
function CategoryTreeRow({
  node,
  isRoot,
  productTypes,
  canDelete,
  onAddChild,
  onDelete,
  onEdit,
  onMove,
}: CategoryTreeRowProps) {
  const [open, setOpen] = useState(true);
  const [dropIntent, setDropIntent] = useState<"before" | "inside" | null>(
    null,
  );
  const [dragging, setDragging] = useState(false);

  const hasChildren = node.children.length > 0;
  const leaf = isLeaf(node);
  const boundType = productTypes.find((type) => type.id === node.product_type);
  // At the ceiling there is no "add inside" — the constraint is the absent
  // control, not a refusal after the fact.
  const canNest = node.depth < MAX_CATEGORY_DEPTH;

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const draggedId = event.dataTransfer.getData("text/plain");
    setDropIntent(null);
    if (!draggedId || draggedId === node.id) return;

    if (dropIntent === "inside" && canNest) {
      onMove({ id: draggedId, parent: node.id, display_order: 0 });
    } else {
      onMove({
        id: draggedId,
        parent: node.parent,
        display_order: node.display_order,
      });
    }
  };

  return (
    <Box>
      <Box
        className={[
          classes.row,
          !isRoot ? classes.nested : "",
          !node.is_active ? classes.inactive : "",
          dragging ? classes.dragging : "",
          dropIntent === "before" ? classes.dropBefore : "",
          dropIntent === "inside" ? classes.dropInside : "",
        ]
          .filter(Boolean)
          .join(" ")}
        draggable
        onDragEnd={() => {
          setDragging(false);
          setDropIntent(null);
        }}
        onDragLeave={() => setDropIntent(null)}
        onDragOver={(event) => {
          event.preventDefault();
          event.stopPropagation();
          // The intent comes from where in the row the pointer is: the top
          // third reorders, the rest nests. One gesture, two outcomes, and the
          // highlight says which before the drop.
          const box = event.currentTarget.getBoundingClientRect();
          const nearTop = event.clientY - box.top < box.height / 3;
          setDropIntent(nearTop || !canNest ? "before" : "inside");
        }}
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", node.id);
          event.dataTransfer.effectAllowed = "move";
          setDragging(true);
        }}
        onDrop={handleDrop}
        style={{ marginLeft: isRoot ? 0 : INDENT }}
      >
        {/* The twisty. A fixed-width slot even when there are no children, so
            names stay aligned down a column rather than stepping in and out. */}
        <Box w={16}>
          {hasChildren ? (
            <UnstyledButton
              aria-expanded={open}
              aria-label={open ? "Collapse" : "Expand"}
              onClick={() => setOpen((value) => !value)}
              style={{ display: "flex" }}
            >
              {open ? (
                <CaretDownIcon aria-hidden size={12} />
              ) : (
                <CaretRightIcon aria-hidden size={12} />
              )}
            </UnstyledButton>
          ) : null}
        </Box>

        <UnstyledButton
          onClick={() => onEdit(node)}
          style={{ flex: 1, minWidth: 0, textAlign: "left" }}
        >
          <Group gap="xs" wrap="nowrap">
            <Box c="dimmed" style={{ lineHeight: 0 }}>
              {leaf ? (
                <CubeIcon aria-hidden size={13} />
              ) : (
                <FolderIcon aria-hidden size={13} />
              )}
            </Box>

            <Text fz="xs" truncate>
              {node.name}
            </Text>

            {/* The most consequential thing on the row. A word and a glyph, not
                a colour — `design-system.md` has two colour jobs and neither is
                "category kind". */}
            {leaf ? (
              <Badge color="ink" size="xs" variant="light">
                holds {boundType?.name ?? "a type"}
              </Badge>
            ) : (
              <Badge color="gray" size="xs" variant="outline">
                folder
              </Badge>
            )}

            {!node.is_active ? (
              <Badge color="gray" size="xs" variant="outline">
                hidden
              </Badge>
            ) : null}
          </Group>
        </UnstyledButton>

        <Menu position="bottom-end" shadow="sm" withinPortal>
          <Menu.Target>
            <UnstyledButton aria-label={`Actions for ${node.name}`}>
              <DotsThreeVerticalIcon aria-hidden size={14} />
            </UnstyledButton>
          </Menu.Target>

          <Menu.Dropdown>
            <Menu.Item
              leftSection={<TreeStructureIcon size={14} />}
              onClick={() => onEdit(node)}
            >
              Edit
            </Menu.Item>

            {/* Absent at depth 3 rather than present and refused. */}
            {canNest ? (
              <Menu.Item
                leftSection={<PlusIcon size={14} />}
                onClick={() => onAddChild(node)}
              >
                Add a category inside
              </Menu.Item>
            ) : null}

            {/* Hidden for an admin — every taxonomy delete is superadmin-only,
                and §3 asks that the control not be shown at all. */}
            {canDelete ? (
              <>
                <Menu.Divider />
                <Menu.Item
                  color="red"
                  leftSection={<TrashIcon size={14} />}
                  onClick={() => onDelete(node)}
                >
                  Delete
                </Menu.Item>
              </>
            ) : null}
          </Menu.Dropdown>
        </Menu>
      </Box>

      {open && hasChildren ? (
        <Stack gap={2} style={{ marginLeft: isRoot ? 0 : INDENT }}>
          {node.children.map((child) => (
            <CategoryTreeRow
              canDelete={canDelete}
              isRoot={false}
              key={child.id}
              node={child}
              onAddChild={onAddChild}
              onDelete={onDelete}
              onEdit={onEdit}
              onMove={onMove}
              productTypes={productTypes}
            />
          ))}
        </Stack>
      ) : null}
    </Box>
  );
}
