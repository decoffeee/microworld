"use client";

import { useState } from "react";

import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Card,
  Grid,
  Group,
  Skeleton,
  Stack,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import {
  CubeIcon,
  InfoIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from "@peppermint/ui/icons";

import { useCanUse } from "@/lib/superadmin";

import {
  createProductType,
  removeProductType,
  updateProductType,
} from "../../taxonomy.api";
import { IN_USE_BLOCKERS, taxonomyErrorCode } from "../../taxonomy.constants";
import { useProductTypes } from "../../taxonomy.hooks";
import type { ProductType } from "../../taxonomy.types";
import { AttributePanel } from "../attribute-panel";
import { openDeleteBlockedDialog } from "../delete-blocked-dialog";
import { openConfirmTaxonomyDelete } from "../../taxonomy.modals";
import { ProductTypeModal } from "./product-type-modal";

/**
 * Product types, and the attributes that hang off the one you pick.
 *
 * ## The master-detail, and what it is for
 *
 * A list of types on the left; the selected type's attributes and their values
 * on the right. The chain is `ProductType → Attribute → AttributeValue`, three
 * levels, and this puts all three on one screen.
 *
 * The alternative — two sibling tabs behind two selectors — was rejected because
 * of a single decision: **axis versus facet**. It is made relative to a type's
 * *other* attributes (RAM and storage are axes because a laptop is sold in those
 * combinations; panel type is a fact about the model), so seeing the whole set at
 * once is what makes it obvious. One row at a time behind a selector, it is a
 * guess — and a wrong guess is only discoverable on the storefront.
 *
 * ## The master is cards, not a table
 *
 * A product type is two fields. A `ModalTableShell` here would give paging,
 * sorting, column visibility and CSV export to a list of four rows that exists
 * to be *selected from* — and selection is not something that shell's row
 * actions express. `.claude/DESIGN.md` §1.2: proximity groups without chrome.
 *
 * ## The first type is selected automatically
 *
 * The right half is the point of the screen, and an empty panel beside a
 * populated list asks the operator to do something before anything happens. The
 * selection survives a refetch and falls back when the selected type is deleted.
 *
 * ### Output contract
 *
 * Loading is skeleton cards. **Empty** orients — a shop with no types cannot
 * have a category that holds products, so the copy names that consequence rather
 * than saying "nothing here". Request-failed is inline with a retry.
 * Permission-denied is the absent delete. Pending-mutation is the modal's
 * submit.
 */
export function TypesTab() {
  const types = useProductTypes();
  const canDelete = useCanUse("inventory.product_type.delete");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<ProductType | null>(null);
  const [creating, setCreating] = useState(false);

  const rows = types.data ?? [];
  /**
   * The selected type, **derived rather than synced**.
   *
   * `selectedId` holds only what the operator clicked. Everything else falls out
   * of the `?? rows[0]` — the first paint has no selection, and a delete that
   * removes the selected type leaves `find` returning `undefined`, so both land
   * on the first row without an effect.
   *
   * An effect that wrote the resolved id back into state would be a second
   * source of truth for one value, and it is the pattern the lint rule about
   * cascading renders exists to catch. There is nothing to synchronise: the
   * derivation *is* the state.
   */
  const selected = rows.find((type) => type.id === selectedId) ?? rows[0];

  const handleDelete = (type: ProductType) =>
    openConfirmTaxonomyDelete({
      resource: "Product type",
      name: type.name,
      onConfirm: () => void deleteType(type),
    });

  const deleteType = async (type: ProductType) => {
    try {
      await removeProductType(type.id);
      await types.refetch();
    } catch (error) {
      if (taxonomyErrorCode(error) === "INVENTORY_PRODUCT_TYPE_IN_USE") {
        openDeleteBlockedDialog({
          resource: "Product type",
          name: type.name,
          blocker:
            IN_USE_BLOCKERS.INVENTORY_PRODUCT_TYPE_IN_USE ?? "it is in use",
        });
      }
    }
  };

  if (types.isPending) {
    return (
      <Grid gap="md">
        <Grid.Col span={{ base: 12, sm: 4 }}>
          <Stack gap="xs">
            {[0, 1, 2].map((row) => (
              <Skeleton height={44} key={row} radius="sm" />
            ))}
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 8 }}>
          <Skeleton height={160} radius="sm" />
        </Grid.Col>
      </Grid>
    );
  }

  if (types.isError) {
    return (
      <Stack align="flex-start" gap="xs">
        <Text size="sm">Product types could not be loaded.</Text>
        <Button
          onClick={() => void types.refetch()}
          size="xs"
          variant="default"
        >
          Try again
        </Button>
      </Stack>
    );
  }

  return (
    <>
      <Grid gap="md">
        <Grid.Col span={{ base: 12, sm: 4 }}>
          <Stack gap="xs">
            <Group justify="space-between">
              <Text c="dimmed" fw={600} size="xs" tt="uppercase">
                Types
              </Text>
              <Button
                leftSection={<PlusIcon size={13} />}
                onClick={() => setCreating(true)}
                size="compact-xs"
                variant="default"
              >
                New
              </Button>
            </Group>

            {rows.length === 0 ? (
              <Alert
                color="ink"
                icon={<InfoIcon size={16} />}
                p="sm"
                radius="sm"
                variant="light"
              >
                <Stack gap={4}>
                  <Text inherit>
                    No product types yet. A type is what a thing <em>is</em> — a
                    laptop, a phone, a monitor.
                  </Text>
                  <Text c="dimmed" inherit>
                    Until one exists, no category can hold products.
                  </Text>
                </Stack>
              </Alert>
            ) : (
              <Stack gap={4}>
                {rows.map((type) => {
                  const active = selected?.id === type.id;
                  return (
                    <Card
                      key={type.id}
                      p="xs"
                      radius="sm"
                      withBorder
                      // The selected card is marked by its border, not a fill:
                      // a filled selection in a monochrome palette competes
                      // with the badges on the right half.
                      style={{
                        borderColor: active
                          ? "var(--mantine-primary-color-filled)"
                          : undefined,
                      }}
                    >
                      <Group gap="xs" wrap="nowrap">
                        <UnstyledButton
                          onClick={() => setSelectedId(type.id)}
                          style={{ flex: 1, minWidth: 0, textAlign: "left" }}
                        >
                          <Group gap="xs" wrap="nowrap">
                            <Box c="dimmed" style={{ lineHeight: 0 }}>
                              <CubeIcon aria-hidden size={13} />
                            </Box>
                            <Stack gap={0} style={{ minWidth: 0 }}>
                              <Text fw={active ? 600 : 400} fz="xs" truncate>
                                {type.name}
                              </Text>
                              {type.description ? (
                                <Text c="dimmed" fz={10} truncate>
                                  {type.description}
                                </Text>
                              ) : null}
                            </Stack>
                          </Group>
                        </UnstyledButton>

                        <ActionIcon
                          aria-label={`Edit ${type.name}`}
                          onClick={() => setEditing(type)}
                          size="sm"
                          variant="subtle"
                        >
                          <PencilSimpleIcon size={13} />
                        </ActionIcon>

                        {canDelete ? (
                          <ActionIcon
                            aria-label={`Delete ${type.name}`}
                            color="red"
                            onClick={() => handleDelete(type)}
                            size="sm"
                            variant="subtle"
                          >
                            <TrashIcon size={13} />
                          </ActionIcon>
                        ) : null}
                      </Group>
                    </Card>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, sm: 8 }}>
          {selected ? (
            <Card p="sm" radius="sm" withBorder>
              <AttributePanel productType={selected} />
            </Card>
          ) : null}
        </Grid.Col>
      </Grid>

      <ProductTypeModal
        onClose={() => {
          setEditing(null);
          setCreating(false);
        }}
        onSaved={() => void types.refetch()}
        opened={editing !== null || creating}
        onCreate={createProductType}
        onUpdate={updateProductType}
        productType={editing ?? undefined}
      />
    </>
  );
}
