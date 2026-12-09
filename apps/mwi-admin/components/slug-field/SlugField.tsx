"use client";

import { useFormInstance } from "@peppermint/admin";
import { Anchor, Group, Text, TextInput } from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { SLUG_HINT, slugify } from "@/lib/slug";

import type { SlugFieldProps } from "./SlugField.types";

/** The sentence a published record's slug change carries. */
export const SLUG_CHANGE_WARNING =
  "This is live. Changing the slug breaks every link already shared — the old address will show “not found”.";

/**
 * A slug, with a one-press derivation from its source field.
 *
 * **A button, not an `onChange`.** Deriving on every keystroke fights anyone
 * correcting the slug of an existing record — and a slug is part of a storefront
 * URL, so it outlives the name and is sometimes deliberately different.
 *
 * **Published records warn, they do not lock** (owner decision, 2026-12-10).
 * The backend lets a slug change at any time and serves no redirect, so the
 * field states the consequence inline as soon as the value moves off the saved
 * one. Callers that save a published record with a changed slug also confirm.
 *
 * The one shared copy: the products and taxonomy forms used to carry their own.
 */
export function SlugField({
  sourceField,
  name = "slug",
  label = "Slug",
  description = SLUG_HINT,
  prefix,
  maxLength,
  placeholder = "summer-deals",
  published,
  savedValue,
  disabled,
}: SlugFieldProps) {
  const { form } = useFormInstance<Record<string, unknown>>();

  const source = form.values[sourceField];
  const current = form.values[name];
  const suggestion = typeof source === "string" ? slugify(source) : "";
  const canDerive = Boolean(suggestion) && suggestion !== current;
  const changedWhileLive =
    published && savedValue !== undefined && current !== savedValue;

  return (
    <TextInput
      description={
        changedWhileLive ? (
          <Group component="span" gap={4} wrap="nowrap">
            <WarningIcon aria-hidden size={12} />
            <Text c="red" component="span" size="xs">
              {SLUG_CHANGE_WARNING}
            </Text>
          </Group>
        ) : (
          description
        )
      }
      disabled={disabled}
      label={
        <Group gap="xs" justify="space-between" w="100%" wrap="nowrap">
          <span>{label}</span>
          {canDerive && !disabled ? (
            <Anchor
              component="button"
              fw={400}
              onClick={(event) => {
                event.preventDefault();
                form.setFieldValue(name, suggestion);
              }}
              size="xs"
              type="button"
            >
              Use “{suggestion}”
            </Anchor>
          ) : null}
        </Group>
      }
      leftSection={
        prefix ? (
          <Text c="dimmed" ff="var(--font-mono)" size="xs">
            {prefix}
          </Text>
        ) : undefined
      }
      leftSectionWidth={prefix ? prefix.length * 7 + 16 : undefined}
      maxLength={maxLength}
      placeholder={suggestion || placeholder}
      {...form.getInputProps(name)}
    />
  );
}
