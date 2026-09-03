"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import type { DataTableShellTab } from "@peppermint/admin";
import { Anchor, Group, VisuallyHidden } from "@peppermint/ui";

// The table engine's stylesheet is opt-in: AppWrapper loads the core Mantine
// sheets, but not this one, so a route rendering a DataTableShell has to bring
// it. Without it the table renders unstyled.
import "@peppermint/ui/styles/datatable.css";

import { Pill } from "@/components";
import { useWatchOptions } from "@/modules/core/watches";

import { buildStoryColumns } from "./stories.columns";
import {
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
  STORY_TONES,
  TAB_STATUSES,
} from "./stories.constants";
import { fetchStoriesPage, storyKeys } from "./stories.hooks";
import type { Story } from "./stories.types";

/**
 * Stories — one real-world event each.
 *
 * **The question:** which stories are moving right now, for which watch, and
 * which one needs reading?
 *
 * The default order is loudest first, which is the opposite of the watches list
 * and for the opposite reason: this list is read to find what is happening, not
 * to look something up by name.
 *
 * **Mentions are never the headline.** The 24h count and the independent count
 * sit beside each other in every row, because one wire story carried fourteen
 * times is fifteen mentions and one story — and reporting only the first number
 * is exactly the incumbent's mistake.
 *
 * ### The deep link from a watch
 *
 * `/stories?watch=northwind` arrives from a watch's "Used in" tile. The filter
 * is forced rather than merely applied, so a tab switch cannot silently drop it
 * and leave the operator reading every story while the header still says one
 * watch. The header says which watch, and offers the way out.
 *
 * ### Output contract
 *
 * Loading, empty, no-results and request-failed are the shell's, wrapped in
 * `ModuleErrorBoundary`. There is no New button: stories are made by the machine
 * from the items a watch collects, and a create button would promise something
 * the product cannot do. Permission-denied is **N/A** — no roles.
 */
export function ModuleStories() {
  const searchParams = useSearchParams();
  const watchId = searchParams.get("watch");
  const { data: watchOptions = [] } = useWatchOptions();

  const columns = useMemo(
    () => buildStoryColumns(watchOptions),
    [watchOptions],
  );

  const tabs = useMemo<DataTableShellTab<Story>[]>(
    () => [
      { label: "All" },
      ...TAB_STATUSES.map((status) => ({
        label: STORY_TONES[status].label,
        filter: { status },
      })),
    ],
    [],
  );

  const watchName = watchOptions.find(
    (option) => option.value === watchId,
  )?.label;

  return (
    <ModuleErrorBoundary moduleName="stories">
      {/* Neither shell in this package emits a heading element. */}
      <VisuallyHidden component="h1">
        {watchName ? `Stories · ${watchName}` : "Stories"}
      </VisuallyHidden>
      <DataTableShell<Story>
        columns={columns}
        dataKey="rows"
        // Nothing on a story is a bulk act. The three things a person can do
        // live on the story page, on one item at a time.
        disableActions
        enableServerQuery
        // A create button would promise something the product cannot do.
        disableCreateButton
        forceFilters={watchId ? { watchId } : undefined}
        headerRight={
          watchId ? (
            <Group gap="xs" wrap="nowrap">
              <Pill>Watch · {watchName ?? watchId}</Pill>
              <Anchor component={Link} fz="xs" href="/stories">
                Show all
              </Anchor>
            </Group>
          ) : undefined
        }
        linkComponent={Link}
        moduleInfo={{
          name: "stories",
          label: "Stories",
          description:
            "One real-world event each. Mention counts live underneath and are never the headline.",
        }}
        paginationKey="meta"
        queryGetFn={async (params) => {
          const { rows, total } = await fetchStoriesPage(params);
          return { rows, meta: { total } };
        }}
        queryKey={storyKeys.lists()}
        searchPlaceholder={SEARCH_PLACEHOLDER}
        searchScopeLabel={SEARCH_SCOPE_LABEL}
        tabs={tabs}
      />
    </ModuleErrorBoundary>
  );
}

export default ModuleStories;
