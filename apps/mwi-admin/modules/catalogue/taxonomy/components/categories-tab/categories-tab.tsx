"use client";

import { useState } from "react";

import {
  Alert,
  Button,
  Group,
  Loader,
  Modal,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { InfoIcon, PlusIcon, WarningIcon } from "@peppermint/ui/icons";

import { useCanUse } from "@/lib/superadmin";

import { IN_USE_BLOCKERS, taxonomyErrorCode } from "../../taxonomy.constants";
import {
  useCategoryTree,
  useCreateCategory,
  useDeleteCategory,
  useDepartments,
  useProductTypes,
  useReorderCategory,
  useUpdateCategory,
} from "../../taxonomy.hooks";
import type { CategoryFormValues, CategoryNode } from "../../taxonomy.types";
import { CategoryForm } from "../category-form";
import { CategoryTree } from "../category-tree";
import { openDeleteBlockedDialog } from "../delete-blocked-dialog";

/**
 * The categories tab — the tree, its form, and the delete that usually cannot
 * happen.
 *
 * ## Three queries, one screen
 *
 * The tree needs categories, **departments** (root rows are grouped by them,
 * and the department is inherited down a branch) and **product types** (a leaf's
 * badge names its bound type). All three are unpaginated, so all three are
 * fetched whole and none of them pages.
 *
 * The tab renders once all three have arrived rather than progressively: a tree
 * whose badges say *"holds a type"* until the types land, and whose rows are
 * ungrouped until the departments do, reads as a screen that is broken and then
 * fixes itself.
 *
 * ## The delete is superadmin-only *and* almost always refused
 *
 * Two independent gates, and both matter. `useCanUse` hides the action from an
 * admin entirely; and for the owner, `INVENTORY_CATEGORY_IN_USE` (409) fires
 * while **children or products** reference it — which is true of every category
 * that is doing anything.
 *
 * So the realistic path is the blocking dialogue, not the success. It names what
 * still references the row, because the fix is elsewhere and a toast would fade
 * before the operator worked out where.
 *
 * ### Output contract
 *
 * Loading is three skeleton rows shaped like tree rows. **Empty** is an
 * orienting state with the create action in it — a fresh shop starts here, and a
 * blank panel would be the first thing a new operator saw. Request-failed is
 * inline with a retry. Pending-mutation is the modal's submit, and a reorder is
 * silent on success because the tree already moved. Permission-denied is the
 * absent delete action.
 */
export function CategoriesTab() {
  const { tree, flat } = useCategoryTree();
  const departments = useDepartments();
  const productTypes = useProductTypes();

  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const reorder = useReorderCategory();
  const remove = useDeleteCategory();
  const canDelete = useCanUse("inventory.category.delete");

  const [editing, setEditing] = useState<CategoryNode | null>(null);
  const [creatingUnder, setCreatingUnder] = useState<
    CategoryNode | null | undefined
  >(undefined);

  const modalOpen = editing !== null || creatingUnder !== undefined;
  const closeModal = () => {
    setEditing(null);
    setCreatingUnder(undefined);
  };

  const pending =
    flat.isPending || departments.isPending || productTypes.isPending;
  const failed = flat.isError || departments.isError || productTypes.isError;

  if (pending) {
    return (
      <Stack gap="xs">
        {[0, 1, 2, 3].map((row) => (
          <Skeleton height={26} key={row} radius="sm" />
        ))}
      </Stack>
    );
  }

  if (failed) {
    return (
      <Stack align="flex-start" gap="xs">
        <Text size="sm">The category tree could not be loaded.</Text>
        <Button
          onClick={() => {
            void flat.refetch();
            void departments.refetch();
            void productTypes.refetch();
          }}
          size="xs"
          variant="default"
        >
          Try again
        </Button>
      </Stack>
    );
  }

  const handleSubmit = (values: CategoryFormValues) => {
    if (editing) {
      updateCategory.mutate(
        { id: editing.id, values },
        { onSuccess: closeModal },
      );
    } else {
      createCategory.mutate(values, { onSuccess: closeModal });
    }
  };

  const handleDelete = (node: CategoryNode) => {
    remove.mutate(node.id, {
      onError: (error) => {
        if (taxonomyErrorCode(error) === "INVENTORY_CATEGORY_IN_USE") {
          openDeleteBlockedDialog({
            resource: "Category",
            name: node.name,
            blocker:
              IN_USE_BLOCKERS.INVENTORY_CATEGORY_IN_USE ?? "it is in use",
          });
        }
      },
    });
  };

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Text c="dimmed" size="xs">
          Drag a category onto another to nest it, or onto the top edge of a row
          to reorder. Three levels deep at most.
        </Text>

        <Button
          leftSection={<PlusIcon size={14} />}
          onClick={() => setCreatingUnder(null)}
          size="xs"
        >
          New category
        </Button>
      </Group>

      {departments.data?.length === 0 ? (
        // Not an empty tree — an empty *prerequisite*. A category needs a
        // department, so pointing at the tree's own create button would be a
        // dead end.
        <Alert
          color="ink"
          icon={<InfoIcon size={16} />}
          p="sm"
          radius="sm"
          variant="light"
        >
          <Text inherit>
            Create a department first. Every category sits inside one.
          </Text>
        </Alert>
      ) : tree.length === 0 ? (
        <Alert
          color="ink"
          icon={<InfoIcon size={16} />}
          p="sm"
          radius="sm"
          variant="light"
        >
          <Stack gap="xs">
            <Text inherit>
              No categories yet. Start with the broad ones — Computers, Phones —
              then add the specific ones inside them.
            </Text>
            <Text inherit c="dimmed">
              A category can only hold products once you give it a product type.
            </Text>
          </Stack>
        </Alert>
      ) : (
        <CategoryTree
          canDelete={canDelete}
          departments={departments.data ?? []}
          nodes={tree}
          onAddChild={(parent) => setCreatingUnder(parent)}
          onDelete={handleDelete}
          onEdit={(node) => setEditing(node)}
          onMove={(input) => reorder.mutate(input)}
          productTypes={productTypes.data ?? []}
        />
      )}

      {reorder.isPending ? (
        <Group gap="xs">
          <Loader size="xs" type="dots" />
          <Text c="dimmed" size="xs">
            Saving the new order…
          </Text>
        </Group>
      ) : null}

      <Modal
        onClose={closeModal}
        opened={modalOpen}
        size="lg"
        title={editing ? "Edit category" : "New category"}
      >
        {modalOpen ? (
          <CategoryForm
            category={editing ?? undefined}
            defaultParent={creatingUnder ?? null}
            departments={departments.data ?? []}
            isLoading={createCategory.isPending || updateCategory.isPending}
            onSubmit={handleSubmit}
            productTypes={productTypes.data ?? []}
            tree={tree}
            // Fixture-era stand-in for "has products". Phase 4 replaces it with
            // a real count; until then the lock is reachable on the one
            // category the fixture marks as referenced, so the 400's branch is
            // exercised rather than theoretical.
            typeLocked={Boolean(editing && editing.slug === "laptops")}
          />
        ) : null}
      </Modal>

      {remove.isError &&
      taxonomyErrorCode(remove.error) !== "INVENTORY_CATEGORY_IN_USE" ? (
        <Alert
          color="red"
          icon={<WarningIcon size={16} />}
          p="xs"
          radius="sm"
          variant="light"
        >
          <Text inherit>That category could not be deleted.</Text>
        </Alert>
      ) : null}
    </Stack>
  );
}
