import type { DataTableShellTab, StatusToneMap } from "@peppermint/admin";
import {
  CheckCircleIcon,
  PencilSimpleIcon,
  TrayIcon,
} from "@peppermint/ui/icons";

import { fieldMessages, type ApiErrorDetails } from "@/lib/types";

import type { FaqAdmin, FaqFieldErrors, FaqState } from "./faq.types";

/** The words and numbers the FAQ module is built from. */

export const FAQ_HEADING = "FAQ";

export const FAQ_DESCRIPTION =
  "Questions shoppers ask, grouped by topic on the storefront.";

/** `content.md` → FAQ: at most 200 items in total, published or not. */
export const FAQ_CAP = 200;

/**
 * Rows per request. The API clamps `page_size` at 100 (`_conventions.md`
 * → Pagination), so the whole list of up to 200 is two pages, not one.
 */
export const FAQ_PAGE_SIZE = 100;

export const FAQ_PATH = "/content/admin/faq/";

/** Server limits (`content.md` → Field limits). */
export const FAQ_LIMITS = {
  question: 300,
  answer: 10_000,
  topic: 60,
} as const;

export const FAQ_TOPIC_HELPER =
  "Reuse an existing topic's exact spelling — “Delivery” and “delivery” are two groups.";

export const FAQ_CAP_REASON = `The FAQ holds at most ${FAQ_CAP} questions. Delete one to add another.`;

/** The cache lag the storefront has after any staff change (`Cache-Control: max-age=60`). */
export const FAQ_STOREFRONT_LAG =
  "The storefront can take up to a minute to show it.";

// ─── State tones — ink needs attention, gray is settled ──────────────────────

export const FAQ_STATE_TONES: StatusToneMap<FaqState> = {
  draft: {
    label: "Draft",
    color: "ink",
    description: "Not on the storefront yet.",
  },
  published: {
    label: "Published",
    color: "gray",
    description: "Shown on the storefront.",
  },
};

// ─── Tabs — filtered client-side; the API has no status filter ───────────────

export const FAQ_TABS: DataTableShellTab<FaqAdmin>[] = [
  { label: "All", icon: TrayIcon },
  {
    label: "Published",
    icon: CheckCircleIcon,
    filter: { is_published: true },
  },
  {
    label: "Drafts",
    icon: PencilSimpleIcon,
    filter: { is_published: false },
  },
];

// ─── Errors ──────────────────────────────────────────────────────────────────

export type FaqErrorCode =
  | "VALIDATION_ERROR"
  | "CONTENT_FAQ_ANSWER_UNSAFE"
  | "CONTENT_FAQ_FULL"
  | "NOT_FOUND"
  | "PERMISSION_DENIED"
  | "RATE_LIMIT_EXCEEDED";

interface ApiErrorShape {
  response?: {
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
}

export function faqErrorCode(error: unknown): FaqErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.code as FaqErrorCode | undefined;
}

export function faqErrorDetails(error: unknown): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details;
}

/**
 * The server's per-field messages for the three text fields, one sentence each.
 *
 * `CONTENT_FAQ_ANSWER_UNSAFE` arrives under `details.answer` as one of two
 * fixed strings that are safe to render verbatim.
 */
export function faqFieldErrors(error: unknown): FaqFieldErrors {
  const details = faqErrorDetails(error);
  const result: FaqFieldErrors = {};
  for (const field of ["question", "answer", "topic"] as const) {
    const messages = fieldMessages(details, field);
    if (messages) result[field] = messages.join(" ");
  }
  return result;
}

/** The notification sentence for a failed write or delete. */
export function faqRefusalFor(error: unknown): string {
  switch (faqErrorCode(error)) {
    case "CONTENT_FAQ_FULL":
      return `The FAQ already holds ${FAQ_CAP} questions. Delete one first.`;
    case "CONTENT_FAQ_ANSWER_UNSAFE":
    case "VALIDATION_ERROR":
      return "Check the highlighted fields.";
    case "NOT_FOUND":
      return "That question was deleted by someone else. The list has been reloaded.";
    case "PERMISSION_DENIED":
      return "You don't have permission to change the FAQ.";
    case "RATE_LIMIT_EXCEEDED":
      return "Too many requests — wait a minute.";
    default:
      return "That could not be saved.";
  }
}
