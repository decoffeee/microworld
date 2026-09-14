"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ActionIcon } from "@mantine/core";
import { Spotlight, spotlight } from "@mantine/spotlight";
import type { SpotlightActionGroupData } from "@mantine/spotlight";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { NAV_CATEGORIES, NAV_PAGES } from "@/config/navigation";
import { LAYOUT } from "@/config/theme/tokens";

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

  const actions = useMemo<SpotlightActionGroupData[]>(() => {
    const categoryGroups = NAV_CATEGORIES.map((category) => ({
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
      {
        group: "Pages",
        actions: NAV_PAGES.map((page) => ({
          id: `page-${page.label}`,
          label: page.label,
          description: "Browse the full catalogue",
          onClick: () => router.push(page.href),
        })),
      },
      ...categoryGroups,
    ];
  }, [router]);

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
        actions={actions}
        limit={8}
        scrollable
        highlightQuery
        shortcut={["mod + K", "/"]}
        nothingFound="Nothing here. Try the explore page."
        searchProps={{
          leftSection: <MagnifyingGlassIcon />,
          placeholder: "Search laptops, components, accessories…",
        }}
      />
    </>
  );
}
