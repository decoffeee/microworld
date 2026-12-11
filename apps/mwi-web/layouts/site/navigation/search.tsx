"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ActionIcon,
  Button,
  Spotlight,
  spotlight,
  useDebouncedValue,
} from "@peppermint/ui";
import type { SpotlightActionGroupData } from "@peppermint/ui";
import { MagnifyingGlassIcon } from "@peppermint/ui/icons";

import { NAV_PAGES, exploreHref, exploreScopeHref } from "@/config/navigation";
import { LAYOUT } from "@/config/theme/tokens";
import {
  productHref,
  useAutocomplete,
  type Autocomplete,
} from "@/modules/catalogue";
import { useNavCategories } from "./navigation.hooks";

/**
 * Autocomplete waits for a pause in typing: `storefront_search` allows 60
 * requests a minute per IP, shared by everyone behind one NAT.
 */
const AUTOCOMPLETE_DEBOUNCE_MS = 250;

/**
 * The catalogue's suggestions for the typed term, as spotlight groups. Each
 * action carries the term as a keyword so the spotlight's own filter keeps it —
 * the server's typo-tolerant matches need not contain the term.
 */
function autocompleteGroups(
  term: string,
  suggestions: Autocomplete | undefined,
  go: (href: string) => void,
): SpotlightActionGroupData[] {
  if (!suggestions) return [];

  const groups: SpotlightActionGroupData[] = [
    {
      group: "Products",
      actions: suggestions.products.map((product) => ({
        id: `ac-product-${product.slug}`,
        label: product.name,
        keywords: [term],
        onClick: () => go(productHref(product)),
      })),
    },
    {
      group: "Categories",
      actions: suggestions.categories.map((category) => ({
        id: `ac-category-${category.slug}`,
        label: category.name,
        keywords: [term],
        onClick: () => go(exploreScopeHref({ category: category.slug })),
      })),
    },
    {
      group: "Brands",
      actions: suggestions.brands.map((brand) => ({
        id: `ac-brand-${brand.slug}`,
        label: brand.name,
        keywords: [term],
        onClick: () => go(exploreScopeHref({ brands: [brand.slug] })),
      })),
    },
  ];

  return groups.filter((group) => group.actions.length > 0);
}

interface NavSearchProps {
  /** Matches the nav's over-hero state so the trigger stays legible. */
  transparent: boolean;
}

/**
 * Search trigger plus the Spotlight itself. Every quick option in the nav's
 * category menus is also a spotlight action, so the whole catalogue is
 * reachable from the keyboard with mod + K.
 */
export function NavSearch({ transparent }: NavSearchProps) {
  const router = useRouter();
  const navCategories = useNavCategories();
  const [query, setQuery] = useState("");
  const [debouncedQuery] = useDebouncedValue(query, AUTOCOMPLETE_DEBOUNCE_MS);
  const { data: suggestions } = useAutocomplete(debouncedQuery);

  const term = query.trim();

  const actions = useMemo<SpotlightActionGroupData[]>(() => {
    /**
     * Listed first so it is the action the spotlight preselects: Enter without
     * arrowing to a suggestion searches the explore page for the typed term.
     */
    const searchGroup: SpotlightActionGroupData[] = term
      ? [
          {
            group: "Search",
            actions: [
              {
                id: "search-explore",
                label: `Search for "${term}"`,
                description: "See every match on the explore page",
                keywords: [term],
                leftSection: <MagnifyingGlassIcon />,
                onClick: () => router.push(exploreHref(term)),
              },
            ],
          },
        ]
      : [];

    const categoryGroups = navCategories.map((category) => ({
      group: category.label,
      actions: category.columns.flatMap((column) =>
        column.links.map((link) => ({
          id: `${category.id}-${column.title}-${link.label}`,
          label: link.label,
          description: `${category.label} · ${column.title}`,
          keywords: [category.label, column.title],
          onClick: () => router.push(link.href),
        })),
      ),
    }));

    return [
      ...searchGroup,
      ...autocompleteGroups(debouncedQuery.trim(), suggestions, (href) =>
        router.push(href),
      ),
      {
        group: "Pages",
        actions: NAV_PAGES.map((page) => ({
          id: `page-${page.label}`,
          label: page.label,
          description: page.description ?? "Browse the full catalogue",
          onClick: () => router.push(page.href),
        })),
      },
      ...categoryGroups,
    ];
  }, [router, navCategories, term, debouncedQuery, suggestions]);

  const handleSearch = () => {
    spotlight.close();
    router.push(exploreHref(term));
  };

  return (
    <>
      <ActionIcon
        variant="subtle"
        color={transparent ? "gray.0" : "dark"}
        h={LAYOUT.navHeight}
        aria-label="Search the catalogue"
        onClick={spotlight.open}
      >
        <MagnifyingGlassIcon weight="bold" />
      </ActionIcon>

      <Spotlight
        query={query}
        onQueryChange={setQuery}
        actions={actions}
        limit={8}
        scrollable
        highlightQuery
        shortcut={["mod + K", "/"]}
        nothingFound="Nothing here. Try the explore page."
        searchProps={{
          leftSection: <MagnifyingGlassIcon />,
          placeholder: "Search laptops, components, accessories…",
          rightSection: (
            <Button size="xs" disabled={!term} onClick={handleSearch}>
              Search
            </Button>
          ),
          rightSectionWidth: 96,
          rightSectionPointerEvents: "all",
        }}
      />
    </>
  );
}
