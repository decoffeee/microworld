"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  FormSection,
  FormShell,
  FormWrapper,
  ModuleErrorBoundary,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  ActionIcon,
  Alert,
  Button,
  Group,
  NumberInput,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
} from "@peppermint/ui";
import { InfoIcon, PlusIcon, TrashIcon } from "@peppermint/ui/icons";
import { z } from "zod";

import { fieldValue } from "@/lib/types";
import { formatAmount, multiplyMoney, sumMoney } from "@/lib/money";

import {
  MAX_LINE_QUANTITY,
  PLACEMENT_ADDRESS_NOTE,
  PLACEMENT_STOCK_NOTE,
  ordersErrorCode,
  ordersErrorDetails,
} from "../../orders.constants";
import { usePlaceOrder } from "../../orders.hooks";
import type { DraftItem, PlaceFormValues } from "../../orders.types";
import { AddItemModal, CustomerPicker } from "../../components";

const EMPTY: PlaceFormValues = {
  customer: "",
  channel: "phone",
  items: [],
  recipient_name: "",
  phone: "",
  street: "",
  city: "",
  district: "",
  landmark: "",
  label: "",
  customer_note: "",
};

const schema = z.object({
  customer: z.string().min(1, "Choose the customer."),
  channel: z.enum(["phone", "walk_in"]),
  items: z.array(z.unknown()).min(1, "Add at least one line."),
  recipient_name: z.string().trim().min(1, "Who is receiving it?"),
  phone: z.string().trim().min(1, "A phone number for the rider."),
  street: z.string().trim().min(1, "Street or area."),
  city: z.string().trim().min(1, "City."),
  district: z.string().trim().min(1, "District."),
  landmark: z.string(),
  label: z.string(),
  customer_note: z.string(),
});

/**
 * `/orders/new` — taking an order over the phone or at the counter.
 *
 * **The question:** who is this for, what are they buying, and where does it go?
 *
 * ## Deliberately not a stepper
 *
 * The fields *are* sequential in the operator's experience — who, what, where —
 * which is exactly the shape §7 of the form-builder guide points a stepper at.
 * It is still wrong here, because this form is filled **while the customer is
 * talking**, and a caller remembering a second item after the address has been
 * taken is the normal case rather than an edge one. A stepper would make going
 * back a navigation.
 *
 * One page, three titled sections, fillable in any order. `FormShell` with no
 * `steps` gives the page chrome, the dirty guard and one sticky submit.
 *
 * ## Only the optional fields are marked
 *
 * Most of this form is required, so marking the minority means marking the
 * optional ones — the inverse of the product form, and the same rule.
 *
 * ## The address is typed, and the screen says why there is no picker
 *
 * §7: *"The inline `shipping_address` is snapshotted as-is; it does not touch
 * the customer's saved address book."* An operator who knows the customer *has*
 * an address book will otherwise hunt for the button, so the section says the
 * address book is deliberately not used.
 *
 * `landmark` sits above `label` and is not filler: street addressing is weak
 * across much of Nepal and a landmark is frequently how a delivery actually
 * completes. `label` is bookkeeping.
 *
 * ## An out-of-stock line refuses everything
 *
 * §7: `ORDERS_CHECKOUT_STOCK_INSUFFICIENT` (409) with `details.sku`, and
 * **nothing was placed**. That second half is the part the message has to carry —
 * an operator who believes a partial order exists will place a second one.
 *
 * ### Output contract
 *
 * Loading is N/A — nothing is fetched to render the page; the two pickers load
 * their own options. **Empty** is the items table, with the add action in it.
 * Request-failed is an inline alert naming the offending SKU where there is one.
 * Pending-mutation is the shell's submit. Permission-denied is N/A.
 */
export function ModuleOrderNew() {
  const router = useRouter();
  const place = usePlaceOrder();
  const [refusal, setRefusal] = useState<string>();
  const [badSku, setBadSku] = useState<string>();

  return (
    <ModuleErrorBoundary moduleName="New order">
      <FormWrapper<PlaceFormValues>
        formClearOnSuccess={false}
        hasDirtCheck
        initial={EMPTY}
        validation={[schema]}
        finalSubmitFn={async (values) => {
          setRefusal(undefined);
          setBadSku(undefined);
          try {
            const order = await place.mutateAsync({
              customer: values.customer,
              channel: values.channel,
              items: values.items.map((item) => ({
                variant: item.variant,
                quantity: item.quantity,
              })),
              shipping_address: {
                recipient_name: values.recipient_name.trim(),
                phone: values.phone.trim(),
                street: values.street.trim(),
                city: values.city.trim(),
                district: values.district.trim(),
                label: values.label.trim() || undefined,
                landmark: values.landmark.trim() || undefined,
              },
              customer_note: values.customer_note.trim() || undefined,
            });
            // Straight to the order. No success toast: the page that appears is
            // the confirmation.
            router.replace(`/orders/${order.id}`);
            return { ok: true };
          } catch (error) {
            const code = ordersErrorCode(error);
            if (code === "ORDERS_CHECKOUT_STOCK_INSUFFICIENT") {
              setBadSku(fieldValue(ordersErrorDetails(error), "sku"));
              setRefusal(undefined);
            } else if (code === "ORDERS_CART_ITEM_UNAVAILABLE") {
              setBadSku(fieldValue(ordersErrorDetails(error), "sku"));
              setRefusal(undefined);
            } else {
              setRefusal("That order could not be placed.");
            }
            return { ok: false };
          }
        }}
      >
        <FormShell
          description="For an order taken over the phone or at the counter."
          onBack={() => router.push("/orders")}
          submitLabel="Place the order"
          title="Take an order"
        >
          <PlacementFields badSku={badSku} refusal={refusal} />
        </FormShell>
      </FormWrapper>
    </ModuleErrorBoundary>
  );
}

function PlacementFields({
  badSku,
  refusal,
}: {
  badSku?: string;
  refusal?: string;
}) {
  const { form } = useFormInstance<PlaceFormValues>();
  const { isLoading } = useFormControls();
  const [adding, setAdding] = useState(false);

  const items = form.values.items;
  // Exact, in paisa. The server computes the real subtotal at placement; this
  // is the draft's own sum, and it has to agree with that one to the paisa or
  // the operator is reading a number that changes under them.
  const subtotal = sumMoney(
    items.map((item) => multiplyMoney(item.unit_price, item.quantity)),
  );

  return (
    <Stack gap="xl">
      <FormSection title="Who it's for">
        <Stack gap="sm">
          <CustomerPicker
            disabled={isLoading}
            error={form.errors.customer}
            onChange={(id, customer) => {
              form.setFieldValue("customer", id);
              // Pre-fill the recipient from the customer, because nine times in
              // ten it is the same person — and it is still editable, because
              // the tenth is a gift.
              if (customer && !form.values.recipient_name) {
                form.setFieldValue("recipient_name", customer.name);
                form.setFieldValue("phone", customer.phone);
              }
            }}
            value={String(form.values.customer ?? "")}
          />

          <Stack gap={4}>
            <Text fw={500} size="sm">
              How it came in
            </Text>
            {/* Two options, so a segmented control. `online` is absent because
                it is checkout-only — a disabled third option would ask a
                question with no answer. */}
            <SegmentedControl
              data={[
                { label: "Phone", value: "phone" },
                { label: "Walk-in", value: "walk_in" },
              ]}
              disabled={isLoading}
              onChange={(value) =>
                form.setFieldValue("channel", value as "phone" | "walk_in")
              }
              value={String(form.values.channel)}
            />
          </Stack>
        </Stack>
      </FormSection>

      <FormSection
        action={
          <Button
            disabled={isLoading}
            leftSection={<PlusIcon size={13} />}
            onClick={() => setAdding(true)}
            size="compact-xs"
            variant="default"
          >
            Add a line
          </Button>
        }
        description={PLACEMENT_STOCK_NOTE}
        title="What they're buying"
      >
        <Stack gap="xs">
          {items.length === 0 ? (
            <Text c="dimmed" size="sm">
              No lines yet — add the first.
            </Text>
          ) : (
            <Table horizontalSpacing="xs" verticalSpacing="xs">
              <Table.Tbody>
                {items.map((item, index) => (
                  <Table.Tr
                    key={item.variant}
                    // The refused line, named by the server.
                    style={
                      badSku && item.sku === badSku
                        ? { outline: "1px solid var(--bit-red)" }
                        : undefined
                    }
                  >
                    <Table.Td>
                      <Stack gap={0}>
                        <Text fz="xs">{item.product_name}</Text>
                        <Text c="dimmed" fz={10}>
                          {[item.variant_suffix, item.sku]
                            .filter(Boolean)
                            .join(" · ")}
                        </Text>
                      </Stack>
                    </Table.Td>

                    <Table.Td w={120}>
                      <NumberInput
                        aria-label={`Quantity for ${item.sku}`}
                        clampBehavior="strict"
                        disabled={isLoading}
                        max={MAX_LINE_QUANTITY}
                        min={1}
                        onChange={(value) =>
                          form.setFieldValue(
                            `items.${index}.quantity`,
                            Number(value),
                          )
                        }
                        size="xs"
                        value={item.quantity}
                      />
                    </Table.Td>

                    <Table.Td align="right" w={120}>
                      <Text ff="var(--font-mono)" fz="xs">
                        {formatAmount(
                          multiplyMoney(item.unit_price, item.quantity),
                        )}
                      </Text>
                    </Table.Td>

                    <Table.Td w={40}>
                      <ActionIcon
                        aria-label={`Remove ${item.sku}`}
                        color="red"
                        disabled={isLoading}
                        onClick={() => form.removeListItem("items", index)}
                        variant="subtle"
                      >
                        <TrashIcon size={13} />
                      </ActionIcon>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}

          {items.length > 0 ? (
            <Group justify="space-between">
              <Text c="dimmed" fz="xs" tt="uppercase">
                Subtotal
              </Text>
              <Text ff="var(--font-mono)" fz="sm">
                {formatAmount(subtotal)}
              </Text>
            </Group>
          ) : null}

          {typeof form.errors.items === "string" ? (
            <Text c="red" size="xs">
              {form.errors.items}
            </Text>
          ) : null}

          {badSku ? (
            <Alert
              color="red"
              icon={<InfoIcon size={16} />}
              p="xs"
              radius="sm"
              variant="light"
            >
              <Text inherit>
                <strong>{badSku}</strong> is short of stock, so the order was
                refused in full. <strong>Nothing has been placed.</strong>{" "}
                Reduce that line or remove it, then try again.
              </Text>
            </Alert>
          ) : null}
        </Stack>

        <AddItemModal
          onAdd={(item: DraftItem) => form.insertListItem("items", item)}
          onClose={() => setAdding(false)}
          opened={adding}
          takenVariants={items.map((item) => item.variant)}
        />
      </FormSection>

      <FormSection description={PLACEMENT_ADDRESS_NOTE} title="Where it goes">
        <Stack gap="sm">
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              disabled={isLoading}
              label="Receiving it"
              {...form.getInputProps("recipient_name")}
            />
            <TextInput
              disabled={isLoading}
              inputMode="tel"
              label="Phone"
              placeholder="98XXXXXXXX"
              {...form.getInputProps("phone")}
            />
          </SimpleGrid>

          <TextInput
            disabled={isLoading}
            label="Street or area"
            placeholder="Baluwatar-4"
            {...form.getInputProps("street")}
          />

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              disabled={isLoading}
              label="City"
              placeholder="Kathmandu"
              {...form.getInputProps("city")}
            />
            <TextInput
              disabled={isLoading}
              label="District"
              placeholder="Kathmandu"
              {...form.getInputProps("district")}
            />
          </SimpleGrid>

          {/* Above `label`, because this is frequently how a delivery actually
              completes. */}
          <TextInput
            description="Optional. A shop, temple or junction the rider will know."
            disabled={isLoading}
            label="Landmark"
            {...form.getInputProps("landmark")}
          />

          <TextInput
            description="Optional."
            disabled={isLoading}
            label="Name for this address"
            placeholder="Home"
            w={220}
            {...form.getInputProps("label")}
          />
        </Stack>
      </FormSection>

      <FormSection title="Anything else">
        <Stack gap="sm">
          <Textarea
            autosize
            description="Optional. The customer sees this on their order."
            disabled={isLoading}
            label="Note"
            minRows={2}
            {...form.getInputProps("customer_note")}
          />

          {refusal ? (
            <Alert
              color="red"
              icon={<InfoIcon size={16} />}
              p="xs"
              radius="sm"
              role="alert"
              variant="light"
            >
              <Text inherit>{refusal}</Text>
            </Alert>
          ) : null}
        </Stack>
      </FormSection>
    </Stack>
  );
}

export default ModuleOrderNew;
