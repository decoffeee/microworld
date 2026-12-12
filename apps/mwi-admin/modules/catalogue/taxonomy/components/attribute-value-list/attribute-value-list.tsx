"use client";

import { useState } from "react";

import {
  ActionIcon,
  Badge,
  Button,
  ColorInput,
  ColorSwatch,
  Group,
  Popover,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Tooltip,
  UnstyledButton,
} from "@peppermint/ui";
import { CheckIcon, PlusIcon, TrashIcon, XIcon } from "@peppermint/ui/icons";

import { useCanUse } from "@/lib/superadmin";

import {
  BOOLEAN_VALUE_NOTE,
  IN_USE_BLOCKERS,
  SWATCH_HEX_PATTERN,
  taxonomyErrorCode,
  VALUE_NUMBER_NOTE,
} from "../../taxonomy.constants";
import {
  useAttributeValues,
  useCreateAttributeValue,
  useDeleteAttributeValue,
  useUpdateAttributeValue,
} from "../../taxonomy.hooks";
import type { AttributeValue } from "../../taxonomy.types";
import { openDeleteBlockedDialog } from "../delete-blocked-dialog";
import { openConfirmTaxonomyDelete } from "../../taxonomy.modals";
import type {
  AttributeValueListProps,
  SwatchEditorProps,
} from "./attribute-value-list.types";

/**
 * One attribute's allowed values — the leaves of the taxonomy.
 *
 * ## An inline add, not a modal
 *
 * A value is **one field**. `.claude/DESIGN.md` Part 5F rules out a nested modal
 * from inside this panel, and a modal for a single text input would be
 * ceremony: three clicks and a context switch to type `32`.
 *
 * So the add is an inline row that stays open — an operator entering a RAM
 * ladder types four values in a row, and a form that closed after each would
 * quadruple the work. Enter commits and keeps the field focused.
 *
 * ## `value_number` is absent, and the panel says why
 *
 * §4: it is *"server-derived from `value_text` for integer/decimal attributes;
 * read-only."* So there is no field for it, and the note explains the absence —
 * otherwise a numeric attribute looks like it is missing half its data.
 *
 * The derived value **is** shown beside the text, because it is the thing the
 * storefront's future range filters will sort by, and a mismatch between the two
 * (a stray space, a comma) is only visible if both are on screen.
 *
 * ## Boolean values are literally `"true"` and `"false"`
 *
 * `INVENTORY_ATTRIBUTE_VALUE_INVALID` fires when the text *"is not `true`/`false`
 * for boolean"*. That is the case a free-text field gets wrong, so a boolean
 * attribute gets two buttons instead of a text input — the invalid state is
 * unreachable rather than validated.
 *
 * ### Output contract
 *
 * Loading is two skeleton chips. **Empty matters here**: an axis with no values
 * cannot be used by any variant, and the empty state says so rather than looking
 * merely unfinished. Request-failed is inline with a retry. Permission-denied is
 * the absent delete.
 */
export function AttributeValueList({ attribute }: AttributeValueListProps) {
  const values = useAttributeValues(attribute.id);
  const create = useCreateAttributeValue();
  const remove = useDeleteAttributeValue();
  const canDelete = useCanUse("inventory.attribute_value.delete");

  const [draft, setDraft] = useState("");
  const [draftHex, setDraftHex] = useState("");
  const isSwatch = attribute.display_as === "swatch";
  const isBoolean = attribute.value_type === "boolean";
  const isNumeric =
    attribute.value_type === "integer" || attribute.value_type === "decimal";

  const add = (text: string) => {
    const value_text = text.trim();
    if (!value_text) return;
    const hex = isSwatch ? draftHex.trim().toUpperCase() : "";
    create.mutate(
      {
        attribute: attribute.id,
        value_text,
        // `""` is "no colour" — the server refuses `null` and `#FFF`.
        swatch_hex: SWATCH_HEX_PATTERN.test(hex) ? hex : "",
        display_order: values.data?.length ?? 0,
      },
      {
        onSuccess: () => {
          setDraft("");
          setDraftHex("");
        },
      },
    );
  };

  const handleDelete = (id: string, label: string) =>
    openConfirmTaxonomyDelete({
      resource: "Value",
      name: label,
      onConfirm: () => deleteValue(id, label),
    });

  const deleteValue = (id: string, label: string) => {
    remove.mutate(id, {
      onError: (error) => {
        if (taxonomyErrorCode(error) === "INVENTORY_ATTRIBUTE_VALUE_IN_USE") {
          openDeleteBlockedDialog({
            resource: "Value",
            name: label,
            blocker:
              IN_USE_BLOCKERS.INVENTORY_ATTRIBUTE_VALUE_IN_USE ??
              "it is in use",
          });
        }
      },
    });
  };

  if (values.isPending) {
    return (
      <Group gap="xs">
        <Skeleton height={20} radius="sm" width={52} />
        <Skeleton height={20} radius="sm" width={52} />
      </Group>
    );
  }

  if (values.isError) {
    return (
      <Group gap="xs">
        <Text size="xs">Values could not be loaded.</Text>
        <Button
          onClick={() => void values.refetch()}
          size="compact-xs"
          variant="default"
        >
          Try again
        </Button>
      </Group>
    );
  }

  const rows = values.data ?? [];

  return (
    <Stack gap="xs">
      {rows.length === 0 ? (
        <Text c="dimmed" size="xs">
          {attribute.is_variant_axis
            ? // An axis with no values is not merely unfinished: no variant can
              // set a value for it, so no variant can be complete.
              "No values yet. Until this axis has values, no variant can be built on it."
            : "No values yet."}
        </Text>
      ) : (
        <Group gap={6}>
          {rows.map((value) => (
            <Badge
              color="gray"
              key={value.id}
              rightSection={
                canDelete ? (
                  <ActionIcon
                    aria-label={`Delete ${value.value_text}`}
                    color="red"
                    onClick={() => handleDelete(value.id, value.value_text)}
                    size={14}
                    variant="transparent"
                  >
                    <TrashIcon size={10} />
                  </ActionIcon>
                ) : null
              }
              leftSection={
                isSwatch ? (
                  <SwatchEditor attribute={attribute} value={value} />
                ) : null
              }
              size="sm"
              title={usageTitle(value)}
              variant="outline"
            >
              {value.value_text}
              {/* The derived figure, beside the text it came from — the only
                  place a mismatch between the two is visible. */}
              {isNumeric && value.value_number ? (
                <Text c="dimmed" component="span" ff="var(--font-mono)" fz={9}>
                  {" "}
                  {Number(value.value_number)}
                </Text>
              ) : null}
            </Badge>
          ))}
        </Group>
      )}

      {isBoolean ? (
        // Two buttons, not a text field: the API accepts only the literals
        // "true" and "false", so the invalid state is made unreachable rather
        // than validated after the fact.
        <Group gap="xs">
          {(["true", "false"] as const).map((literal) => {
            const taken = rows.some((row) => row.value_text === literal);
            return (
              <Button
                disabled={taken || create.isPending}
                key={literal}
                leftSection={
                  literal === "true" ? (
                    <CheckIcon size={12} />
                  ) : (
                    <XIcon size={12} />
                  )
                }
                onClick={() => add(literal)}
                size="compact-xs"
                variant="default"
              >
                {literal}
              </Button>
            );
          })}
          <Text c="dimmed" size="xs">
            {BOOLEAN_VALUE_NOTE}
          </Text>
        </Group>
      ) : (
        <Group align="flex-start" gap="xs" wrap="nowrap">
          <TextInput
            // Stays open and focused after a commit: a RAM ladder is four
            // values in a row, and a field that closed each time would
            // quadruple the work.
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add(draft);
              }
            }}
            placeholder={isNumeric ? "16" : isSwatch ? "Midnight" : "IPS"}
            size="xs"
            value={draft}
            w={140}
          />
          {isSwatch ? (
            <ColorInput
              aria-label="Swatch colour"
              format="hex"
              onChange={setDraftHex}
              placeholder="#1A1A2E"
              size="xs"
              value={draftHex}
              w={130}
            />
          ) : null}
          <Button
            disabled={!draft.trim()}
            leftSection={<PlusIcon size={12} />}
            loading={create.isPending}
            onClick={() => add(draft)}
            size="compact-xs"
            variant="default"
          >
            Add
          </Button>
        </Group>
      )}

      {isNumeric ? (
        <Text c="dimmed" size="xs">
          {VALUE_NUMBER_NOTE}
        </Text>
      ) : null}
    </Stack>
  );
}

/** "Used by 3 products" — the count that decides whether a delete will work. */
function usageTitle(value: AttributeValue): string {
  if (value.usage_count === 0) return "Not used by any product yet";
  return `Used by ${value.usage_count} ${value.usage_count === 1 ? "product" : "products"}`;
}

/**
 * The colour dot on a swatch attribute's value, and its editor.
 *
 * `#` + six hex digits, stored upper-case; **`""` clears it** (`null` is
 * refused). A value with no colour shows a dashed empty dot, because on the
 * storefront it draws nothing at all.
 */
function SwatchEditor({ attribute, value }: SwatchEditorProps) {
  const update = useUpdateAttributeValue();
  const [opened, setOpened] = useState(false);
  const [hex, setHex] = useState(value.swatch_hex);

  const save = (next: string) =>
    update.mutate(
      {
        id: value.id,
        values: {
          attribute: attribute.id,
          value_text: value.value_text,
          swatch_hex: next,
          display_order: value.display_order,
        },
      },
      { onSuccess: () => setOpened(false) },
    );

  const valid = hex === "" || SWATCH_HEX_PATTERN.test(hex);

  return (
    <Popover onChange={setOpened} opened={opened} withArrow>
      <Popover.Target>
        <Tooltip label={value.swatch_hex || "No colour set"}>
          <UnstyledButton
            aria-label={`Colour for ${value.value_text}: ${value.swatch_hex || "none"}`}
            onClick={() => setOpened((open) => !open)}
          >
            <ColorSwatch
              color={value.swatch_hex || "transparent"}
              size={10}
              style={
                value.swatch_hex
                  ? undefined
                  : { border: "1px dashed var(--mantine-color-dimmed)" }
              }
              withShadow={false}
            />
          </UnstyledButton>
        </Tooltip>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="xs">
          <ColorInput
            error={valid ? undefined : "Use # and six hex digits."}
            format="hex"
            label={`Colour for ${value.value_text}`}
            onChange={(next) => setHex(next.toUpperCase())}
            size="xs"
            value={hex}
            w={180}
          />
          <Group gap="xs" justify="flex-end">
            {value.swatch_hex ? (
              <Button
                color="red"
                disabled={update.isPending}
                onClick={() => save("")}
                size="compact-xs"
                variant="subtle"
              >
                Clear
              </Button>
            ) : null}
            <Button
              disabled={!valid || hex === value.swatch_hex}
              loading={update.isPending}
              onClick={() => save(hex)}
              size="compact-xs"
            >
              Save
            </Button>
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}
