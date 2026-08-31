import type {
  ClassificationField,
  ClassificationFormValues,
  PriorityLevel,
  SensitivityLevel,
} from "./classification.types";

/**
 * The vocabulary this tab is written in — kept out of the components so a
 * priority or sensitivity value never wears two labels in two places
 * (DESIGN.md §1.8), matching `registry.constants.ts`'s reasoning.
 */

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const SENSITIVITY_LABELS: Record<SensitivityLevel, string> = {
  normal: "Normal",
  sensitive: "Sensitive",
};

export const PRIORITY_OPTIONS = Object.entries(PRIORITY_LABELS).map(
  ([value, label]) => ({ value, label }),
);
export const SENSITIVITY_OPTIONS = Object.entries(SENSITIVITY_LABELS).map(
  ([value, label]) => ({ value, label }),
);

/** What a revision row's `field` names, in the form's own words. */
export const FIELD_LABELS: Record<ClassificationField, string> = {
  categoryId: "Category",
  subcategoryId: "Subcategory",
  provinceId: "Province",
  districtId: "District",
  municipality: "Municipality",
  ward: "Ward",
  serviceTypeId: "Service type",
  incidentDateBs: "Incident date (BS)",
  incidentDateAd: "Incident date (AD)",
  priority: "Priority",
  sensitivity: "Sensitivity",
  incidentLocation: "Incident location",
};

/**
 * A blank classification.
 *
 * `priority` defaults to `medium` and `sensitivity` to `normal` — the
 * unmarked middle of each scale — so a first assignment does not silently
 * flag something as high-priority or sensitive because a `Select` opened on
 * its first option. Choosing either extreme is then a deliberate act.
 */
export const EMPTY_CLASSIFICATION_FORM: ClassificationFormValues = {
  categoryId: "",
  subcategoryId: "",
  provinceId: "",
  districtId: "",
  municipality: "",
  ward: "",
  serviceTypeId: "",
  incidentDateBs: "",
  incidentDateAd: "",
  priority: "medium",
  sensitivity: "normal",
  incidentLocation: "",
};

/**
 * The floor under a priority/sensitivity change reason.
 *
 * Matches `packages/admin`'s `DEFAULT_REASON_MIN_LENGTH` — reused as a
 * literal rather than imported so this module does not have to know the
 * package's default changed if it ever does; the two are independent
 * decisions that happen to agree today.
 */
export const MINIMUM_REASON_LENGTH = 10;
