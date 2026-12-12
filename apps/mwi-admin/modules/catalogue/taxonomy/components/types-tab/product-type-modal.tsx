"use client";

import { useState } from "react";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Box,
  Button,
  Group,
  Modal,
  Stack,
  Textarea,
  TextInput,
} from "@peppermint/ui";
import { z } from "zod";

import { taxonomyRefusalFor } from "../../taxonomy.constants";
import type { ProductTypeFormValues } from "../../taxonomy.types";
import { RefusalNote } from "./refusal-note";
import type { ProductTypeModalProps } from "./product-type-modal.types";

const schema = z.object({
  name: z.string().trim().min(1, "Give the type a name."),
  description: z.string(),
});

/**
 * A product type — two fields, and no slug.
 *
 * The simplest form in the module, and worth noting for what it *lacks*: a
 * product type has **no slug and no `is_active`**, because it is admin-facing
 * only and never appears on the storefront (§7: *"Admin-facing only — never
 * exposed on the storefront."*). Adding either would be inventing a field.
 *
 * It is a hand-rolled `Modal` rather than a `ModalTableShell` because the master
 * list beside it is cards, not a table — see `TypesTab` for why. That means this
 * form owns its own mutation result handling, which is the one cost of the
 * choice, and the reason the refusal is rendered inline rather than left to the
 * shell's notification.
 */
export function ProductTypeModal({
  onClose,
  onCreate,
  onSaved,
  onUpdate,
  opened,
  productType,
}: ProductTypeModalProps) {
  const [refusal, setRefusal] = useState<string>();
  const [saving, setSaving] = useState(false);

  return (
    <Modal
      onClose={() => {
        setRefusal(undefined);
        onClose();
      }}
      opened={opened}
      title={productType ? "Edit product type" : "New product type"}
    >
      {opened ? (
        <FormWrapper<ProductTypeFormValues>
          formClearOnSuccess={false}
          initial={{
            name: productType?.name ?? "",
            description: productType?.description ?? "",
          }}
          validation={[schema]}
          finalSubmitFn={async (values) => {
            setRefusal(undefined);
            setSaving(true);
            try {
              if (productType) await onUpdate(productType.id, values);
              else await onCreate(values);
              onSaved();
              onClose();
              return { ok: true };
            } catch (error) {
              const message = taxonomyRefusalFor(error);
              setRefusal(message);
              return { ok: false, reported: true };
            } finally {
              setSaving(false);
            }
          }}
        >
          <ProductTypeFields isLoading={saving} refusal={refusal} />
        </FormWrapper>
      ) : null}
    </Modal>
  );
}

function ProductTypeFields({
  isLoading,
  refusal,
}: {
  isLoading: boolean;
  refusal?: string;
}) {
  const { form } = useFormInstance<ProductTypeFormValues>();
  const { handleSubmit } = useFormControls();

  return (
    // The theme renders modal bodies edge-to-edge, so the padding is restored on
    // a wrapper here — never via the modal's own `styles`.
    <Box p="md">
      <Stack gap="sm">
        <TextInput
          autoFocus
          disabled={isLoading}
          label="Name"
          placeholder="Laptop"
          {...form.getInputProps("name")}
        />

        <Textarea
          autosize
          description="For your own reference. Product types never appear on the shop."
          disabled={isLoading}
          label="Description"
          minRows={2}
          {...form.getInputProps("description")}
        />

        <RefusalNote message={refusal} />

        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="xs">
            Save
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
