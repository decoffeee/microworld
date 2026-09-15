"use client";

import { useState } from "react";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Alert,
  Button,
  Group,
  Modal,
  NumberInput,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import { PlusIcon, WarningIcon } from "@peppermint/ui/icons";
import { z } from "zod";

import { formatGregorianDateTime } from "@/lib/bs";
import { formatSignedAmount, isRefund, toMoneyString } from "@/lib/money";

import {
  PAYMENT_IRREVERSIBLE_NOTE,
  PAYMENT_METHOD_LABELS,
  PAYMENT_REFUND_NOTE,
} from "../../orders.constants";
import { useAddPayment } from "../../orders.hooks";
import type { PaymentFormValues, PaymentMethod } from "../../orders.types";
import type { PaymentPanelProps } from "./payment-panel.types";

const REFERENCE_MAX = 100;

const schema = z.object({
  amount: z.union([
    z.number().positive("Enter an amount above zero."),
    z.literal(""),
  ]),
  direction: z.enum(["in", "out"]),
  method: z.enum(["cash", "bank_transfer", "cod", "other"]),
  reference: z.string().max(REFERENCE_MAX),
});

/**
 * The payment ledger — facts, not processing.
 *
 * §1: *"It is a system of record, **not** a payment system — no gateway, no
 * online capture; money is tracked as facts a human types in."*
 *
 * ## Append-only, and the form says so before submit
 *
 * §7: *"Records are permanent — there is no edit and no delete; corrections are
 * compensating records."* An operator who mistypes 100,000 as 1,000,000 cannot
 * fix it; they can only add −900,000 beside it. That is a real consequence of
 * pressing this button, and `.claude/DESIGN.md` §1.10 puts it in front of the
 * press rather than in a dialogue after it.
 *
 * ## The sign is a direction, not a minus
 *
 * §4: *"a **negative** `amount` is a refund."* A single signed field would make
 * a refund a typo away from a payment, in a ledger that cannot be corrected. So
 * the form takes a **positive magnitude** and a **Money in / Money out**
 * control, and negates on submit — the same reasoning the stock module's
 * movement form uses for `correction` and `damage`.
 *
 * ## Any status accepts one
 *
 * *"COD is recorded after delivery; refunds after cancellation or return."* So
 * there is no status gate here, unlike the delivery fee.
 *
 * ## Oldest first
 *
 * v1.0.1 fixed the order deliberately, and it is the right one for a ledger:
 * the running total makes sense read downwards.
 *
 * ### Output contract
 *
 * **Empty is normal** — an unpaid order has no records, and the copy says that
 * rather than implying something is missing. Pending-mutation is the submit.
 * Request-failed is the hook's notification. Read-only is the ledger itself:
 * every row is permanent, and there is no edit affordance anywhere on it.
 */
export function PaymentPanel({ order }: PaymentPanelProps) {
  const addPayment = useAddPayment(order.id);
  const [open, setOpen] = useState(false);

  return (
    <Stack gap="xs">
      {order.payments.length === 0 ? (
        <Text c="dimmed" size="xs">
          Nothing recorded yet.
        </Text>
      ) : (
        <Stack gap={4}>
          {order.payments.map((payment) => (
            <Group
              gap="xs"
              justify="space-between"
              key={payment.id}
              wrap="nowrap"
            >
              <Stack gap={0} style={{ minWidth: 0 }}>
                <Text fz="xs">
                  {PAYMENT_METHOD_LABELS[payment.method]}
                  {payment.reference ? (
                    <Text c="dimmed" component="span" inherit>
                      {" · "}
                      {payment.reference}
                    </Text>
                  ) : null}
                </Text>
                <Text c="dimmed" fz={10}>
                  {formatGregorianDateTime(payment.created_at)}
                  {payment.recorded_by_username
                    ? ` · ${payment.recorded_by_username}`
                    : ""}
                </Text>
              </Stack>

              {/* Signed, and red only when money went out. The one place the
                  bit language's red means exactly the right thing. */}
              <Text
                c={isRefund(payment.amount) ? "red" : undefined}
                ff="var(--font-mono)"
                fz="xs"
                style={{ whiteSpace: "nowrap" }}
              >
                {formatSignedAmount(payment.amount)}
              </Text>
            </Group>
          ))}
        </Stack>
      )}

      <Button
        leftSection={<PlusIcon size={13} />}
        onClick={() => setOpen(true)}
        size="xs"
        variant="default"
      >
        Record money
      </Button>

      <Modal onClose={() => setOpen(false)} opened={open} title="Record money">
        {open ? (
          <Stack gap="md" p="md">
            {/* Before the form, not after the press. */}
            <Alert
              color="ink"
              icon={<WarningIcon size={16} />}
              p="xs"
              radius="sm"
              variant="light"
            >
              <Text inherit>{PAYMENT_IRREVERSIBLE_NOTE}</Text>
            </Alert>

            <FormWrapper<PaymentFormValues>
              formClearOnSuccess={false}
              initial={{
                amount: "",
                direction: "in",
                method: "cash",
                reference: "",
              }}
              validation={[schema]}
              finalSubmitFn={async (values) => {
                try {
                  const magnitude =
                    values.amount === "" ? 0 : Math.abs(values.amount);
                  await addPayment.mutateAsync({
                    // The direction decides the sign. A negative amount is a
                    // refund, and this is the only place that sign is set.
                    amount: toMoneyString(
                      values.direction === "out" ? -magnitude : magnitude,
                    ),
                    method: values.method,
                    reference: values.reference.trim() || undefined,
                  });
                  setOpen(false);
                  return { ok: true };
                } catch {
                  return { ok: false };
                }
              }}
            >
              <PaymentFields isLoading={addPayment.isPending} />
            </FormWrapper>
          </Stack>
        ) : null}
      </Modal>
    </Stack>
  );
}

function PaymentFields({ isLoading }: { isLoading: boolean }) {
  const { form } = useFormInstance<PaymentFormValues>();
  const { handleSubmit } = useFormControls();

  const direction = String(form.values.direction ?? "in");

  return (
    <Stack gap="sm">
      {/* Two options, so a segmented control — and it is chosen *first*,
          because it changes what the amount means. */}
      <SegmentedControl
        data={[
          { label: "Money in", value: "in" },
          { label: "Money out (refund)", value: "out" },
        ]}
        disabled={isLoading}
        fullWidth
        onChange={(value) =>
          form.setFieldValue("direction", value as "in" | "out")
        }
        value={direction}
      />

      {direction === "out" ? (
        <Text c="dimmed" size="xs">
          {PAYMENT_REFUND_NOTE}
        </Text>
      ) : null}

      <NumberInput
        decimalScale={2}
        disabled={isLoading}
        label="Amount"
        // A positive magnitude only. The direction above carries the sign, so
        // a minus typed here would be ambiguous.
        min={0}
        prefix="NPR "
        thousandSeparator=","
        {...form.getInputProps("amount")}
      />

      <Select
        data={(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map(
          (method) => ({
            value: method,
            label: PAYMENT_METHOD_LABELS[method],
          }),
        )}
        disabled={isLoading}
        label="How"
        {...form.getInputProps("method")}
      />

      <TextInput
        description="A deposit slip number, a receipt number — anything that ties this to a document."
        disabled={isLoading}
        label="Reference"
        maxLength={REFERENCE_MAX}
        {...form.getInputProps("reference")}
      />

      <Button loading={isLoading} onClick={() => handleSubmit()}>
        {direction === "out" ? "Record the refund" : "Record the payment"}
      </Button>
    </Stack>
  );
}
