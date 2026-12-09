"use client";

import { useMemo, useState } from "react";

import { Loader, Select, useDebouncedValue } from "@peppermint/ui";
import { MagnifyingGlassIcon } from "@peppermint/ui/icons";

import { formatMoney } from "@/lib/money";

import { useProductOptions } from "./ProductPicker.hooks";
import type { ProductOption, ProductPickerProps } from "./ProductPicker.types";

/**
 * Pick one product by typing its name or a SKU.
 *
 * Server search, debounced, from two characters — the catalogue is too big to
 * load and filter locally. Each hit says brand, status and price range, because
 * "MacBook Air 13" is three products in most shops.
 *
 * Used by the hero, collections and the products module's related tab. The
 * orders module's two-call product→variant lookup it replaces is gone.
 */
export function ProductPicker({
  value,
  onChange,
  label = "Product",
  description,
  placeholder = "Type a product name or SKU",
  error,
  required,
  disabled,
  excludeIds,
  initialLabel,
}: ProductPickerProps) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ProductOption | null>(null);

  const selectedLabel =
    selected && selected.id === value
      ? describe(selected)
      : value
        ? (initialLabel ?? "Selected product")
        : null;

  // Choosing an option writes its label into the search box; that is not a
  // query, so it must not fire one.
  const typed = search === selectedLabel ? "" : search.trim();
  const [term] = useDebouncedValue(typed, 250);
  const { data: fetched, isFetching } = useProductOptions(term);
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
        term.length < 2 ? "Type at least 2 characters" : "No product matches"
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

function describe(option: ProductOption): string {
  const price =
    option.price_min &&
    option.price_max &&
    option.price_min !== option.price_max
      ? `${formatMoney(option.price_min)}–${formatMoney(option.price_max)}`
      : option.price_min
        ? formatMoney(option.price_min)
        : "no price";
  return `${option.name} · ${option.brand_name} · ${option.status} · ${price}`;
}
