"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";

import { ModalTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";

import { useRefetchAtWindowEdges } from "@/components";

import { HeroForm } from "./components/hero-form";
import { HeroHeaderActions } from "./components/hero-header-actions";
import { createHeroSlide, listHeroSlides, updateHeroSlide } from "./hero.api";
import { HERO_COLUMNS } from "./hero.columns";
import { HeroContext, type HeroContextValue } from "./hero.context";
import {
  useHeroSlides,
  useMoveHeroSlide,
  useReloadHeroSlides,
} from "./hero.hooks";
import { heroKeys } from "./hero.keys";
import type {
  HeroFormValues,
  HeroServerErrors,
  HeroSlideAdmin,
} from "./hero.types";
import {
  heroErrorCode,
  heroErrorDetails,
  heroRefusalFor,
  toHeroPayload,
} from "./hero.utils";

import "@peppermint/ui/styles/datatable.css";

const NO_SLIDES: HeroSlideAdmin[] = [];

/**
 * The home page's hero slides — `/storefront/hero`.
 *
 * A `ModalTableShell` over at most twenty rows: one request returns all of them,
 * so the shell runs in client mode and its toolbar is hidden. That is a choice,
 * not an omission — the hero list takes no `?q=`, and without a search box the
 * rows on screen are always the full list, which is what makes ↑/↓ safe.
 *
 * The shell owns create, edit, their notifications and the cache invalidation.
 * This component adds what it cannot: the header count and Add (disabled at the
 * cap, with the reason), the move, and the hand-off of a refused save's field
 * messages to the form.
 *
 * ### Output contract
 *
 * Loading, empty and request-failed are the shell's. Pending-mutation is the
 * modal's submit and the row menu's own notification; reorder waits on
 * `movePending`. Permission-denied is N/A — admin and superadmin may both do
 * everything here. Read-only and conflicting-edits are N/A — last write wins.
 */
export function ModuleHero() {
  const { data } = useHeroSlides();
  const rows = data?.rows ?? NO_SLIDES;
  const total = data?.total ?? 0;
  useRefetchAtWindowEdges(rows, heroKeys.lists());

  const { move, pending } = useMoveHeroSlide(rows);
  const reload = useReloadHeroSlides();
  const [serverErrors, setServerErrors] = useState<HeroServerErrors | null>(
    null,
  );

  /** Keeps a refusal for the form, and reloads when the list itself was stale. */
  const rememberFailure = useCallback(
    (error: unknown, submitted: HeroFormValues) => {
      const code = heroErrorCode(error);
      setServerErrors({ code, details: heroErrorDetails(error), submitted });
      if (code === "NOT_FOUND" || code === "CONTENT_HERO_FULL") reload();
    },
    [reload],
  );

  const createSlide = async (values: HeroFormValues) => {
    setServerErrors(null);
    try {
      return await createHeroSlide(toHeroPayload(values));
    } catch (error) {
      rememberFailure(error, values);
      throw error;
    }
  };

  const editSlide = async (values: HeroFormValues, record: HeroSlideAdmin) => {
    setServerErrors(null);
    try {
      return await updateHeroSlide(record.id, toHeroPayload(values));
    } catch (error) {
      rememberFailure(error, values);
      throw error;
    }
  };

  const context = useMemo<HeroContextValue>(
    () => ({
      rows,
      total,
      onMove: move,
      movePending: pending,
      serverErrors,
    }),
    [rows, total, move, pending, serverErrors],
  );

  return (
    <ModuleErrorBoundary moduleName="hero">
      <VisuallyHidden component="h1">Home hero</VisuallyHidden>
      <HeroContext.Provider value={context}>
        <ModalTableShell<HeroSlideAdmin, HeroFormValues>
          columns={HERO_COLUMNS}
          createFormComponent={HeroForm}
          createModalTitle="New slide"
          disableActions
          editFormComponent={HeroForm}
          editModalTitle="Edit slide"
          getErrorMessage={heroRefusalFor}
          headerRight={<HeroHeaderActions />}
          hideToolbar
          linkComponent={Link}
          moduleInfo={{
            name: "slide",
            label: "Home hero",
            description:
              "The slides at the top of the home page: a product, a video and a quote.",
          }}
          onCreateApi={createSlide}
          onCreateSuccess={() => setServerErrors(null)}
          onEditApi={editSlide}
          onEditSuccess={() => setServerErrors(null)}
          queryGetFn={listHeroSlides}
          queryKey={heroKeys.lists()}
        />
      </HeroContext.Provider>
    </ModuleErrorBoundary>
  );
}
