"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { useQueryClient, type QueryClient } from "@tanstack/react-query";

import {
  FormWrapper,
  ModuleErrorBoundary,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Box,
  Grid,
  Stack,
  Text,
  VisuallyHidden,
  modals,
  notifications,
} from "@peppermint/ui";

import { lowStockKeys, stockMovementKeys } from "@/modules/catalogue/stock";
import {
  attributeKeys,
  attributeValueKeys,
  flattenTree,
  useAttributes,
  useCategoryTree,
} from "@/modules/catalogue/taxonomy";

import * as api from "../../products.api";
import { SLUG_CHANGE_CONFIRM_TITLE } from "../../products.constants";
import { useProduct } from "../../products.hooks";
import { productKeys } from "../../products.keys";
import { saveProduct, type SaveOutcome } from "../../products.save";
import type {
  EditorSection,
  ProductAdminDetail,
  ProductEditorValues,
} from "../../products.types";
import { hasCoordinatedVariants } from "../../products.utils";
import { DetailsCard } from "../details-card";
import { EditorHeader } from "../editor-header";
import { FiltersCard } from "../filters-card";
import { MediaCard } from "../media-card";
import { OrganisationCard } from "../organisation-card";
import { QuickFillCard } from "../quick-fill-card";
import { RelatedCard } from "../related-card";
import { SaveBar } from "../save-bar";
import { SearchListingCard } from "../search-listing-card";
import { SpecificationsCard } from "../specifications-card";
import { StatusCard } from "../status-card";
import { VariantsCard } from "../variants-card";
import { WarrantyCard } from "../warranty-card";
import { ProductEditorContext } from "./ProductEditor.context";
import type {
  ProductEditorContextValue,
  ProductEditorProps,
  SectionErrors,
} from "./ProductEditor.types";
import {
  createEditorBridge,
  defaultAltText,
  emptyEditorValues,
  mergeUnsaved,
  toEditorValues,
  type EditorBridge,
} from "./ProductEditor.utils";

const SECTION_NAMES: Record<EditorSection, string> = {
  details: "Details",
  variants: "Variants",
  specifications: "Specifications",
  filters: "Filters",
  media: "Media",
  related: "Related products",
};

/**
 * A published record's slug is part of live URLs and no redirect exists, so
 * the save is confirmed. The promise settles on every way out of the modal.
 */
function confirmSlugChange(): Promise<boolean> {
  return new Promise((resolve) => {
    modals.openConfirmModal({
      title: SLUG_CHANGE_CONFIRM_TITLE,
      children: (
        <Text size="sm">
          Every link already shared to this product will show “not found”. Save
          anyway?
        </Text>
      ),
      labels: { confirm: "Change slug", cancel: "Keep editing" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: 16 } },
      onConfirm: () => resolve(true),
      onCancel: () => resolve(false),
      onClose: () => resolve(false),
    });
  });
}

/** Everything a save can have made stale, beyond the product's own detail. */
function invalidateAfterSave(queryClient: QueryClient, outcome: SaveOutcome) {
  void queryClient.invalidateQueries({ queryKey: productKeys.lists() });
  if (outcome.categoryChanged) {
    void queryClient.invalidateQueries({ queryKey: attributeKeys.lists() });
    void queryClient.invalidateQueries({
      queryKey: attributeValueKeys.lists(),
    });
  }
  if (outcome.stockChanged) {
    void queryClient.invalidateQueries({ queryKey: stockMovementKeys.all });
    void queryClient.invalidateQueries({ queryKey: lowStockKeys.all });
  }
}

function failureSummary(failures: SectionErrors): string {
  const names = (Object.keys(failures) as EditorSection[]).map(
    (section) => SECTION_NAMES[section],
  );
  return `Saved, except ${names.join(" and ")}. The card says why — fix it and save again.`;
}

function announceSaved(created: boolean, name: string) {
  notifications.show({
    color: "ink",
    title: created ? "Draft created" : "Saved",
    message: created
      ? `${name} is saved as a draft.`
      : "All changes are saved.",
  });
}

/**
 * The one-page product editor — `/catalogue/products/new` and `/[id]` both.
 *
 * ## One form, one Save, six endpoints
 *
 * Every field on the page lives in a single `FormWrapper`. Save hands the
 * values to `products.save.ts`, which writes only the sections that changed
 * and reports which landed. This component then **re-reads the product and
 * rebases the form on it**: the server's values become the dirty baseline,
 * and whatever was refused is laid back over them — so after a partial save
 * exactly the unsaved work is still dirty, still on screen, and the card that
 * owns it says why.
 *
 * ## `/new` does not navigate
 *
 * The first save creates the record and the address becomes
 * `/catalogue/products/<id>` through `history.replaceState` — the page is not
 * remounted. A new product whose images failed to upload therefore still has
 * them staged; a router push would have thrown them away with the component.
 *
 * ## Why there is no `FormShell`
 *
 * Its body is a fixed `md` container and its footer is Cancel / Submit. This
 * page is two columns with Publish in the header and Discard in the bar, so
 * it carries its own chrome (`EditorHeader`, `SaveBar`) over `FormWrapper`.
 */
export function ProductEditor({ initialProduct }: ProductEditorProps) {
  // `initial` is read once at mount (`FormWrapper`); the call site keys this
  // component by product id, so a different product is a different mount.
  const [initial] = useState<ProductEditorValues>(() =>
    initialProduct ? toEditorValues(initialProduct) : emptyEditorValues(),
  );
  const [bridge] = useState(createEditorBridge);

  return (
    <ModuleErrorBoundary moduleName="Product">
      <FormWrapper<ProductEditorValues>
        hasDirtCheck
        finalSubmitFn={bridge.save}
        initial={initial}
        validation={bridge.schemas}
      >
        <EditorBody
          bridge={bridge}
          initial={initial}
          initialProduct={initialProduct}
        />
      </FormWrapper>
    </ModuleErrorBoundary>
  );
}

interface EditorBodyProps {
  initialProduct: ProductAdminDetail | null;
  initial: ProductEditorValues;
  bridge: EditorBridge;
}

/**
 * Everything inside the form. It can read the form, so this is where the
 * save runs and where the page works out — from the category chosen *now*,
 * which on `/new` the server has never heard of — what the Variants and
 * Filters cards offer and what the schema demands.
 */
function EditorBody({ initialProduct, initial, bridge }: EditorBodyProps) {
  const queryClient = useQueryClient();
  const { form } = useFormInstance<ProductEditorValues>();
  const { isDirty } = useFormControls();
  const { tree } = useCategoryTree();

  const [productId, setProductId] = useState(initialProduct?.id ?? null);
  const live = useProduct(productId);
  const product = live.data ?? initialProduct;
  const [sectionErrors, setSectionErrors] = useState<SectionErrors>({});

  /** The form as last read from the server — what "changed" is measured against. */
  const baseline = useRef(initial);
  /** Staged image files, by draft key. Not form values — see `ImageDraft`. */
  const files = useRef(new Map<string, File>());
  const lastSaveOk = useRef(false);

  const categoryId = form.values.category;
  const productTypeId = useMemo(
    () =>
      flattenTree(tree).find((node) => node.id === categoryId)?.product_type ??
      null,
    [tree, categoryId],
  );
  const attributes = useAttributes(productTypeId);

  const axisAttributes = useMemo(
    () => (attributes.data ?? []).filter((row) => row.is_variant_axis),
    [attributes.data],
  );
  const facetAttributes = useMemo(
    () => (attributes.data ?? []).filter((row) => !row.is_variant_axis),
    [attributes.data],
  );
  const attributesPending = Boolean(categoryId) && !attributes.data;
  const categoryMoveBlocked =
    product !== null &&
    productTypeId !== null &&
    productTypeId !== product.product_type &&
    hasCoordinatedVariants(product.variants);

  const rebase = (
    fresh: ProductAdminDetail,
    values: ProductEditorValues,
    outcome: SaveOutcome,
  ) => {
    const server = toEditorValues(fresh);
    const failed = new Set(outcome.failedKeys.images);
    for (const image of values.images) {
      if (image.id === null && !failed.has(image.key)) {
        if (image.previewUrl) URL.revokeObjectURL(image.previewUrl);
        files.current.delete(image.key);
      }
    }
    form.setValues(mergeUnsaved(server, values, outcome));
    form.resetDirty(server);
    baseline.current = server;
  };

  const handleSave = async (values: ProductEditorValues) => {
    lastSaveOk.current = false;
    setSectionErrors({});

    const slugChangesLive =
      product?.status === "published" && values.slug !== baseline.current.slug;
    if (slugChangesLive && !(await confirmSlugChange())) {
      return {
        ok: false,
        message: "Nothing was saved — the slug was left as it was.",
      };
    }

    const runtime = bridge.getRuntime();
    const outcome = await saveProduct({
      productId,
      baseline: baseline.current,
      values,
      axisIds: runtime.axisIds,
      facetIds: runtime.facetIds,
      fileFor: (key) => files.current.get(key),
      altTextFor: (position) => defaultAltText(values.name, position),
    });

    // The record itself was refused: nothing else was attempted.
    if (outcome.productId === null || outcome.failures.details) {
      setSectionErrors(outcome.failures);
      form.setErrors(outcome.fieldErrors);
      return {
        ok: false,
        message: `Nothing was saved. ${outcome.failures.details ?? ""}`.trim(),
      };
    }

    let fresh: ProductAdminDetail;
    try {
      fresh = await api.getProduct(outcome.productId);
    } catch {
      return {
        ok: false,
        message:
          "Your changes were sent, but the product could not be re-read. Reload the page before editing further.",
      };
    }
    queryClient.setQueryData(productKeys.detail(outcome.productId), fresh);
    invalidateAfterSave(queryClient, outcome);
    rebase(fresh, values, outcome);
    setSectionErrors(outcome.failures);

    if (outcome.created) {
      setProductId(outcome.productId);
      window.history.replaceState(
        null,
        "",
        `/catalogue/products/${outcome.productId}`,
      );
    }

    if (Object.keys(outcome.failures).length > 0) {
      return { ok: false, message: failureSummary(outcome.failures) };
    }
    lastSaveOk.current = true;
    announceSaved(outcome.created, fresh.name);
    return { ok: true };
  };

  // `FormWrapper` was handed the bridge before any of this existed; it reads
  // the latest of both at the moment it validates or submits.
  useEffect(() => {
    bridge.registerSave(handleSave);
    bridge.setRuntime({
      axisIds: axisAttributes.map((row) => row.id),
      facetIds: facetAttributes.map((row) => row.id),
      attributesReady: !attributesPending,
      categoryMoveBlocked,
    });
  });

  // Closing the tab with unsaved work asks first.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const discard = () => {
    for (const image of form.values.images) {
      if (image.previewUrl) URL.revokeObjectURL(image.previewUrl);
    }
    files.current.clear();
    form.reset();
    setSectionErrors({});
  };

  const context: ProductEditorContextValue = {
    product,
    productTypeId,
    axisAttributes,
    facetAttributes,
    attributesPending,
    categoryMoveBlocked,
    sectionErrors,
    holdFile: (key, file) => void files.current.set(key, file),
    releaseFile: (key) => void files.current.delete(key),
    discard,
    lastSaveSucceeded: () => lastSaveOk.current,
  };

  return (
    <ProductEditorContext.Provider value={context}>
      <VisuallyHidden component="h1">
        {product ? product.name : "New product"}
      </VisuallyHidden>
      {/* A column that fills the panel, so the save bar rests on the bottom
          edge even when the cards above it are short. */}
      <Box
        maw={1280}
        mx="auto"
        style={{ display: "flex", flexDirection: "column", flex: "1 0 auto" }}
        w="100%"
      >
        <Stack flex={1} gap="md" p="lg" pb={0}>
          <EditorHeader />
          <Grid align="flex-start" gap="md">
            <Grid.Col span={{ base: 12, lg: 8 }}>
              <Stack gap="md">
                <QuickFillCard />
                <DetailsCard />
                <MediaCard />
                <VariantsCard />
                <SpecificationsCard />
                <RelatedCard />
                <SearchListingCard />
              </Stack>
            </Grid.Col>
            <Grid.Col span={{ base: 12, lg: 4 }}>
              <Stack gap="md">
                <StatusCard />
                <OrganisationCard />
                <FiltersCard />
                <WarrantyCard />
              </Stack>
            </Grid.Col>
          </Grid>
        </Stack>
        <SaveBar />
      </Box>
    </ProductEditorContext.Provider>
  );
}
