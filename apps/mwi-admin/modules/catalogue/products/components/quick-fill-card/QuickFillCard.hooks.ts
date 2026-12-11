"use client";

import { useRef, useState } from "react";

import { useMutation, useQueries } from "@tanstack/react-query";

import { useFormInstance } from "@peppermint/admin";

import { slugify } from "@/lib/slug";
import {
  attributeKeys,
  attributeValueKeys,
  listAttributeValues,
  listAttributes,
  useBrands,
  useCategoryTree,
  useDepartments,
  useProductTypes,
  type Attribute,
  type AttributeValue,
} from "@/modules/catalogue/taxonomy";

import type { ProductEditorValues } from "../../products.types";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import { newKey } from "../product-editor/ProductEditor.utils";
import type {
  DownloadInput,
  DownloadOutcome,
  FillCatalogue,
  FillPlan,
  FillReport,
} from "./QuickFillCard.types";
import {
  appendStaged,
  buildCatalogue,
  downloadAll,
  parseFill,
  planFill,
  stagedImage,
} from "./QuickFillCard.utils";

export interface FillCatalogueState {
  /** `null` until every list has arrived. */
  catalogue: FillCatalogue | null;
  isError: boolean;
}

/**
 * Everything the prompt lists and a paste is matched against: brands,
 * categories, and every product type's attributes and their values.
 *
 * Each list uses the taxonomy module's own query key, so these are the same
 * cache entries the editor's cards read — the attributes the Variants card
 * asks for after a paste are already here.
 */
export function useFillCatalogue(): FillCatalogueState {
  const brands = useBrands();
  const departments = useDepartments();
  const productTypes = useProductTypes();
  const { tree, flat } = useCategoryTree();

  const attributes = useQueries({
    queries: (productTypes.data ?? []).map((type) => ({
      queryKey: attributeKeys.list({ product_type: type.id }),
      queryFn: () => listAttributes(type.id),
    })),
    combine: (results) => ({
      data: results.flatMap((result) => result.data ?? []) as Attribute[],
      pending: results.some((result) => result.isPending),
      isError: results.some((result) => result.isError),
    }),
  });

  const values = useQueries({
    queries: attributes.data.map((attribute) => ({
      queryKey: attributeValueKeys.list({ attribute: attribute.id }),
      queryFn: () => listAttributeValues(attribute.id),
    })),
    combine: (results) => ({
      data: results.flatMap((result) => result.data ?? []) as AttributeValue[],
      pending: results.some((result) => result.isPending),
      isError: results.some((result) => result.isError),
    }),
  });

  const isError =
    brands.isError ||
    departments.isError ||
    productTypes.isError ||
    flat.isError ||
    attributes.isError ||
    values.isError;
  const ready =
    brands.data !== undefined &&
    departments.data !== undefined &&
    productTypes.data !== undefined &&
    flat.data !== undefined &&
    !attributes.pending &&
    !values.pending;

  return {
    isError,
    catalogue: ready
      ? buildCatalogue({
          brands: brands.data ?? [],
          tree,
          departments: departments.data ?? [],
          productTypes: productTypes.data ?? [],
          attributes: attributes.data,
          values: values.data,
        })
      : null,
  };
}

export interface QuickFillState {
  fill: (raw: string) => void;
  isFilling: boolean;
  error: string | null;
  report: FillReport | null;
}

/**
 * Reads a pasted answer into the form.
 *
 * The text, organisation, variants, specifications and filters land at once,
 * in one `setValues` — the operator sees the page fill. Images follow when
 * they have downloaded, appended with an updater so anything typed meanwhile
 * survives. An image link already downloaded once is not fetched again, so a
 * second paste does not stage duplicates.
 */
export function useQuickFill(catalogue: FillCatalogue | null): QuickFillState {
  const { form } = useFormInstance<ProductEditorValues>();
  const { product, holdFile } = useProductEditor();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<FillReport | null>(null);
  const downloaded = useRef(new Set<string>());
  const download = useMutation({
    mutationFn: ({ images, baseName }: DownloadInput) =>
      downloadAll(images, baseName),
  });

  const stage = (outcome: DownloadOutcome, plan: FillPlan) => {
    const staged = outcome.files.map(({ file, image }) => {
      const key = newKey("image");
      holdFile(key, file);
      downloaded.current.add(image.url);
      return stagedImage(key, file, image.alt);
    });
    if (staged.length > 0) {
      form.setFieldValue("images", (images) => appendStaged(images, staged));
    }
    setReport({
      filled: plan.filled,
      notes: plan.notes,
      imagesAdded: staged.length,
      failedImages: outcome.failed,
    });
  };

  const fill = (raw: string) => {
    if (!catalogue) return;
    const parsed = parseFill(raw);
    if (!parsed.ok) {
      setError(parsed.message);
      return;
    }
    setError(null);
    setReport(null);
    const plan = planFill(
      form.getValues(),
      parsed.payload,
      catalogue,
      product !== null,
    );
    form.setValues(plan.values);
    download.mutate(
      {
        images: plan.images.filter(
          (image) => !downloaded.current.has(image.url),
        ),
        baseName: slugify(plan.values.name) || "product",
      },
      { onSuccess: (outcome) => stage(outcome, plan) },
    );
  };

  return { fill, isFilling: download.isPending, error, report };
}
