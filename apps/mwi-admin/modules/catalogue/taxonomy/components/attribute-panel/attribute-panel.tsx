"use client";

import { useState } from "react";

import {
  ActionIcon,
  Alert,
  Badge,
  Box,
  Button,
  Collapse,
  Group,
  Modal,
  Skeleton,
  Stack,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import {
  CaretDownIcon,
  CaretRightIcon,
  InfoIcon,
  PencilSimpleIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  TrashIcon,
} from "@peppermint/ui/icons";

import { useCanUse } from "@/lib/superadmin";

import {
  AXIS_EXPLAINER,
  FILTERABLE_EXPLAINER,
  IN_USE_BLOCKERS,
  taxonomyErrorCode,
  VALUE_TYPE_LABELS,
} from "../../taxonomy.constants";
import {
  useAttributes,
  useCreateAttribute,
  useAttributeValues,
  useDeleteAttribute,
  useUpdateAttribute,
} from "../../taxonomy.hooks";
import type { Attribute, AttributeFormValues } from "../../taxonomy.types";
import { AttributeForm } from "../attribute-form";
import { AttributeValueList } from "../attribute-value-list";
import { openDeleteBlockedDialog } from "../delete-blocked-dialog";
import { openConfirmTaxonomyDelete } from "../../taxonomy.modals";
import type {
  AttributePanelProps,
  AttributeRowProps,
} from "./attribute-panel.types";

/**
 * One product type's attributes, and their values, inline.
 *
 * ## This is what the master-detail buys
 *
 * The confirmed alternative was two sibling tabs — *Attributes* behind a
 * product-type selector, *Attribute values* behind an attribute selector. The
 * chain is three levels deep (`ProductType → Attribute → AttributeValue`), and
 * that shape makes the operator set two selectors before seeing anything and
 * then hold the whole picture in their head.
 *
 * The reason it matters is one decision: **axis versus facet**.
 * `is_variant_axis` decides what the storefront's variant picker can pick with;
 * `is_filterable` decides what its filters filter by. They are independent, both
 * are plausible for most attributes, and **getting either wrong is only
 * discoverable on the storefront** — nothing in the admin ever complains.
 *
 * That decision is made *relative to the type's other attributes*: RAM and
 * storage are axes because a laptop is sold in those combinations; panel type is
 * a fact about the model, so it is a facet. Seeing all five at once is what makes
 * that obvious. Behind a selector, one row at a time, it is a guess.
 *
 * ## Values are an accordion, not a nested modal
 *
 * `.claude/DESIGN.md` Part 5F: **no nested modals, ever** — *"handle child data
 * inline (cards, inline forms, accordion)"*. So an attribute expands in place.
 * That also keeps the count visible without opening anything, which is the thing
 * an operator actually scans for: an axis with no values cannot be used.
 *
 * ### Output contract
 *
 * Loading is skeleton rows. **Empty is an orienting state naming the axis/facet
 * split**, because a type with no attributes is where every new type starts and
 * it is the moment the explanation is worth reading. Request-failed is inline
 * with a retry. Permission-denied is the absent delete. Pending-mutation is the
 * modal's submit.
 */
export function AttributePanel({ productType }: AttributePanelProps) {
  const attributes = useAttributes(productType.id);
  const createAttribute = useCreateAttribute();
  const updateAttribute = useUpdateAttribute();
  const remove = useDeleteAttribute();
  const canDelete = useCanUse("inventory.attribute.delete");

  const [editing, setEditing] = useState<Attribute | null>(null);
  const [creating, setCreating] = useState(false);
  const modalOpen = editing !== null || creating;

  // The two locks come from the attribute's values: `value_type` fixes once
  // any value exists, `product_type` / `is_variant_axis` once any is in use.
  const editingValues = useAttributeValues(editing?.id ?? null);
  const values = editingValues.data ?? [];

  const closeModal = () => {
    setEditing(null);
    setCreating(false);
  };

  const handleSubmit = (values: AttributeFormValues) => {
    if (editing) {
      updateAttribute.mutate(
        { id: editing.id, values },
        { onSuccess: closeModal },
      );
    } else {
      createAttribute.mutate(values, { onSuccess: closeModal });
    }
  };

  const handleDelete = (attribute: Attribute) =>
    openConfirmTaxonomyDelete({
      resource: "Attribute",
      name: attribute.name,
      onConfirm: () => deleteAttribute(attribute),
    });

  const deleteAttribute = (attribute: Attribute) => {
    remove.mutate(attribute.id, {
      onError: (error) => {
        if (taxonomyErrorCode(error) === "INVENTORY_ATTRIBUTE_IN_USE") {
          openDeleteBlockedDialog({
            resource: "Attribute",
            name: attribute.name,
            blocker:
              IN_USE_BLOCKERS.INVENTORY_ATTRIBUTE_IN_USE ?? "it is in use",
          });
        }
      },
    });
  };

  return (
    <Stack gap="sm">
      <Group justify="space-between">
        <Stack gap={0}>
          <Text fw={600} size="sm">
            {productType.name}
          </Text>
          <Text c="dimmed" size="xs">
            {attributes.data?.length ?? 0} attribute
            {attributes.data?.length === 1 ? "" : "s"}
          </Text>
        </Stack>

        <Button
          leftSection={<PlusIcon size={14} />}
          onClick={() => setCreating(true)}
          size="xs"
          variant="default"
        >
          Add an attribute
        </Button>
      </Group>

      {attributes.isPending ? (
        <Stack gap="xs">
          {[0, 1, 2].map((row) => (
            <Skeleton height={30} key={row} radius="sm" />
          ))}
        </Stack>
      ) : attributes.isError ? (
        <Stack align="flex-start" gap="xs">
          <Text size="sm">The attributes could not be loaded.</Text>
          <Button
            onClick={() => void attributes.refetch()}
            size="xs"
            variant="default"
          >
            Try again
          </Button>
        </Stack>
      ) : (attributes.data?.length ?? 0) === 0 ? (
        // The one moment the axis/facet distinction is worth spelling out at
        // length: before any attribute exists, when the next decision is which
        // kind to make.
        <Alert
          color="ink"
          icon={<InfoIcon size={16} />}
          p="sm"
          radius="sm"
          variant="light"
        >
          <Stack gap={4}>
            <Text inherit>
              No attributes yet. Two kinds are worth telling apart:
            </Text>
            <Text inherit>
              <strong>An axis</strong> {AXIS_EXPLAINER.toLowerCase()}
            </Text>
            <Text inherit>
              <strong>A filter</strong> {FILTERABLE_EXPLAINER.toLowerCase()}
            </Text>
            <Text c="dimmed" inherit>
              An attribute can be both, or neither.
            </Text>
          </Stack>
        </Alert>
      ) : (
        <Stack gap={2}>
          {attributes.data?.map((attribute) => (
            <AttributeRow
              attribute={attribute}
              canDelete={canDelete}
              key={attribute.id}
              onDelete={handleDelete}
              onEdit={setEditing}
            />
          ))}
        </Stack>
      )}

      <Modal
        onClose={closeModal}
        opened={modalOpen}
        size="lg"
        title={editing ? "Edit attribute" : "New attribute"}
      >
        {modalOpen ? (
          <AttributeForm
            attribute={editing ?? undefined}
            isLoading={createAttribute.isPending || updateAttribute.isPending}
            onSubmit={handleSubmit}
            productTypeId={productType.id}
            inUse={values.some((value) => value.usage_count > 0)}
            typeLocked={values.length > 0}
          />
        ) : null}
      </Modal>
    </Stack>
  );
}

/** One attribute, with its values behind a twisty. */
function AttributeRow({
  attribute,
  canDelete,
  onDelete,
  onEdit,
}: AttributeRowProps) {
  const [open, setOpen] = useState(false);

  return (
    <Box
      style={{
        borderBottom: "1px solid var(--bit-hair)",
        paddingBottom: 4,
      }}
    >
      <Group gap="xs" wrap="nowrap">
        <UnstyledButton
          aria-expanded={open}
          aria-label={open ? "Hide values" : "Show values"}
          onClick={() => setOpen((value) => !value)}
          style={{ display: "flex" }}
        >
          {open ? (
            <CaretDownIcon aria-hidden size={12} />
          ) : (
            <CaretRightIcon aria-hidden size={12} />
          )}
        </UnstyledButton>

        <Box c="dimmed" style={{ lineHeight: 0 }}>
          <SlidersHorizontalIcon aria-hidden size={13} />
        </Box>

        <Text fz="xs" style={{ flex: 1, minWidth: 0 }} truncate>
          {attribute.name}
          {attribute.unit ? (
            <Text c="dimmed" component="span" inherit>
              {" "}
              ({attribute.unit})
            </Text>
          ) : null}
        </Text>

        <Text c="dimmed" ff="var(--font-mono)" fz={10}>
          {attribute.code}
        </Text>

        <Badge color="gray" size="xs" variant="outline">
          {VALUE_TYPE_LABELS[attribute.value_type]}
        </Badge>

        {/* The two badges the whole panel exists for. Both, either, or neither
            — and the word, never a colour, because the two are independent and
            a shared hue would imply they are one setting. */}
        {attribute.is_variant_axis ? (
          <Badge color="ink" size="xs" variant="filled">
            axis
          </Badge>
        ) : null}
        {attribute.is_filterable ? (
          <Badge color="ink" size="xs" variant="light">
            filter
          </Badge>
        ) : null}

        <ActionIcon
          aria-label={`Edit ${attribute.name}`}
          onClick={() => onEdit(attribute)}
          size="sm"
          variant="subtle"
        >
          <PencilSimpleIcon size={13} />
        </ActionIcon>

        {canDelete ? (
          <ActionIcon
            aria-label={`Delete ${attribute.name}`}
            color="red"
            onClick={() => onDelete(attribute)}
            size="sm"
            variant="subtle"
          >
            <TrashIcon size={13} />
          </ActionIcon>
        ) : null}
      </Group>

      <Collapse expanded={open}>
        <Box pb="xs" pl={28} pt="xs">
          {/* Inline, never a nested modal — DESIGN.md Part 5F. */}
          <AttributeValueList attribute={attribute} />
        </Box>
      </Collapse>
    </Box>
  );
}
