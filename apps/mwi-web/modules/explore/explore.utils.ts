/**
 * The explore filters ↔ the listing API.
 *
 * The filter panel works in **labels** — a brand's name, a category's name, a
 * swatch's hex, "16GB" — exactly as it did with its built-in lists, so its JSX is
 * unchanged. The API wants slugs and attribute-value ids. `toFilterOptions` builds
 * the labels from the live facets and navigation together with a lookup back to
 * the API's identifiers, and `toProductQuery` uses that lookup to build the
 * request.
 */

import type {
  AttributeFacet,
  CategoryNode,
  Facets,
  NavDepartment,
  Ordering,
  ProductQuery,
} from "@/modules/catalogue";

import {
  EXPLORE_BRAND_PARAM,
  EXPLORE_BRANDS_PARAM,
  EXPLORE_CATEGORY_PARAM,
  EXPLORE_DEPARTMENT_PARAM,
  EXPLORE_QUERY_PARAM,
} from "@/config/navigation";

import {
  DEFAULT_FILTERS,
  PAGE_SIZE,
  PRICE_MAX,
  type ExploreFilterOptions,
  type ExploreFilters,
  type SortOption,
} from "./types";

/* -------------------------------------------------------------------------- */
/* Options and lookup                                                         */
/* -------------------------------------------------------------------------- */

/**
 * D4: the filter groups backed by an attribute facet, by attribute `code`.
 * These codes are admin-defined; each group lists whatever its facet returns,
 * which is nothing when the listing spans several product types.
 */
export const ATTRIBUTE_GROUP_CODES = {
  processors: "processor",
  ram: "ram",
  storage: "storage",
} as const;

type AttributeGroup = keyof typeof ATTRIBUTE_GROUP_CODES;

/** Label → the API identifier it stands for. */
export interface FilterLookup {
  brands: Map<string, string>;
  categories: Map<string, string>;
  /** A hex can stand for several values (two names, one colour). */
  colors: Map<string, string[]>;
  processors: Map<string, string>;
  ram: Map<string, string>;
  storage: Map<string, string>;
}

export const EMPTY_FILTER_OPTIONS: ExploreFilterOptions = {
  brands: [],
  categories: [],
  colors: [],
  releaseYears: [],
  processors: [],
  ram: [],
  storage: [],
};

export function emptyLookup(): FilterLookup {
  return {
    brands: new Map(),
    categories: new Map(),
    colors: new Map(),
    processors: new Map(),
    ram: new Map(),
    storage: new Map(),
  };
}

/** `16GB`, as the built-in options read; unitless values stay as they are. */
function attributeLabel(value: string, unit: string) {
  return unit ? `${value}${unit}` : value;
}

function flattenTree(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((node) => [node, ...flattenTree(node.children)]);
}

/**
 * Every category of every department, in menu order. A name already taken by
 * another category gets its department after it — "Accessories (Phones)" — so
 * each category keeps a label of its own.
 */
function categoryEntries(
  departments: Array<NavDepartment & { tree: CategoryNode[] }> | undefined,
): Map<string, string> {
  const entries = new Map<string, string>();
  for (const department of departments ?? []) {
    for (const category of flattenTree(department.tree)) {
      const label = entries.has(category.name)
        ? `${category.name} (${department.name})`
        : category.name;
      if (!entries.has(label)) entries.set(label, category.slug);
    }
  }
  return entries;
}

function attributeEntries(facet: AttributeFacet | undefined) {
  const entries = new Map<string, string>();
  for (const value of facet?.values ?? []) {
    entries.set(attributeLabel(value.value_text, facet?.unit ?? ""), value.id);
  }
  return entries;
}

/** Swatch-displayed values that have a colour; a value without one has no dot. */
function colorEntries(attributes: AttributeFacet[]) {
  const names = new Map<string, string>();
  const ids = new Map<string, string[]>();
  for (const facet of attributes) {
    if (facet.display_as !== "swatch") continue;
    for (const value of facet.values) {
      if (!value.swatch_hex) continue;
      if (!names.has(value.swatch_hex)) {
        names.set(value.swatch_hex, value.value_text);
      }
      ids.set(value.swatch_hex, [
        ...(ids.get(value.swatch_hex) ?? []),
        value.id,
      ]);
    }
  }
  return { names, ids };
}

/**
 * The panel's options and their lookup, from the listing's facets and the
 * navigation. Categories come from navigation (the listing has no category
 * facet); everything else from the facets, which are disjunctive, so a ticked
 * option stays listed.
 */
export function toFilterOptions(
  facets: Facets | null,
  departments: Array<NavDepartment & { tree: CategoryNode[] }> | undefined,
): { options: ExploreFilterOptions; lookup: FilterLookup } {
  const attributes = facets?.attributes ?? [];
  const byCode = (code: string) => attributes.find((a) => a.code === code);

  const brands = new Map(
    (facets?.brands ?? []).map((brand) => [brand.name, brand.slug]),
  );
  const categories = categoryEntries(departments);
  const colors = colorEntries(attributes);
  const groups = Object.fromEntries(
    Object.entries(ATTRIBUTE_GROUP_CODES).map(([group, code]) => [
      group,
      attributeEntries(byCode(code)),
    ]),
  ) as Record<AttributeGroup, Map<string, string>>;

  return {
    options: {
      brands: [...brands.keys()],
      categories: [...categories.keys()],
      colors: [...colors.names].map(([hex, name]) => ({ name, hex })),
      releaseYears: (facets?.release_years ?? []).map((entry) => entry.year),
      processors: [...groups.processors.keys()],
      ram: [...groups.ram.keys()],
      storage: [...groups.storage.keys()],
    },
    lookup: {
      brands,
      categories,
      colors: colors.ids,
      ...groups,
    },
  };
}

/** Appends the ticked entries `listed` lacks, keeping the facet's order. */
function withTicked<T>(listed: T[], ticked: T[]): T[] {
  return [...listed, ...ticked.filter((item) => !listed.includes(item))];
}

/**
 * Keeps every ticked option in the panel. A facet narrows with the other
 * filters — RAM, storage and processor vanish under a category without them, a
 * brand under a category it does not make — and an option no longer listed
 * could not be unticked while it still filtered the grid.
 */
export function withTickedOptions(
  options: ExploreFilterOptions,
  filters: ExploreFilters,
): ExploreFilterOptions {
  const listedHexes = options.colors.map((color) => color.hex);
  return {
    ...options,
    brands: withTicked(options.brands, filters.brands),
    categories: withTicked(options.categories, filters.categories),
    colors: [
      ...options.colors,
      ...filters.colors
        .filter((hex) => !listedHexes.includes(hex))
        .map((hex) => ({ name: hex, hex })),
    ],
    releaseYears: withTicked(options.releaseYears, filters.releaseYears),
    processors: withTicked(options.processors, filters.processors),
    ram: withTicked(options.ram, filters.ram),
    storage: withTicked(options.storage, filters.storage),
  };
}

/**
 * Adds `next` to `previous`, so a label resolved once stays resolved while the
 * facets of a later response no longer list it.
 */
export function mergeLookup(
  previous: FilterLookup,
  next: FilterLookup,
): FilterLookup {
  const merge = <V>(a: Map<string, V>, b: Map<string, V>) =>
    new Map([...a, ...b]);
  return {
    brands: merge(previous.brands, next.brands),
    categories: merge(previous.categories, next.categories),
    colors: merge(previous.colors, next.colors),
    processors: merge(previous.processors, next.processors),
    ram: merge(previous.ram, next.ram),
    storage: merge(previous.storage, next.storage),
  };
}

/* -------------------------------------------------------------------------- */
/* Query                                                                      */
/* -------------------------------------------------------------------------- */

/** The listing rejects more distinct `release_years` than this. */
export const MAX_RELEASE_YEARS = 10;

/** The toolbar's sort menu → the API's `ordering`. */
export const SORT_ORDERING: Record<SortOption, Ordering> = {
  release_date: "newest",
  price_asc: "price_asc",
  price_desc: "price_desc",
  rating: "rating",
  popularity: "popular",
};

/** The scope a page fixes outside the panel: from the URL, or a collection. */
export interface ListingScope {
  category?: string;
  department?: string;
  /** Brand slugs not yet shown as ticked in the panel. */
  brands?: string[];
  collection?: string;
}

function resolve(labels: string[], map: Map<string, string>): string[] {
  return labels
    .map((label) => map.get(label))
    .filter((id): id is string => id !== undefined);
}

export interface ListingState {
  search: string;
  filters: ExploreFilters;
  sort: SortOption;
  page: number;
  scope: ListingScope;
  /**
   * The collection page keeps the collection's own order while the sort menu is
   * on its default, so `ordering` is left out then.
   */
  defaultSortIsCurated?: boolean;
}

/**
 * The listing request for the page's state.
 *
 * - Categories (D3): the API takes one, so the most recently ticked wins; the
 *   page's scope category applies when none is ticked, and a department only
 *   when no category does.
 * - Colours, processors, RAM and storage are attribute-value ids, OR within an
 *   attribute and AND across them — what the API does with `values`.
 * - The price range is sent only once moved off its full span.
 */
export function toProductQuery(
  state: ListingState,
  lookup: FilterLookup,
): ProductQuery {
  const { filters, scope } = state;

  const ticked = resolve(filters.categories, lookup.categories);
  const category = ticked.at(-1) ?? scope.category;

  const brands = [
    ...new Set([
      ...resolve(filters.brands, lookup.brands),
      ...(scope.brands ?? []),
    ]),
  ];

  const values = [
    ...filters.colors.flatMap((hex) => lookup.colors.get(hex) ?? []),
    ...resolve(filters.processors, lookup.processors),
    ...resolve(filters.ram, lookup.ram),
    ...resolve(filters.storage, lookup.storage),
  ];

  const [min, max] = filters.priceRange;
  const keepCurated =
    state.defaultSortIsCurated && state.sort === "release_date";

  return {
    category,
    department: category ? undefined : scope.department,
    collection: scope.collection,
    brands,
    values,
    release_years: filters.releaseYears,
    price_min: min > 0 ? String(min) : undefined,
    price_max: max < PRICE_MAX ? String(max) : undefined,
    ordering: keepCurated ? undefined : SORT_ORDERING[state.sort],
    q: state.search.trim() || undefined,
    page: state.page,
    page_size: PAGE_SIZE,
    include_facets: true,
  };
}

/* -------------------------------------------------------------------------- */
/* URL state                                                                  */
/* -------------------------------------------------------------------------- */

/** Comma-separated slugs from a URL param. */
function slugList(value: string | null): string[] {
  return (value ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean);
}

/**
 * What a link to `/explore` asks for: a category, department or brands by slug
 * (the live menus), or a search term and a brand name (the built-in ones).
 * Shared by the page and its server render, so both ask the same first query.
 */
export function stateFromParams(params: { get(name: string): string | null }) {
  const brand = params.get(EXPLORE_BRAND_PARAM);
  return {
    search: params.get(EXPLORE_QUERY_PARAM) ?? "",
    filters: brand ? { ...DEFAULT_FILTERS, brands: [brand] } : DEFAULT_FILTERS,
    scope: {
      category: params.get(EXPLORE_CATEGORY_PARAM) ?? undefined,
      department: params.get(EXPLORE_DEPARTMENT_PARAM) ?? undefined,
      brands: slugList(params.get(EXPLORE_BRANDS_PARAM)),
    } satisfies ListingScope,
  };
}
