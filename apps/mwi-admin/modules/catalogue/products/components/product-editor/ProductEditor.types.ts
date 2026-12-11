import type { Attribute } from "@/modules/catalogue/taxonomy";

import type { EditorSection, ProductAdminDetail } from "../../products.types";

export interface ProductEditorProps {
  /** The saved record on `/[id]`; `null` on `/new`. */
  initialProduct: ProductAdminDetail | null;
}

export type SectionErrors = Partial<Record<EditorSection, string>>;

/** What the cards read that is not a form value. */
export interface ProductEditorContextValue {
  /** The saved record as last read, or `null` before the first save. */
  product: ProductAdminDetail | null;
  /** The product type of the category **currently chosen in the form**. */
  productTypeId: string | null;
  axisAttributes: Attribute[];
  facetAttributes: Attribute[];
  /** A category is chosen and its attributes have not arrived yet. */
  attributesPending: boolean;
  /** A saved product is being moved to another type while variants carry options. */
  categoryMoveBlocked: boolean;
  /** One sentence per card that kept unsaved work after the last save. */
  sectionErrors: SectionErrors;
  /** Staged image files live outside the form — see `ImageDraft`. */
  holdFile: (key: string, file: File) => void;
  releaseFile: (key: string) => void;
  /** Throws away every unsaved edit and staged file. */
  discard: () => void;
  /** True when the last Save click ended with everything saved. */
  lastSaveSucceeded: () => boolean;
}
