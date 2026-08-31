import type { VocabularyOption } from "../../classification.types";

export interface ClassificationFormFieldsProps {
  categories: VocabularyOption[];
  subcategories: VocabularyOption[];
  provinces: VocabularyOption[];
  districts: VocabularyOption[];
  serviceTypes: VocabularyOption[];
  /** True while any of the five vocabulary lists is still loading. */
  isLoadingVocabulary: boolean;
}
