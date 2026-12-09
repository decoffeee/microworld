"use client";

import type { ReactNode } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  Box,
  Button,
  Group,
  NumberInput,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from "@peppermint/ui";

import { ProductPicker, WindowFields } from "@/components";

import {
  DISPLAY_PRICE_HELPER,
  QUOTE_MAX,
  YOUTUBE_HELPER,
} from "../../hero.constants";
import { useHeroContext } from "../../hero.context";
import type { HeroFormValues } from "../../hero.types";
import { serverFieldError } from "../../hero.utils";
import type { HeroFormFieldsProps } from "./HeroForm.types";

/**
 * The hero form's fields, in the order the requirements fix: product, link,
 * quote, price, window, published. `position` is never here — a create appends
 * and a reorder is the ↑/↓ buttons.
 *
 * Each field shows its client validation first and, failing that, what the
 * server refused (`error.details`), so a `CONTENT_HERO_PRODUCT_INVALID` lands on
 * the product picker and a window refusal on `shows_until`.
 */
export function HeroFormFields({
  isLoading,
  productName,
}: HeroFormFieldsProps) {
  const { form } = useFormInstance<HeroFormValues>();
  const { handleSubmit } = useFormControls();
  const { serverErrors } = useHeroContext();

  const errorOf = (
    field: keyof HeroFormValues & string,
  ): string | undefined => {
    const own: ReactNode = form.errors[field];
    return typeof own === "string"
      ? own
      : serverFieldError(serverErrors, form.values, field);
  };
  const untilError = serverFieldError(serverErrors, form.values, "shows_until");

  return (
    // The shell restores no padding inside the modal — the form owns it.
    <Box p="md">
      <Stack gap="sm">
        <ProductPicker
          disabled={isLoading}
          error={errorOf("product")}
          initialLabel={productName}
          onChange={(id) => form.setFieldValue("product", id ?? "")}
          required
          value={form.values.product || null}
        />

        <TextInput
          description={YOUTUBE_HELPER}
          disabled={isLoading}
          label="YouTube link"
          placeholder="https://www.youtube.com/watch?v=…"
          required
          withAsterisk
          {...form.getInputProps("youtube_url")}
          error={errorOf("youtube_url")}
        />

        <Textarea
          autosize
          description={`${form.values.quote.length} / ${QUOTE_MAX}`}
          disabled={isLoading}
          label="Quote"
          minRows={3}
          required
          withAsterisk
          {...form.getInputProps("quote")}
          error={errorOf("quote")}
        />

        <NumberInput
          allowNegative={false}
          decimalScale={2}
          description={DISPLAY_PRICE_HELPER}
          disabled={isLoading}
          hideControls
          label="Price to show"
          min={0}
          placeholder="Leave empty to show none"
          prefix="NPR "
          {...form.getInputProps("display_price")}
          error={errorOf("display_price")}
        />

        <Stack gap={4}>
          <WindowFields disabled={isLoading} />
          {untilError ? (
            <Text c="red" role="alert" size="xs">
              {untilError}
            </Text>
          ) : null}
        </Stack>

        <Switch
          checked={form.values.is_published}
          description="Off keeps it a draft the storefront never shows."
          disabled={isLoading}
          label="Published"
          onChange={(event) =>
            form.setFieldValue("is_published", event.currentTarget.checked)
          }
        />

        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="xs">
            Save slide
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
