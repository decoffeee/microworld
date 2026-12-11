import type {
  Attribute,
  AttributeValue,
  Brand,
} from "@/modules/catalogue/taxonomy";

import type { ProductEditorValues } from "../../products.types";

/** One attribute of a product type, with every value it can take. */
export interface FillAttribute {
  attribute: Attribute;
  values: AttributeValue[];
}

export interface FillProductType {
  id: string;
  name: string;
  /** Variant-axis attributes — what a variant row is picked by. */
  axes: FillAttribute[];
  /** Every other attribute — the Filters card's fields. */
  facets: FillAttribute[];
}

/** A category a product can be filed under: active, and bound to a type. */
export interface FillCategory {
  id: string;
  name: string;
  /** `Department > Parent > Leaf` — what the prompt lists and Claude copies back. */
  path: string;
  productTypeId: string;
}

/** The shop's vocabulary: what the prompt lists and what a paste is matched against. */
export interface FillCatalogue {
  brands: Brand[];
  categories: FillCategory[];
  productTypes: FillProductType[];
}

export interface FillImage {
  url: string;
  alt: string;
}

/** What a paste changes, before any image has been downloaded. */
export interface FillPlan {
  values: ProductEditorValues;
  images: FillImage[];
  /** What was filled, for the summary line — `"Variants (3)"`. */
  filled: string[];
  /** Each thing the operator still has to do by hand, as one sentence. */
  notes: string[];
}

export interface DownloadInput {
  images: FillImage[];
  /** File names become `<baseName>-<n>.<ext>`. */
  baseName: string;
}

export interface FailedImage {
  url: string;
  reason: string;
}

/** The downloads, split; never a rejection. */
export interface DownloadOutcome {
  files: { file: File; image: FillImage }[];
  failed: FailedImage[];
}

/** What the card reports after a paste. */
export interface FillReport {
  filled: string[];
  notes: string[];
  imagesAdded: number;
  failedImages: FailedImage[];
}

export interface FillReportViewProps {
  report: FillReport;
}
