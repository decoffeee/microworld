"use client";

import { useMemo, useState } from "react";

import { Loader, Select, useDebouncedValue } from "@peppermint/ui";
import { MagnifyingGlassIcon } from "@peppermint/ui/icons";

import { formatMoney } from "@/lib/money";

import { useVariantOptions } from "./VariantPicker.hooks";
import type { VariantOption, VariantPickerProps } from "./VariantPicker.types";

/**
 * Pick one active variant by SKU or product name.
 *
 * Each hit reads `Product · suffix · SKU · price`, and marks the product's
 * **default** variant — the one whose deal shows on product cards — because
 * that difference decides whether a campaign's deal is seen at all.
 */
export function VariantPicker({
  value,
  onChange,
  label = "Variant",
  description,
  placeholder = "Type a SKU or a product name",
  error,
  required,
  disabled,
  excludeIds,
  initialLabel,
}: VariantPickerProps) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<VariantOption | null>(null);

  const selectedLabel =
    selected && selected.id === value
      ? describe(selected)
      : value
        ? (initialLabel ?? "Selected variant")
        : null;
  const typed = search === selectedLabel ? "" : search.trim();
  const [term] = useDebouncedValue(typed, 250);
  const { data: fetched, isFetching } = useVariantOptions(term);
  // Below two characters the query is off, but `keepPreviousData` would still
  // hand back the last hits — and the "type at least 2" hint would never show.
  const data = useMemo(
    () => (term.length < 2 ? [] : (fetched ?? [])),
    [term, fetched],
  );

  const options = useMemo(() => {
    const hits = data
      .filter((option) => !excludeIds?.includes(option.id))
      .map((option) => ({ value: option.id, label: describe(option) }));
    if (value && selectedLabel && !hits.some((hit) => hit.value === value)) {
      hits.unshift({ value, label: selectedLabel });
    }
    return hits;
  }, [data, excludeIds, value, selectedLabel]);

  return (
    <Select
      allowDeselect={!required}
      clearable={!required}
      data={options}
      description={description}
      disabled={disabled}
      error={error}
      filter={({ options: all }) => all}
      label={label}
      leftSection={<MagnifyingGlassIcon size={14} />}
      nothingFoundMessage={
        term.length < 2
          ? "Type at least 2 characters"
          : "No active variant matches"
      }
      onChange={(id) => {
        const option = data.find((hit) => hit.id === id) ?? null;
        setSelected(option);
        onChange(id, option);
      }}
      onSearchChange={setSearch}
      placeholder={placeholder}
      required={required}
      rightSection={isFetching ? <Loader size="xs" /> : undefined}
      searchValue={search}
      searchable
      value={value}
      withAsterisk={required}
    />
  );
}

function describe(option: VariantOption): string {
  const name = option.name_suffix
    ? `${option.product_name} · ${option.name_suffix}`
    : option.product_name;
  const mark = option.is_default ? " · default" : "";
  return `${name} · ${option.sku} · ${formatMoney(option.price)}${mark}`;
}
