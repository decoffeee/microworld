"use client";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Button,
  Group,
  NumberInput,
  Stack,
  Text,
  Textarea,
} from "@peppermint/ui";
import { z } from "zod";

import { formatAmount, toMoneyString } from "@/lib/money";

import {
  FEE_LOCKED_NOTE,
  FEE_REDERIVES_NOTE,
  FEE_UNLOCKED_NOTE,
  TRANSITION_NOTE_DESCRIPTION,
  TRANSITION_NOTE_LABEL,
} from "../../orders.constants";
import { useSetDeliveryFee } from "../../orders.hooks";
import type { FeeFormValues } from "../../orders.types";
import type { DeliveryFeePanelProps } from "./delivery-fee-panel.types";

const NOTE_MAX = 255;

const schema = z.object({
  delivery_fee: z.union([
    z.number().min(0, "A delivery fee cannot be negative."),
    z.literal(""),
  ]),
  note: z.string().max(NOTE_MAX),
});

/**
 * The delivery fee — a flat amount, and only while it can be one.
 *
 * ## It locks, and the lock is rendered as absence
 *
 * §7: settable **only while `pending` or `confirmed`**; after that
 * `ORDERS_ORDER_FEE_LOCKED`. So past that point there is no field — the amount
 * is read-only text and a line says why. A disabled input would invite a click
 * and then have to explain itself, and the explanation is the same either way.
 *
 * ## The consequence nobody predicts from a fee field
 *
 * §7: setting it *"recomputes `grand_total = subtotal + delivery_fee` and
 * **re-derives `payment_status`** (a fee added after full payment flips `paid`
 * back to `partial`)."*
 *
 * That is a payment status changing because somebody typed a delivery charge,
 * and the payment badge is in a different part of the screen. Stated on the
 * field, before the press — otherwise it reads as a bug in the payment
 * tracking.
 *
 * ## No zones and no fee table
 *
 * §9, open question 8: *"No delivery-fee zones or fee table. The fee is a flat
 * staff-entered amount per order."* There is nothing to look up, which is why
 * this is a bare number and not a picker.
 *
 * ## Re-settable, and each set is on the record
 *
 * *"The fee can be re-set any number of times while unlocked; each set logs its
 * own timeline row."* So the customer sees each change, which is the other
 * reason the note field is here and labelled as theirs.
 *
 * ### Output contract
 *
 * Read-only is the locked state, in words. Pending-mutation is the submit.
 * Request-failed is the hook's notification, which carries the fee-locked
 * sentence for the race where somebody else advances the order first.
 */
export function DeliveryFeePanel({ order }: DeliveryFeePanelProps) {
  const setFee = useSetDeliveryFee(order.id);
  const unlocked = order.status === "pending" || order.status === "confirmed";

  if (!unlocked) {
    return (
      <Stack gap={2}>
        <Group justify="space-between">
          <Text fz="xs" tt="uppercase">
            Delivery
          </Text>
          <Text ff="var(--font-mono)" fz="sm">
            {formatAmount(order.delivery_fee)}
          </Text>
        </Group>
        <Text c="dimmed" size="xs">
          {FEE_LOCKED_NOTE}
        </Text>
      </Stack>
    );
  }

  return (
    <FormWrapper<FeeFormValues>
      formClearOnSuccess={false}
      // Remounted by the caller on a fee change, because `initial` is read once
      // at mount — see the `key` on this panel in the detail page.
      initial={{
        delivery_fee: Number(order.delivery_fee) || "",
        note: "",
      }}
      validation={[schema]}
      finalSubmitFn={async (values) => {
        try {
          await setFee.mutateAsync({
            // A decimal string on the wire, always — `lib/money.ts` owns that.
            delivery_fee: toMoneyString(
              values.delivery_fee === "" ? 0 : values.delivery_fee,
            ),
            note: values.note.trim() || undefined,
          });
          return { ok: true };
        } catch {
          // The hook notified with the right sentence for the code.
          return { ok: false };
        }
      }}
    >
      <FeeFields isLoading={setFee.isPending} />
    </FormWrapper>
  );
}

function FeeFields({ isLoading }: { isLoading: boolean }) {
  const { form } = useFormInstance<FeeFormValues>();
  const { handleSubmit } = useFormControls();

  return (
    <Stack gap="xs">
      <NumberInput
        decimalScale={2}
        description={FEE_UNLOCKED_NOTE}
        disabled={isLoading}
        label="Delivery fee"
        min={0}
        prefix="NPR "
        thousandSeparator=","
        {...form.getInputProps("delivery_fee")}
      />

      {/* The part that looks like a bug if it is not said first. */}
      <Text c="dimmed" size="xs">
        {FEE_REDERIVES_NOTE}
      </Text>

      <Textarea
        autosize
        description={TRANSITION_NOTE_DESCRIPTION}
        disabled={isLoading}
        label={TRANSITION_NOTE_LABEL}
        maxLength={NOTE_MAX}
        minRows={1}
        {...form.getInputProps("note")}
      />

      <Button
        loading={isLoading}
        onClick={() => handleSubmit()}
        size="xs"
        variant="default"
      >
        Save the fee
      </Button>
    </Stack>
  );
}
