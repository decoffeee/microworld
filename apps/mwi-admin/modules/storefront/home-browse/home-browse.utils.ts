import type { CategoryNode, Department } from "@/modules/catalogue/taxonomy";
import { fieldMessages, type ApiErrorDetails } from "@/lib/types";

import {
  CAP_REASON,
  EMPTY_HOME_SECTION_FORM,
  NOT_SHOWN_EMPTY,
  NOT_SHOWN_INACTIVE,
  SAVE_FALLBACK,
} from "./home-browse.constants";
import type {
  CategoryOption,
  HomeSectionAdmin,
  HomeSectionFormValues,
  HomeSectionServerErrors,
  HomeSectionWrite,
} from "./home-browse.types";

// ─── Form ↔ wire ─────────────────────────────────────────────────────────────

/** Form values from a row (edit) or nothing (create). */
export function toHomeSectionFormValues(
  section?: Partial<HomeSectionAdmin>,
): HomeSectionFormValues {
  if (!section) return { ...EMPTY_HOME_SECTION_FORM };
  return {
    category: section.category?.id ?? "",
    heading: section.heading ?? "",
    is_published: section.is_published ?? false,
  };
}

/** The request body. The heading is trimmed as the server will; `""` clears it. */
export function toHomeSectionPayload(
  values: HomeSectionFormValues,
): HomeSectionWrite {
  return {
    category: values.category,
    heading: values.heading.trim(),
    is_published: values.is_published,
  };
}

// ─── Categories ──────────────────────────────────────────────────────────────

const SEPARATOR = " › ";

/**
 * Every category with its path, keyed by id, in tree order (department, then
 * the tree's own order). A section may pin **any** category — a parent counts
 * its subcategories' products — and an inactive one, which is staged until it
 * and its department are active.
 */
export function buildCategoryOptions(
  tree: CategoryNode[],
  departments: Department[],
): Map<string, CategoryOption> {
  const departmentById = new Map(departments.map((row) => [row.id, row]));
  const options = new Map<string, CategoryOption>();

  const visit = (node: CategoryNode, ancestors: string[]) => {
    const department = departmentById.get(node.department);
    const departmentName = department?.name ?? "";
    const parentPath = [departmentName, ...ancestors]
      .filter(Boolean)
      .join(SEPARATOR);
    options.set(node.id, {
      id: node.id,
      name: node.name,
      parentPath,
      path: [parentPath, node.name].filter(Boolean).join(SEPARATOR),
      departmentId: node.department,
      departmentName,
      active: node.is_active && (department?.is_active ?? true),
    });
    node.children.forEach((child) => visit(child, [...ancestors, node.name]));
  };

  const byDepartmentOrder = [...tree].sort(
    (a, b) =>
      (departmentById.get(a.department)?.display_order ?? 0) -
      (departmentById.get(b.department)?.display_order ?? 0),
  );
  byDepartmentOrder.forEach((root) => visit(root, []));
  return options;
}

// ─── State ───────────────────────────────────────────────────────────────────

/**
 * Why a published section is not on the storefront, or `undefined` when it is
 * (or when the public read has not answered — `shown` is then `undefined`, and
 * no cause is claimed that was not checked).
 */
export function notShownReasonFor(
  section: HomeSectionAdmin,
  shown: Set<string> | undefined,
): string | undefined {
  if (!section.is_published) return undefined;
  if (!section.is_visible) return NOT_SHOWN_INACTIVE;
  if (shown && !shown.has(section.id)) return NOT_SHOWN_EMPTY;
  return undefined;
}

// ─── Errors ──────────────────────────────────────────────────────────────────

interface ApiErrorShape {
  response?: {
    data?: {
      error?: { code?: string; message?: string; details?: ApiErrorDetails };
    };
  };
}

function envelopeError(error: unknown) {
  return (error as ApiErrorShape | null | undefined)?.response?.data?.error;
}

/** The envelope's `error.code`, or `undefined` for a network failure. */
export function homeSectionErrorCode(error: unknown): string | undefined {
  return envelopeError(error)?.code;
}

/** The envelope's `error.details` — an open map, narrowed per code by callers. */
export function homeSectionErrorDetails(error: unknown): ApiErrorDetails {
  return envelopeError(error)?.details ?? {};
}

const CATEGORY_INVALID = "That category no longer exists. Choose another.";
const CATEGORY_TAKEN = "Already pinned — edit that tab instead.";

/** The notification sentence for a failed write. Branches on `error.code` only. */
export function homeSectionRefusalFor(error: unknown): string {
  switch (homeSectionErrorCode(error)) {
    case "CONTENT_HOME_SECTIONS_FULL":
      return CAP_REASON;
    case "CONTENT_HOME_SECTION_CATEGORY_INVALID":
      return CATEGORY_INVALID;
    case "CONTENT_HOME_SECTION_CATEGORY_TAKEN":
      return "That category is already pinned. Edit that tab instead.";
    case "NOT_FOUND":
      return "That tab was removed in the meantime. The list has been reloaded.";
    case "VALIDATION_ERROR": {
      const general = fieldMessages(
        homeSectionErrorDetails(error),
        "non_field_errors",
      );
      return general?.[0] ?? "Check the highlighted fields.";
    }
    default:
      return envelopeError(error)?.message || SAVE_FALLBACK;
  }
}

/**
 * The message for one field, or `undefined`.
 *
 * Shown only while the field still holds what was sent, so editing it clears
 * the refusal. `CONTENT_HOME_SECTIONS_FULL` files its text under
 * `details.category`, but the category is not what is wrong — that one is a
 * notification, never inline. The two category codes get this app's sentence.
 */
export function serverFieldError(
  errors: HomeSectionServerErrors | null,
  values: HomeSectionFormValues,
  field: keyof HomeSectionFormValues & string,
): string | undefined {
  if (!errors || errors.code === "CONTENT_HOME_SECTIONS_FULL") return undefined;
  if (values[field] !== errors.submitted[field]) return undefined;
  if (field === "category") {
    if (errors.code === "CONTENT_HOME_SECTION_CATEGORY_INVALID") {
      return CATEGORY_INVALID;
    }
    if (errors.code === "CONTENT_HOME_SECTION_CATEGORY_TAKEN") {
      return CATEGORY_TAKEN;
    }
  }
  return fieldMessages(errors.details, field)?.[0];
}
