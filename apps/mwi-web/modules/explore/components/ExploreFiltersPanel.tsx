"use client";

import { useState } from "react";

import {
  Accordion,
  Badge,
  Box,
  Button,
  Checkbox,
  ColorSwatch,
  Group,
  RangeSlider,
  Stack,
  Text,
} from "@peppermint/ui";
import { TrashIcon } from "@peppermint/ui/icons";

import { PANEL } from "@/config/theme/tokens";
import type { ExploreFilterOptions, ExploreFilters } from "../types";
import { DEFAULT_FILTERS, PRICE_MAX } from "../types";
import { MAX_RELEASE_YEARS } from "../explore.utils";

/** Options a checklist shows before the rest fold behind "Show more". */
const VISIBLE_OPTIONS = 6;

const SELECTED_RING =
  "0 0 0 2px var(--mantine-color-body), 0 0 0 4px var(--mantine-primary-color-filled)";

interface ExploreFiltersPanelProps {
  filters: ExploreFilters;
  /** The live options (`useExploreListing`). */
  options: ExploreFilterOptions;
  onChange: (filters: ExploreFilters) => void;
}

interface FilterHeadingProps {
  label: string;
  /** How many options of the section are ticked; the chip hides at zero. */
  count?: number;
}

interface CheckboxFilterProps<T extends string | number> {
  options: T[];
  selected: T[];
  onChange: (selected: T[]) => void;
  /** Once this many are ticked, the unticked ones are disabled. */
  maxSelected?: number;
}

function toggleItem<T>(items: T[], item: T): T[] {
  return items.includes(item)
    ? items.filter((current) => current !== item)
    : [...items, item];
}

function formatPrice(value: number): string {
  // A fixed locale: the server renders this too, and its default would differ
  // from the shopper's browser. `en-IN` is the store's lakh grouping.
  return `रु ${value.toLocaleString("en-IN")}`;
}

function FilterHeading({ label, count = 0 }: FilterHeadingProps) {
  return (
    <Group justify="space-between" wrap="nowrap" gap="xs" pr="xs">
      <Text size="sm" fw={600} truncate>
        {label}
      </Text>
      {count > 0 && (
        <Badge
          size="sm"
          variant="light"
          aria-label={`${count} selected`}
          style={{ flexShrink: 0 }}
        >
          {count}
        </Badge>
      )}
    </Group>
  );
}

function CheckboxFilter<T extends string | number>({
  options,
  selected,
  onChange,
  maxSelected = Infinity,
}: CheckboxFilterProps<T>) {
  const [expanded, setExpanded] = useState(false);

  // One hidden option is not worth a toggle, so the fold starts at two.
  const foldable = options.length > VISIBLE_OPTIONS + 1;
  const visible =
    foldable && !expanded
      ? options.filter(
          (option, index) =>
            index < VISIBLE_OPTIONS || selected.includes(option),
        )
      : options;
  const hiddenCount = options.length - visible.length;
  const atLimit = selected.length >= maxSelected;

  return (
    <Stack gap="xs">
      {visible.map((option) => (
        <Checkbox
          key={option}
          label={String(option)}
          checked={selected.includes(option)}
          disabled={atLimit && !selected.includes(option)}
          onChange={() => onChange(toggleItem(selected, option))}
          size="sm"
          styles={{
            labelWrapper: { minWidth: 0 },
            label: { overflowWrap: "anywhere" },
          }}
        />
      ))}
      {foldable && (expanded || hiddenCount > 0) && (
        <Button
          variant="subtle"
          size="compact-xs"
          justify="flex-start"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? "Show less" : `Show ${hiddenCount} more`}
        </Button>
      )}
    </Stack>
  );
}

export function ExploreFiltersPanel({
  filters,
  options,
  onChange,
}: ExploreFiltersPanelProps) {
  const [priceMin, priceMax] = filters.priceRange;
  const hasActiveFilters =
    priceMin !== 0 ||
    priceMax !== PRICE_MAX ||
    Object.values(filters).some(
      (value) => value !== filters.priceRange && value.length > 0,
    );

  const set = <K extends keyof ExploreFilters>(
    key: K,
    value: ExploreFilters[K],
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const checklists = [
    {
      value: "category",
      label: "Category",
      options: options.categories,
      selected: filters.categories,
      onChange: (next: string[]) => set("categories", next),
    },
    {
      value: "brand",
      label: "Brand",
      options: options.brands,
      selected: filters.brands,
      onChange: (next: string[]) => set("brands", next),
    },
  ];

  const specChecklists = [
    {
      value: "ram",
      label: "RAM",
      options: options.ram,
      selected: filters.ram,
      onChange: (next: string[]) => set("ram", next),
    },
    {
      value: "storage",
      label: "Storage",
      options: options.storage,
      selected: filters.storage,
      onChange: (next: string[]) => set("storage", next),
    },
    {
      value: "processor",
      label: "Processor",
      options: options.processors,
      selected: filters.processors,
      onChange: (next: string[]) => set("processors", next),
    },
  ];

  const renderChecklist = (section: (typeof checklists)[number]) =>
    section.options.length > 0 && (
      <Accordion.Item key={section.value} value={section.value}>
        <Accordion.Control>
          <FilterHeading
            label={section.label}
            count={section.selected.length}
          />
        </Accordion.Control>
        <Accordion.Panel>
          <CheckboxFilter
            options={section.options}
            selected={section.selected}
            onChange={section.onChange}
          />
        </Accordion.Panel>
      </Accordion.Item>
    );

  return (
    <Stack gap={PANEL.gap} visibleFrom="lg">
      {hasActiveFilters && (
        <Button
          justify="space-between"
          variant="light"
          size="xs"
          rightSection={<TrashIcon weight="bold" size={14} />}
          onClick={() => onChange(DEFAULT_FILTERS)}
          fullWidth
        >
          Clear all filters
        </Button>
      )}

      <Accordion
        defaultValue={["category", "brand", "price"]}
        multiple
        styles={{
          control: { paddingInline: 0 },
          content: { paddingInline: 0 },
        }}
      >
        {checklists.map(renderChecklist)}

        <Accordion.Item value="price">
          <Accordion.Control>
            <FilterHeading label="Price" />
          </Accordion.Control>
          <Accordion.Panel>
            <Stack gap="xs">
              {/* Inset by half a thumb so the handles stay inside the column. */}
              <Box px="xs">
                <RangeSlider
                  min={0}
                  max={PRICE_MAX}
                  step={5000}
                  value={filters.priceRange}
                  onChange={(value) => set("priceRange", value)}
                  label={null}
                  aria-label="Price range"
                />
              </Box>
              <Group justify="space-between" wrap="nowrap" gap="xs">
                <Text size="xs" c="dimmed">
                  {formatPrice(priceMin)}
                </Text>
                <Text size="xs" c="dimmed">
                  {formatPrice(priceMax)}
                </Text>
              </Group>
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>

        {specChecklists.map(renderChecklist)}

        {options.colors.length > 0 && (
          <Accordion.Item value="color">
            <Accordion.Control>
              <FilterHeading label="Color" count={filters.colors.length} />
            </Accordion.Control>
            <Accordion.Panel>
              {/* Padded so the selected ring is not clipped by the panel. */}
              <Group gap="sm" p={4}>
                {options.colors.map((color) => {
                  const selected = filters.colors.includes(color.hex);
                  return (
                    <ColorSwatch
                      key={color.hex}
                      component="button"
                      type="button"
                      color={color.hex}
                      size={28}
                      title={color.name}
                      aria-label={color.name}
                      aria-pressed={selected}
                      onClick={() =>
                        set("colors", toggleItem(filters.colors, color.hex))
                      }
                      style={{
                        cursor: "pointer",
                        border: 0,
                        padding: 0,
                        boxShadow: selected ? SELECTED_RING : undefined,
                      }}
                    />
                  );
                })}
              </Group>
            </Accordion.Panel>
          </Accordion.Item>
        )}

        {options.releaseYears.length > 0 && (
          <Accordion.Item value="year">
            <Accordion.Control>
              <FilterHeading
                label="Release Year"
                count={filters.releaseYears.length}
              />
            </Accordion.Control>
            <Accordion.Panel>
              <CheckboxFilter
                options={options.releaseYears}
                selected={filters.releaseYears}
                onChange={(next) => set("releaseYears", next)}
                maxSelected={MAX_RELEASE_YEARS}
              />
            </Accordion.Panel>
          </Accordion.Item>
        )}
      </Accordion>
    </Stack>
  );
}
