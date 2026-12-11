"use client";

import { useState } from "react";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Stack, Tabs, Text, Title } from "@peppermint/ui";
import {
  SealCheckIcon,
  SquaresFourIcon,
  TreeStructureIcon,
} from "@peppermint/ui/icons";
import { CubeIcon } from "@peppermint/ui/icons";
import "@peppermint/ui/styles/carousel.css";

import {
  TAB_BRANDS,
  TAB_CATEGORIES,
  TAB_DEPARTMENTS,
  TAB_TYPES,
  TAXONOMY_HEADING,
  TAXONOMY_LEAD,
} from "./taxonomy.constants";
import { BrandsTab } from "./components/brands-tab";
import { CategoriesTab } from "./components/categories-tab";
import { DepartmentsTab } from "./components/departments-tab";
import { TypesTab } from "./components/types-tab";

const ICON = 14;

type TabKey = "departments" | "categories" | "brands" | "types";

/**
 * `/catalogue` — the catalogue's structure.
 *
 * **The question:** how is the shop organised, and where can a product actually
 * live?
 *
 * Six resources on one route, in four tabs. Everything a product hangs off is
 * here, and `inventory`'s own dependency order (§6) is the reason it is one
 * screen: a category needs a department, a leaf category needs a product type,
 * an attribute needs a product type, a value needs an attribute. Split across
 * four routes, building a catalogue would be four navigations per decision.
 *
 * ## Four tabs, not six
 *
 * | Tab | Resources | Shape |
 * | --- | --- | --- |
 * | Departments | `departments/` | `ModalTableShell` |
 * | Categories | `categories/` | **department shelves of category cards** |
 * | Brands | `brands/` | `ModalTableShell` |
 * | Product types | `product-types/` + `attributes/` + `attribute-values/` | **master-detail** |
 *
 * The last tab is why the count is four. `attributes/` is filtered by
 * `?product_type=` and `attribute-values/` by `?attribute=`, so as sibling tabs
 * they would each demand a selector before showing anything — and the one
 * decision that matters, **axis versus facet**, is made relative to a type's
 * other attributes. `AttributePanel` has the full reasoning.
 *
 * ## Why this module is `[CUSTOM]`
 *
 * Two of the four tabs are not tables, so no single shell fits. The flat two use
 * `ModalTableShell` *inside* this host, which is the point of the tag: compose,
 * do not reach for a shell that cannot render a tree.
 *
 * ## The tab lives in component state, not the URL
 *
 * `/catalogue` is one route by design — the confirmed surface decision — and a
 * `?tab=` param would make four bookmarkable addresses out of a screen whose
 * whole argument is that it is one place. The operator's position inside it is
 * not a destination.
 *
 * ## Every list here is unpaginated
 *
 * All six endpoints return a bare array with `meta: {}`. There is no
 * `listParams`, no `page_size`, and no out-of-range-page handling in this
 * module — `lib/pagination.ts` exists for the four endpoints in the whole
 * backend that paginate, and none is here.
 *
 * ### Output contract
 *
 * Every state is each tab's own, and deliberately so: four independent surfaces
 * with four independent failures. Loading, empty, no-results, request-failed,
 * pending-mutation and permission-denied are all handled inside a tab, because a
 * failed brand list must not blank the tree. Read-only and archived are N/A —
 * there is no read-only mode here, and `is_active` is a field, not a lifecycle.
 */
export function ModuleTaxonomy() {
  const [tab, setTab] = useState<TabKey>("categories");

  return (
    <ModuleErrorBoundary moduleName="Catalogue structure" resetKeys={[tab]}>
      <Stack gap="md" p="lg">
        <Stack gap={4}>
          <Title order={1} size="h3">
            {TAXONOMY_HEADING}
          </Title>
          <Text c="dimmed" size="sm">
            {TAXONOMY_LEAD}
          </Text>
        </Stack>

        <Tabs
          onChange={(value) => setTab((value as TabKey) ?? "categories")}
          value={tab}
        >
          <Tabs.List>
            {/* Categories leads. It is the tab the operator returns to — the
                others are set up once and then left alone. */}
            <Tabs.Tab
              leftSection={<TreeStructureIcon size={ICON} />}
              value="categories"
            >
              {TAB_CATEGORIES}
            </Tabs.Tab>
            <Tabs.Tab
              leftSection={<SquaresFourIcon size={ICON} />}
              value="departments"
            >
              {TAB_DEPARTMENTS}
            </Tabs.Tab>
            <Tabs.Tab leftSection={<CubeIcon size={ICON} />} value="types">
              {TAB_TYPES}
            </Tabs.Tab>
            <Tabs.Tab
              leftSection={<SealCheckIcon size={ICON} />}
              value="brands"
            >
              {TAB_BRANDS}
            </Tabs.Tab>
          </Tabs.List>

          {/* `keepMounted={false}`: each panel owns queries and, for two of
              them, a `DataTableShell` with its own persisted state. Keeping all
              four mounted would fetch six lists on first paint and leave three
              tables' worth of state alive behind a tab nobody is looking at. */}
          <Tabs.Panel keepMounted={false} pt="md" value="categories">
            <CategoriesTab />
          </Tabs.Panel>
          <Tabs.Panel keepMounted={false} pt="md" value="departments">
            <DepartmentsTab />
          </Tabs.Panel>
          <Tabs.Panel keepMounted={false} pt="md" value="types">
            <TypesTab />
          </Tabs.Panel>
          <Tabs.Panel keepMounted={false} pt="md" value="brands">
            <BrandsTab />
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </ModuleErrorBoundary>
  );
}

export default ModuleTaxonomy;
