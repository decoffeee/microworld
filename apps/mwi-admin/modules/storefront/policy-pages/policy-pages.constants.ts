import type { DataTableShellTab, StatusToneMap } from "@peppermint/admin";
import {
  CheckCircleIcon,
  NotePencilIcon,
  TrayIcon,
} from "@peppermint/ui/icons";

import type { ApiErrorDetails } from "@/lib/types";

import type { PageAdminRow, PageState } from "./policy-pages.types";

/** The module's words, limits and error codes. */

export const POLICY_PAGES_HEADING = "Policy pages";
export const POLICY_PAGES_LEAD =
  "The pages shoppers read before they buy — terms, shipping, returns.";

// ─── State tones — ink = needs attention (Draft), gray = settled ─────────────

export const PAGE_STATE_TONES: StatusToneMap<PageState> = {
  draft: { label: "Draft", color: "ink" },
  published: { label: "Published", color: "gray" },
};

/**
 * No status filter exists on the list (`content.md` → List params), so the tabs
 * filter the **current page** client-side. `forceFilter` cannot correct the
 * header count or the page buttons — a known, accepted limit.
 */
export const POLICY_PAGE_TABS: DataTableShellTab<PageAdminRow>[] = [
  { label: "All", icon: TrayIcon },
  {
    label: "Published",
    icon: CheckCircleIcon,
    forceFilter: (rows) => rows.filter((row) => row.is_published),
  },
  {
    label: "Drafts",
    icon: NotePencilIcon,
    forceFilter: (rows) => rows.filter((row) => !row.is_published),
  },
];

// ─── Field limits (`content.md` → Field limits) ──────────────────────────────

export const PAGE_TITLE_MAX = 200;
export const PAGE_SLUG_MAX = 80;
export const PAGE_BODY_MAX = 100_000;
export const PAGE_SEO_TITLE_MAX = 70;
export const PAGE_SEO_DESCRIPTION_MAX = 160;
/** `?q=` over 100 characters is a `VALIDATION_ERROR`. */
export const PAGE_SEARCH_MAX = 100;

export const PAGE_SLUG_PREFIX = "/pages/";

// ─── Copy ────────────────────────────────────────────────────────────────────

export const LAST_UPDATED_NOTE =
  "Shoppers see “Last updated” change only when the title or body changes.";

export const STOREFRONT_DELAY_NOTE =
  "The storefront can take up to a minute to show the change.";

export const SLUG_TAKEN_MESSAGE = "Already in use";

export const BODY_UNSAFE_FALLBACK =
  "The body contains HTML or an unsafe link; use Markdown.";

export const PAGE_UNPUBLISH_CONSEQUENCE =
  "Shoppers who follow the link will see “not found” until you publish it again.";

export const PAGE_DELETE_CONSEQUENCE =
  "There is no restore. Shoppers who follow the link will see “not found”. The address can be reused straight away.";

export const SLUG_CHANGE_CONFIRM =
  "This page is live. Changing its address breaks every link already shared — the old address will show “not found”, with no redirect.";

// ─── Reading an error ────────────────────────────────────────────────────────

/** Codes the pages endpoints emit (`content.md` → Error codes). */
export type PolicyPagesErrorCode =
  | "VALIDATION_ERROR"
  | "CONTENT_PAGE_BODY_UNSAFE"
  | "CONTENT_PAGE_SLUG_TAKEN"
  | "NOT_FOUND"
  | "PERMISSION_DENIED"
  | "RATE_LIMIT_EXCEEDED";

interface ApiErrorShape {
  response?: {
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
  error?: { code?: string; details?: ApiErrorDetails };
}

export function policyPagesErrorCode(
  error: unknown,
): PolicyPagesErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  const code = shape?.response?.data?.error?.code ?? shape?.error?.code;
  return code as PolicyPagesErrorCode | undefined;
}

export function policyPagesErrorDetails(
  error: unknown,
): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details ?? shape?.error?.details;
}

/**
 * The sentence for a failed click-triggered write (publish, unpublish, delete).
 * Form saves read their own errors — see `applyPageErrors`.
 */
export function policyPagesRefusalFor(error: unknown): string {
  switch (policyPagesErrorCode(error)) {
    case "NOT_FOUND":
      return "This page was deleted meanwhile. The list has been refreshed.";
    case "PERMISSION_DENIED":
      return "Your account can no longer change content.";
    default:
      return "That could not be saved.";
  }
}
