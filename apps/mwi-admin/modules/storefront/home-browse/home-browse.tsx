"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";

import { ModalTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";

import { HomeBrowseForm } from "./components/home-browse-form";
import { HomeBrowseHeaderActions } from "./components/home-browse-header-actions";
import {
  createHomeSection,
  listHomeSections,
  updateHomeSection,
} from "./home-browse.api";
import { HOME_BROWSE_COLUMNS } from "./home-browse.columns";
import {
  HomeBrowseContext,
  type HomeBrowseContextValue,
} from "./home-browse.context";
import {
  useCategoryOptions,
  useHomeSections,
  useMoveHomeSection,
  useReloadHomeSections,
  useShownHomeSectionIds,
} from "./home-browse.hooks";
import { homeSectionKeys } from "./home-browse.keys";
import type {
  HomeSectionAdmin,
  HomeSectionFormValues,
  HomeSectionServerErrors,
} from "./home-browse.types";
import {
  homeSectionErrorCode,
  homeSectionErrorDetails,
  homeSectionRefusalFor,
  toHomeSectionPayload,
} from "./home-browse.utils";

import "@peppermint/ui/styles/datatable.css";

const NO_SECTIONS: HomeSectionAdmin[] = [];

/** Refusals whose cause may be a stale list (or, for the first, stale categories). */
const RELOAD_ON = new Set([
  "CONTENT_HOME_SECTION_CATEGORY_INVALID",
  "CONTENT_HOME_SECTION_CATEGORY_TAKEN",
  "CONTENT_HOME_SECTIONS_FULL",
  "NOT_FOUND",
]);

/**
 * The categories pinned to the storefront home's "Browse" tabs —
 * `/storefront/browse`.
 *
 * The hero module's shape: a `ModalTableShell` over at most twelve rows, one
 * request, client mode, toolbar hidden (no `?q=`, and without a search box ↑/↓
 * always act on the full list). It adds what the shell cannot: the `n / 12`
 * count and "Pin category", the move, the storefront's own read (the only
 * source for "no listed products"), and the hand-off of refusals to the form.
 *
 * ### Output contract
 *
 * Loading, empty and request-failed are the shell's. The public read failing
 * leaves `shown` undefined: no "no products" cause is claimed, nothing else
 * changes. Pending-mutation is the modal's Save, the row menu's notification
 * and `movePending`. Permission-denied is N/A — admin and superadmin may both
 * do everything here. Read-only and conflicting edits are N/A — last write wins.
 */
export function ModuleHomeBrowse() {
  const { data } = useHomeSections();
  const rows = data?.rows ?? NO_SECTIONS;
  const total = data?.total ?? 0;

  const { data: shown } = useShownHomeSectionIds();
  const categories = useCategoryOptions();
  const { move, pending } = useMoveHomeSection(rows);
  const reload = useReloadHomeSections();
  const [serverErrors, setServerErrors] =
    useState<HomeSectionServerErrors | null>(null);

  /** Keeps a refusal for the form, and reloads when the list itself was stale. */
  const rememberFailure = useCallback(
    (error: unknown, submitted: HomeSectionFormValues) => {
      const code = homeSectionErrorCode(error);
      setServerErrors({
        code,
        details: homeSectionErrorDetails(error),
        submitted,
      });
      if (code && RELOAD_ON.has(code)) {
        reload({
          categories: code === "CONTENT_HOME_SECTION_CATEGORY_INVALID",
        });
      }
    },
    [reload],
  );

  const pin = async (values: HomeSectionFormValues) => {
    setServerErrors(null);
    try {
      return await createHomeSection(toHomeSectionPayload(values));
    } catch (error) {
      rememberFailure(error, values);
      throw error;
    }
  };

  const edit = async (
    values: HomeSectionFormValues,
    record: HomeSectionAdmin,
  ) => {
    setServerErrors(null);
    try {
      return await updateHomeSection(record.id, toHomeSectionPayload(values));
    } catch (error) {
      rememberFailure(error, values);
      throw error;
    }
  };

  /** A save may change what the storefront shows — re-read it with the list. */
  const saved = () => {
    setServerErrors(null);
    reload();
  };

  const clearServerErrors = useCallback(() => setServerErrors(null), []);

  const context = useMemo<HomeBrowseContextValue>(
    () => ({
      rows,
      total,
      shown,
      categories: categories.options,
      categoriesLoading: categories.isLoading,
      onMove: move,
      movePending: pending,
      serverErrors,
      clearServerErrors,
    }),
    [
      rows,
      total,
      shown,
      categories,
      move,
      pending,
      serverErrors,
      clearServerErrors,
    ],
  );

  return (
    <ModuleErrorBoundary moduleName="home-browse">
      <VisuallyHidden component="h1">Home browse</VisuallyHidden>
      <HomeBrowseContext.Provider value={context}>
        <ModalTableShell<HomeSectionAdmin, HomeSectionFormValues>
          columns={HOME_BROWSE_COLUMNS}
          createFormComponent={HomeBrowseForm}
          createModalTitle="Pin a category"
          disableActions
          editFormComponent={HomeBrowseForm}
          editModalTitle="Edit tab"
          getErrorMessage={homeSectionRefusalFor}
          headerRight={<HomeBrowseHeaderActions />}
          hideToolbar
          linkComponent={Link}
          moduleInfo={{
            name: "tab",
            label: "Home browse",
            description:
              "The category tabs on the home page's Browse section, in order. With none published, shoppers don't see the section.",
          }}
          onCreateApi={pin}
          onCreateSuccess={saved}
          onEditApi={edit}
          onEditSuccess={saved}
          queryGetFn={listHomeSections}
          queryKey={homeSectionKeys.lists()}
        />
      </HomeBrowseContext.Provider>
    </ModuleErrorBoundary>
  );
}
