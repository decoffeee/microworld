import { fieldMessages } from "@/lib/types";

import {
  BODY_UNSAFE_FALLBACK,
  SLUG_TAKEN_MESSAGE,
  policyPagesErrorCode,
  policyPagesErrorDetails,
} from "./policy-pages.constants";
import type {
  PageAdmin,
  PageCreate,
  PageState,
  PageUpdate,
  PolicyPageFieldName,
  PolicyPageFormValues,
  SetFieldError,
} from "./policy-pages.types";

export const EMPTY_POLICY_PAGE_FORM: PolicyPageFormValues = {
  title: "",
  slug: "",
  body: "",
  seo_title: "",
  seo_description: "",
};

const FORM_FIELDS: PolicyPageFieldName[] = [
  "title",
  "slug",
  "body",
  "seo_title",
  "seo_description",
];

export function pageState(page: { is_published: boolean }): PageState {
  return page.is_published ? "published" : "draft";
}

/**
 * The server record as form values. Dirty state is compared against the
 * **response** — the server NFC-normalises and trims — so the editor remounts
 * from the saved record rather than keeping what was typed.
 */
export function toFormValues(page: PageAdmin): PolicyPageFormValues {
  return {
    title: page.title,
    slug: page.slug,
    body: page.body,
    seo_title: page.seo_title,
    seo_description: page.seo_description,
  };
}

/** Everything the form owns, trimmed. `is_published` is never part of a save. */
export function toPageUpdate(values: PolicyPageFormValues): PageUpdate {
  return {
    title: values.title.trim(),
    slug: values.slug.trim(),
    body: values.body.trim(),
    seo_title: values.seo_title.trim(),
    seo_description: values.seo_description.trim(),
  };
}

/** A create is always a draft — the server default — so `is_published` is left off. */
export function toPageCreate(values: PolicyPageFormValues): PageCreate {
  return {
    title: values.title.trim(),
    slug: values.slug.trim(),
    body: values.body.trim(),
    seo_title: values.seo_title.trim(),
    seo_description: values.seo_description.trim(),
  };
}

/**
 * The editor's `key`. `initial` is read once at mount, so the form must remount
 * when the saved record changes — but **not** when only `is_published` flips
 * (a header Publish must not throw away unsaved edits). Title/body changes move
 * `last_updated_at`; slug and SEO edits do not, so they are in the key too.
 */
export function editorKey(page: PageAdmin): string {
  return [
    page.id,
    page.last_updated_at,
    page.slug,
    page.seo_title,
    page.seo_description,
  ].join("|");
}

/**
 * Lands a failed save's server errors on the fields that own them.
 *
 * - `CONTENT_PAGE_SLUG_TAKEN` (409) → the slug field.
 * - `CONTENT_PAGE_BODY_UNSAFE` (400) → under the body, `details.body` verbatim.
 * - `VALIDATION_ERROR` → each field named in `details`.
 *
 * @returns whether anything was placed on a field; if not, the caller
 * notifies with the generic message instead.
 */
export function applyPageErrors(
  error: unknown,
  setFieldError: SetFieldError,
): boolean {
  const code = policyPagesErrorCode(error);
  const details = policyPagesErrorDetails(error);

  if (code === "CONTENT_PAGE_SLUG_TAKEN") {
    setFieldError("slug", SLUG_TAKEN_MESSAGE);
    return true;
  }

  if (code === "CONTENT_PAGE_BODY_UNSAFE") {
    const reasons = fieldMessages(details, "body");
    setFieldError("body", reasons?.join(" ") ?? BODY_UNSAFE_FALLBACK);
    return true;
  }

  if (code !== "VALIDATION_ERROR") return false;

  let placed = false;
  for (const field of FORM_FIELDS) {
    const messages = fieldMessages(details, field);
    if (messages) {
      setFieldError(field, messages.join(" "));
      placed = true;
    }
  }
  return placed;
}
