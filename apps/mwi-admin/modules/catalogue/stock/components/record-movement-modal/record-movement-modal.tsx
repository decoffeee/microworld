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
  NumberInput,
  Radio,
  SegmentedControl,
  Stack,
  TextInput,
} from "@peppermint/ui";
import { z } from "zod";

import {
  DIRECTION_OPTIONS,
  insufficientStockMessage,
  reasonTakesDirection,
  stockErrorCode,
  WRITABLE_REASON_OPTIONS,
} from "../../stock.constants";
import { useCreateStockMovement } from "../../stock.hooks";
import type {
  StockMovementFormValues,
  WritableStockReason,
} from "../../stock.types";
import type { RecordMovementModalProps } from "./record-movement-modal.types";

const schema = z.object({
  reason: z.enum(["initial", "goods_received", "correction", "damage"]),
  direction: z.enum(["add", "remove"]),
  magnitude: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      // Zod 4: one `error` replaces `required_error` and
      // `invalid_type_error`, and it covers both cases.
      .number({ error: "Enter a quantity." })
      .int("Whole numbers only.")
      .min(1, "Enter a quantity of at least 1."),
  ),
  reference: z.string(),
  note: z.string(),
});

/**
 * The movement modal — `decisions.md` §7 / `inventory` §8's four writable
 * reasons, and the one control that keeps a stock-take from becoming a
 * write-off: `reason` is chosen first, and it decides whether the quantity
 * field is a bare positive count or a direction plus a magnitude.
 *
 * `initial`/`goods_received` can only ever add stock, so they get a plain
 * `NumberInput`. `correction`/`damage` can go either way — a cycle count can
 * come up short or long, a damage report is (almost) always a loss but the
 * form does not assume it — so those two reveal a direction
 * `SegmentedControl`, and the magnitude is negated at submit
 * (`stock.utils.ts`'s `signedQuantity`) rather than typed with a sign.
 *
 * `INVENTORY_STOCK_INSUFFICIENT` (409) is rendered **inline on the quantity
 * field**, naming both numbers — `inventory` §8: *"the message states
 * on-hand versus requested."* The background toast still fires
 * (`useAppMutation` never has a silent-error mode); this is the sentence
 * that actually answers the question.
 */
export function RecordMovementModal({
  onClose,
  onRecorded,
  opened,
  variantId,
  variantLabel,
}: RecordMovementModalProps) {
  return (
    <Modal
      onClose={onClose}
      opened={opened}
      title={`Record a movement — ${variantLabel}`}
    >
      {opened ? (
        <MovementForm
          onClose={onClose}
          onRecorded={onRecorded}
          variantId={variantId}
        />
      ) : null}
    </Modal>
  );
}

function MovementForm({
  onClose,
  onRecorded,
  variantId,
}: {
  onClose: () => void;
  onRecorded: () => void;
  variantId: string;
}) {
  const create = useCreateStockMovement(variantId);
  const [insufficient, setInsufficient] = useState<string>();

  return (
    <FormWrapper<StockMovementFormValues>
      formClearOnSuccess={false}
      initial={{
        reason: "goods_received",
        direction: "add",
        magnitude: "",
        reference: "",
        note: "",
      }}
      validation={[schema]}
      finalSubmitFn={async (values) => {
        setInsufficient(undefined);
        // Fired and left to `useCreateStockMovement`, not awaited here —
        // that hook already owns the one notification (success or failure)
        // and the invalidation. Returning `{ ok: true }` unconditionally,
        // the same way `CategoryForm` does, keeps `FormWrapper` from ever
        // raising a *second*, generic notification of its own; the mutation
        // is the single source of both the toast and the close-on-success.
        create.mutate(values, {
          onSuccess: () => {
            onRecorded();
            onClose();
          },
          onError: (error) => {
            if (stockErrorCode(error) === "INVENTORY_STOCK_INSUFFICIENT") {
              setInsufficient(
                insufficientStockMessage(error) ?? "Not enough stock for that.",
              );
            }
          },
        });
        return { ok: true };
      }}
    >
      <MovementFields
        insufficient={insufficient}
        isLoading={create.isPending}
      />
    </FormWrapper>
  );
}

function MovementFields({
  insufficient,
  isLoading,
}: {
  insufficient?: string;
  isLoading: boolean;
}) {
  const { form } = useFormInstance<StockMovementFormValues>();
  const { handleSubmit } = useFormControls();

  const reason = form.values.reason;
  const takesDirection = reasonTakesDirection(reason);

  return (
    // The theme renders modal bodies edge-to-edge, so the padding is restored
    // on a wrapper here — never via the modal's own `styles`.
    <Box p="md">
      <Stack gap="sm">
        <Radio.Group
          error={form.errors.reason}
          label="Reason"
          onChange={(value) => {
            const nextReason = value as WritableStockReason;
            form.setFieldValue("reason", nextReason);
            // A reason that no longer takes a direction should not silently
            // carry "Remove" forward — the direction control disappears, and
            // `signedQuantity` ignores it for these two anyway, but resetting
            // it keeps the form's own state honest.
            if (!reasonTakesDirection(nextReason)) {
              form.setFieldValue("direction", "add");
            }
          }}
          value={reason}
        >
          <Stack gap={6} mt={4}>
            {WRITABLE_REASON_OPTIONS.map((option) => (
              <Radio
                disabled={isLoading}
                key={option.value}
                label={option.label}
                value={option.value}
              />
            ))}
          </Stack>
        </Radio.Group>

        {takesDirection ? (
          <SegmentedControl
            data={DIRECTION_OPTIONS}
            disabled={isLoading}
            fullWidth
            onChange={(value) =>
              form.setFieldValue("direction", value as "add" | "remove")
            }
            value={form.values.direction}
          />
        ) : null}

        <NumberInput
          allowNegative={false}
          description={
            takesDirection
              ? "How many units — the direction above sets whether this adds or removes."
              : undefined
          }
          disabled={isLoading}
          label="Quantity"
          min={1}
          {...form.getInputProps("magnitude")}
          error={insufficient ?? form.errors.magnitude}
        />

        <TextInput
          disabled={isLoading}
          label="Reference"
          placeholder="PO number, RMA, order number…"
          {...form.getInputProps("reference")}
        />

        <TextInput
          disabled={isLoading}
          label="Note"
          {...form.getInputProps("note")}
        />

        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="xs">
            Record
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
