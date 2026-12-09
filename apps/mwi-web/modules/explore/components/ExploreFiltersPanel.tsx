"use client";

import {
  Accordion,
  Badge,
  Button,
  Checkbox,
  ColorSwatch,
  Group,
  RangeSlider,
  ScrollArea,
  Stack,
  Text,
} from "@peppermint/ui";
import { TrashIcon } from "@peppermint/ui/icons";

import { PANEL } from "@/config/theme/tokens";
import type { ExploreFilterOptions, ExploreFilters } from "../types";
import { DEFAULT_FILTERS, PRICE_MAX } from "../types";
import { MAX_RELEASE_YEARS } from "../explore.utils";

interface ExploreFiltersPanelProps {
  filters: ExploreFilters;
  /** The live options (`useExploreListing`). */
  options: ExploreFilterOptions;
  onChange: (filters: ExploreFilters) => void;
}

export function ExploreFiltersPanel({
  filters,
  options,
  onChange,
}: ExploreFiltersPanelProps) {
  const hasActiveFilters = Object.entries(filters).some(([key, value]) => {
    if (key === "priceRange") {
      const [min, max] = value as [number, number];
      return min !== 0 || max !== PRICE_MAX;
    }
    if (Array.isArray(value)) return value.length > 0;
    return false;
  });

  const toggleItem = <T,>(arr: T[], item: T): T[] => {
    return arr.includes(item) ? arr.filter((i) => i !== item) : [...arr, item];
  };

  const handleBrandChange = (brand: string) => {
    onChange({
      ...filters,
      brands: toggleItem(filters.brands, brand),
    });
  };

  const handleCategoryChange = (category: string) => {
    onChange({
      ...filters,
      categories: toggleItem(filters.categories, category),
    });
  };

  const handleColorChange = (color: string) => {
    onChange({
      ...filters,
      colors: toggleItem(filters.colors, color),
    });
  };

  const handleYearChange = (year: number) => {
    onChange({
      ...filters,
      releaseYears: toggleItem(filters.releaseYears, year),
    });
  };

  const handleProcessorChange = (processor: string) => {
    onChange({
      ...filters,
      processors: toggleItem(filters.processors, processor),
    });
  };

  const handleRamChange = (ram: string) => {
    onChange({
      ...filters,
      ram: toggleItem(filters.ram, ram),
    });
  };

  const handleStorageChange = (storage: string) => {
    onChange({
      ...filters,
      storage: toggleItem(filters.storage, storage),
    });
  };

  const handlePriceChange = (value: [number, number]) => {
    onChange({
      ...filters,
      priceRange: value,
    });
  };

  const clearFilters = () => {
    onChange(DEFAULT_FILTERS);
  };

  return (
    <ScrollArea
      style={{
        height: PANEL.height,
      }}
      visibleFrom="lg"
    >
      <Stack gap={PANEL.gap}>
        {hasActiveFilters && (
          <Button
            justify="space-between"
            variant="light"
            size="xs"
            rightSection={<TrashIcon weight="bold" size={14} />}
            onClick={clearFilters}
            fullWidth
          >
            Clear all filters
          </Button>
        )}

        <Accordion defaultValue={["brand", "category", "price"]} multiple>
          <Accordion.Item value="brand">
            <Accordion.Control>
              <Group justify="space-between" grow>
                <Text size="xs" fw={600}>
                  Brand
                </Text>
                {filters.brands.length > 0 && (
                  <Badge size="sm" variant="light">
                    {filters.brands.length}
                  </Badge>
                )}
              </Group>
            </Accordion.Control>
            <Accordion.Panel>
              <Stack gap="xs">
                {options.brands.map((brand) => (
                  <Checkbox
                    key={brand}
                    label={brand}
                    checked={filters.brands.includes(brand)}
                    onChange={() => handleBrandChange(brand)}
                    size="sm"
                  />
                ))}
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="category">
            <Accordion.Control>
              <Group justify="space-between" grow>
                <Text size="sm" fw={600}>
                  Category
                </Text>
                {filters.categories.length > 0 && (
                  <Badge size="sm" variant="light">
                    {filters.categories.length}
                  </Badge>
                )}
              </Group>
            </Accordion.Control>
            <Accordion.Panel>
              <Stack gap="xs">
                {options.categories.map((category) => (
                  <Checkbox
                    key={category}
                    label={category}
                    checked={filters.categories.includes(category)}
                    onChange={() => handleCategoryChange(category)}
                    size="sm"
                  />
                ))}
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="price">
            <Accordion.Control>
              <Text size="sm" fw={600}>
                Price Range
              </Text>
            </Accordion.Control>
            <Accordion.Panel>
              <Stack gap="md">
                <RangeSlider
                  min={0}
                  max={PRICE_MAX}
                  step={5000}
                  value={filters.priceRange}
                  onChange={handlePriceChange}
                  marks={[
                    { value: 0, label: "रु 0" },
                    {
                      value: PRICE_MAX,
                      label: `रु ${(PRICE_MAX / 1000).toFixed(0)}k`,
                    },
                  ]}
                />
                <Group justify="space-between" gap="sm">
                  <Text size="xs" c="dimmed">
                    रु {filters.priceRange[0].toLocaleString()}
                  </Text>
                  <Text size="xs" c="dimmed">
                    रु {filters.priceRange[1].toLocaleString()}
                  </Text>
                </Group>
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="color">
            <Accordion.Control>
              <Group justify="space-between" grow>
                <Text size="sm" fw={600}>
                  Color
                </Text>
                {filters.colors.length > 0 && (
                  <Badge size="sm" variant="light">
                    {filters.colors.length}
                  </Badge>
                )}
              </Group>
            </Accordion.Control>
            <Accordion.Panel>
              <Group justify="center" gap="md">
                {options.colors.map((color) => (
                  <ColorSwatch
                    key={color.hex}
                    color={color.hex}
                    size={32}
                    style={{ cursor: "pointer" }}
                    onClick={() => handleColorChange(color.hex)}
                    title={color.name}
                    variant={
                      filters.colors.includes(color.hex) ? "filled" : "light"
                    }
                  />
                ))}
              </Group>
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="year">
            <Accordion.Control>
              <Group justify="space-between" grow>
                <Text size="sm" fw={600}>
                  Release Year
                </Text>
                {filters.releaseYears.length > 0 && (
                  <Badge size="sm" variant="light">
                    {filters.releaseYears.length}
                  </Badge>
                )}
              </Group>
            </Accordion.Control>
            <Accordion.Panel>
              <Stack gap="xs">
                {options.releaseYears.map((year) => (
                  <Checkbox
                    key={year}
                    label={year.toString()}
                    checked={filters.releaseYears.includes(year)}
                    disabled={
                      !filters.releaseYears.includes(year) &&
                      filters.releaseYears.length >= MAX_RELEASE_YEARS
                    }
                    onChange={() => handleYearChange(year)}
                    size="sm"
                  />
                ))}
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="processor">
            <Accordion.Control>
              <Group justify="space-between" grow>
                <Text size="sm" fw={600}>
                  Processor
                </Text>
                {filters.processors.length > 0 && (
                  <Badge size="sm" variant="light">
                    {filters.processors.length}
                  </Badge>
                )}
              </Group>
            </Accordion.Control>
            <Accordion.Panel>
              <Stack gap="xs">
                {options.processors.map((processor) => (
                  <Checkbox
                    key={processor}
                    label={processor}
                    checked={filters.processors.includes(processor)}
                    onChange={() => handleProcessorChange(processor)}
                    size="sm"
                  />
                ))}
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="ram">
            <Accordion.Control>
              <Group justify="space-between" grow>
                <Text size="sm" fw={600}>
                  RAM
                </Text>
                {filters.ram.length > 0 && (
                  <Badge size="sm" variant="light">
                    {filters.ram.length}
                  </Badge>
                )}
              </Group>
            </Accordion.Control>
            <Accordion.Panel>
              <Stack gap="xs">
                {options.ram.map((ramOption) => (
                  <Checkbox
                    key={ramOption}
                    label={ramOption}
                    checked={filters.ram.includes(ramOption)}
                    onChange={() => handleRamChange(ramOption)}
                    size="sm"
                  />
                ))}
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>

          <Accordion.Item value="storage">
            <Accordion.Control>
              <Group justify="space-between" grow>
                <Text size="sm" fw={600}>
                  Storage
                </Text>
                {filters.storage.length > 0 && (
                  <Badge size="sm" variant="light">
                    {filters.storage.length}
                  </Badge>
                )}
              </Group>
            </Accordion.Control>
            <Accordion.Panel>
              <Stack gap="xs">
                {options.storage.map((storageOption) => (
                  <Checkbox
                    key={storageOption}
                    label={storageOption}
                    checked={filters.storage.includes(storageOption)}
                    onChange={() => handleStorageChange(storageOption)}
                    size="sm"
                  />
                ))}
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </Stack>
    </ScrollArea>
  );
}
