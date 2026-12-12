"use client";

import { useState } from "react";

import {
  Alert,
  Button,
  Card,
  Group,
  Loader,
  Modal,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import {
  CubeIcon,
  FolderIcon,
  InfoIcon,
  PlusIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import type { MoveDirection } from "@/lib/positions";
import { useCanUse } from "@/lib/superadmin";

import { IN_USE_BLOCKERS, taxonomyErrorCode } from "../../taxonomy.constants";
import {
  useCategoryTree,
  useCreateCategory,
  useDeleteCategory,
  useDepartments,
  useMoveCategory,
  useProductTypes,
  useUpdateCategory,
} from "../../taxonomy.hooks";
import type {
  CategoryFormValues,
  CategoryNode,
  Department,
} from "../../taxonomy.types";
import { flattenTree, isLeaf } from "../../taxonomy.utils";
import type { CategoryHandlers } from "../category-actions";
import { CategoryForm } from "../category-form";
import { CategoryShelf } from "../category-shelf";
import { openDeleteBlockedDialog } from "../delete-blocked-dialog";
import { openConfirmTaxonomyDelete } from "../../taxonomy.modals";
import type {
  CategoriesFailedProps,
  CategoryCreateTarget,
  NoticeAlertProps,
  SummaryCardProps,
} from "./categories-tab.types";

/**
 * The categories tab: a summary card, then one card per department holding
 * that department's categories.
 *
 * ## Shape
 *
 * - **Summary card**: how many categories there are, how many can hold
 *   products, how many are folders, and the main "New category" action. The
 *   legend repeats the two kind glyphs, because the leaf/folder distinction
 *   is the one this screen exists for (AI.md, risk 1).
 * - **Department shelves**: each department is a bordered card with a
 *   carousel of its top-level categories. "Show inside" opens that
 *   category's branch under the carousel, with level-2 categories as cards
 *   and level-3 ones as rows. Only one branch is open across the whole tab.
 *
 * ## Three queries, one screen
 *
 * Categories, **departments** (the shelves) and **product types** (the
 * "holds …" badges) are all unpaginated and fetched whole. The tab renders
 * once all three have arrived, because a half-labelled tree reads as broken.
 *
 * ## Moving
 *
 * A category moves one place at a time among its siblings, from its menu.
 * Moving it under a different parent is done by editing it and changing
 * *Inside*. That form already offers only the parents that are legal
 * (risk 9).
 *
 * ## The delete is superadmin-only *and* almost always refused
 *
 * `useCanUse` removes the action for an admin. For the owner,
 * `INVENTORY_CATEGORY_IN_USE` (409) fires while children or products still
 * reference the category, so the realistic outcome is the blocking dialog,
 * which names what to detach first.
 *
 * ### Output contract
 *
 * Loading is skeletons shaped like a department card. A missing department
 * list and an empty tree each get their own orienting alert. Request-failed
 * is inline with a retry. Pending-mutation is the modal's submit, and a move
 * disables every move control until it lands. Permission-denied is the
 * absent delete action.
 */
export function CategoriesTab() {
  const { tree, flat } = useCategoryTree();
  const departments = useDepartments();
  const productTypes = useProductTypes();

  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const move = useMoveCategory();
  const remove = useDeleteCategory();
  const canDelete = useCanUse("inventory.category.delete");

  const [editing, setEditing] = useState<CategoryNode | null>(null);
  const [creating, setCreating] = useState<CategoryCreateTarget | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const modalOpen = editing !== null || creating !== null;
  const closeModal = () => {
    setEditing(null);
    setCreating(null);
  };

  if (flat.isPending || departments.isPending || productTypes.isPending) {
    return <CategoriesSkeleton />;
  }

  if (flat.isError || departments.isError || productTypes.isError) {
    return (
      <CategoriesFailed
        onRetry={() => {
          void flat.refetch();
          void departments.refetch();
          void productTypes.refetch();
        }}
      />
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

  const handleDelete = (node: CategoryNode) =>
    openConfirmTaxonomyDelete({
      resource: "Category",
      name: node.name,
      onConfirm: () => deleteCategory(node),
    });

  const deleteCategory = (node: CategoryNode) => {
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

  const handlers: CategoryHandlers = {
    onEdit: (node) => setEditing(node),
    onAddChild: (parent) => setCreating({ parent, department: null }),
    onDelete: handleDelete,
    onMove: (siblings: CategoryNode[], node, direction: MoveDirection) =>
      move.mutate({ siblings, id: node.id, direction }),
    canDelete,
    movePending: move.isPending,
  };

  const departmentList = departments.data ?? [];

  return (
    <Stack gap="md">
      <SummaryCard
        movePending={move.isPending}
        nodes={tree}
        onCreate={() => setCreating({ parent: null, department: null })}
      />

      {departmentList.length === 0 ? (
        // An empty *prerequisite*, not an empty tree. Every category needs a
        // department, so the tree's own create action would be a dead end.
        <NoticeAlert>
          Create a department first. Every category sits inside one.
        </NoticeAlert>
      ) : null}

      {departmentList.length > 0 && tree.length === 0 ? (
        <NoticeAlert>
          No categories yet. Start with the broad ones, like Computers or
          Phones, then add the specific ones inside them. A category can only
          hold products once you give it a product type.
        </NoticeAlert>
      ) : null}

      {shelvesFor(departmentList, tree).map(({ department, roots }) => (
        <CategoryShelf
          department={department}
          handlers={handlers}
          key={department?.id ?? "missing"}
          onAddRoot={(departmentId) =>
            setCreating({ parent: null, department: departmentId })
          }
          onToggleOpen={(node) =>
            setOpenId((current) => (current === node.id ? null : node.id))
          }
          openId={openId}
          productTypes={productTypes.data ?? []}
          roots={roots}
        />
      ))}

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

      <Modal
        onClose={closeModal}
        opened={modalOpen}
        size="lg"
        title={editing ? "Edit category" : "New category"}
      >
        {modalOpen ? (
          <CategoryForm
            category={editing ?? undefined}
            defaultDepartment={creating?.department ?? null}
            defaultParent={creating?.parent ?? null}
            departments={departmentList}
            isLoading={createCategory.isPending || updateCategory.isPending}
            onSubmit={handleSubmit}
            productTypes={productTypes.data ?? []}
            tree={tree}
            // `product_count` says in advance what
            // `INVENTORY_CATEGORY_TYPE_LOCKED` would say after the save.
            typeLocked={Boolean(editing && editing.product_count > 0)}
          />
        ) : null}
      </Modal>
    </Stack>
  );
}

/**
 * One shelf per department, in the department's own order, including the
 * empty ones, because an empty shelf is where its first category is created.
 * Categories whose department is missing get a shelf of their own at the
 * end. A category nobody can see is one nobody can fix.
 */
function shelvesFor(departments: Department[], tree: CategoryNode[]) {
  const ordered = [...departments].sort(
    (a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name),
  );
  const shelves: { department: Department | null; roots: CategoryNode[] }[] =
    ordered.map((department) => ({
      department,
      roots: tree.filter((node) => node.department === department.id),
    }));

  const known = new Set(departments.map((department) => department.id));
  const orphans = tree.filter((node) => !known.has(node.department));
  if (orphans.length > 0) shelves.push({ department: null, roots: orphans });

  return shelves;
}

function SummaryCard({ nodes, movePending, onCreate }: SummaryCardProps) {
  const all = flattenTree(nodes);
  const leaves = all.filter(isLeaf).length;
  const hidden = all.filter((node) => !node.is_active).length;

  const stats = [
    { label: "Categories", value: all.length },
    { label: "Hold products", value: leaves },
    { label: "Folders", value: all.length - leaves },
    { label: "Hidden", value: hidden },
  ];

  return (
    <Card p="md" radius="sm" withBorder>
      <Group align="flex-start" justify="space-between" gap="md">
        <Stack gap="sm">
          <SimpleGrid
            cols={{ base: 2, sm: 4 }}
            spacing="xl"
            verticalSpacing="xs"
          >
            {stats.map((stat) => (
              <Stack gap={0} key={stat.label}>
                <Text c="dimmed" size="xs">
                  {stat.label}
                </Text>
                <Text
                  fw={600}
                  size="lg"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {stat.value}
                </Text>
              </Stack>
            ))}
          </SimpleGrid>

          <Group c="dimmed" gap="md">
            <Group gap={4} wrap="nowrap">
              <CubeIcon aria-hidden size={14} />
              <Text size="xs">Holds products of its type</Text>
            </Group>
            <Group gap={4} wrap="nowrap">
              <FolderIcon aria-hidden size={14} />
              <Text size="xs">
                Folder: groups categories, cannot hold products
              </Text>
            </Group>
          </Group>
        </Stack>

        <Group gap="sm">
          {movePending ? (
            <Group gap={6} wrap="nowrap">
              <Loader size="xs" type="dots" />
              <Text c="dimmed" size="xs">
                Saving the new order…
              </Text>
            </Group>
          ) : null}
          <Button
            leftSection={<PlusIcon aria-hidden size={14} />}
            onClick={onCreate}
            size="sm"
          >
            New category
          </Button>
        </Group>
      </Group>
    </Card>
  );
}

function NoticeAlert({ children }: NoticeAlertProps) {
  return (
    <Alert
      color="ink"
      icon={<InfoIcon size={16} />}
      p="sm"
      radius="sm"
      variant="light"
    >
      <Text inherit>{children}</Text>
    </Alert>
  );
}

function CategoriesSkeleton() {
  return (
    <Stack aria-busy gap="md" role="status">
      <Skeleton height={96} radius="sm" />
      <Card p="md" radius="sm" withBorder>
        <Stack gap="md">
          <Skeleton height={20} radius="sm" width={200} />
          <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing="md">
            {[0, 1, 2].map((slot) => (
              <Skeleton height={240} key={slot} radius="sm" />
            ))}
          </SimpleGrid>
        </Stack>
      </Card>
    </Stack>
  );
}

function CategoriesFailed({ onRetry }: CategoriesFailedProps) {
  return (
    <Card p="md" radius="sm" withBorder>
      <Stack align="flex-start" gap="xs">
        <Text size="sm">The categories could not be loaded.</Text>
        <Button onClick={onRetry} size="xs" variant="default">
          Try again
        </Button>
      </Stack>
    </Card>
  );
}
