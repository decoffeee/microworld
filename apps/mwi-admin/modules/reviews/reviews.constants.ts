import { createElement } from "react";

import type { DataTableShellTab, StatusToneMap } from "@peppermint/admin";
import { CheckCircleIcon, ProhibitIcon, PulseIcon } from "@peppermint/ui/icons";

import type { ApiErrorDetails } from "@/lib/types";

import type { ReviewModeration, ReviewStatus } from "./reviews.types";

/**
 * The reviews module's words, its tab set, and its error codes. Same shape
 * as `orders.constants.ts` and `catalogue/stock/stock.constants.ts`: most
 * strings exist to say something the contract enforces but the screen would
 * not otherwise reveal.
 */

export const REVIEWS_LABEL = "Reviews";

export const REVIEWS_LEAD = "What is waiting for a verdict?";

/**
 * `DataTableShell` renders a search control the instant its toolbar is
 * visible, and tabs force the toolbar visible here (`hideToolbar` would take
 * the required tab strip with it). `customers` "Endpoints" documents exactly
 * one filter on this endpoint, `?status=`, already spent on the tabs below —
 * there is no `?q=`. So the box stays, unwired, and this label says so
 * rather than defaulting to the shell's "Searches all fields", which would
 * be a claim this endpoint cannot back up.
 */
export const REVIEWS_SEARCH_SCOPE_NOTE =
  "nothing — this queue has no text search yet";

/** Shown next to the header when the Waiting tab's query resolves to zero rows. */
export const QUEUE_EMPTY_NOTE = "Nothing is waiting for a verdict.";

// ─── Status ────────────────────────────────────────────────────────────────

/**
 * `customers` "The two `?status=` filters behave differently": *"anything
 * else is a `VALIDATION_ERROR`"* on this endpoint — unlike the customer
 * list's silent fallback into "all". `isReviewStatus` is the one place that
 * knows the three values; `reviews.fixtures.ts`'s `listReviews` uses it to
 * model that rule, even though no tab or filter in this module can ever
 * construct a value outside this set.
 */
export const REVIEW_STATUSES: ReviewStatus[] = [
  "pending",
  "published",
  "rejected",
];

export function isReviewStatus(value: unknown): value is ReviewStatus {
  return REVIEW_STATUSES.includes(value as ReviewStatus);
}

// ─── Tones — decisions.md §1: two jobs, ink and red ───────────────────────────

export const REVIEW_STATUS_TONES: StatusToneMap<ReviewStatus> = {
  pending: {
    label: "Waiting",
    color: "ink",
    description: "On the hook for a verdict.",
  },
  published: {
    label: "Published",
    color: "gray",
    description: "Visible publicly and in the product's rating.",
  },
  rejected: {
    label: "Rejected",
    color: "red",
    description:
      "Hidden from the shop. The customer's one review per product stays occupied until they edit it.",
  },
};

/**
 * `decisions.md` §"`/reviews`": the tab strip, in tab order — **Waiting is
 * the default**, matching the endpoint's own default (`customers`
 * "Endpoints": `?status=` defaults to `pending`), so an operator landing on
 * this screen and one hitting the bare endpoint see the same thing.
 *
 * `Published`/`Rejected` are read-only history — `customers`
 * "Review moderation": a review must be `pending` to be moderated, so
 * `reviews.columns.tsx`'s row action is **hidden**, not disabled, outside
 * the Waiting tab.
 */
/**
 * Tab icons are rendered here rather than passed as components.
 *
 * `DataTableShellTab.icon` takes `ReactNode | ComponentType<TabIconProps>`, and
 * `TabIconProps.weight` is a bare `string` where Phosphor's is the narrower
 * `IconWeight` — so a Phosphor component does not satisfy the component half of
 * that union, only the `ReactNode` half. `createElement` rather than JSX because
 * this is a `.ts` file, and the app already renders elements for the same reason
 * in `stock.columns.tsx`.
 */
const TAB_ICON_SIZE = 14;

export const REVIEW_TABS: DataTableShellTab<ReviewModeration>[] = [
  {
    label: "Waiting",
    icon: createElement(PulseIcon, { size: TAB_ICON_SIZE }),
    filter: { status: "pending" },
  },
  {
    label: "Published",
    icon: createElement(CheckCircleIcon, { size: TAB_ICON_SIZE }),
    filter: { status: "published" },
  },
  {
    label: "Rejected",
    icon: createElement(ProhibitIcon, { size: TAB_ICON_SIZE }),
    filter: { status: "rejected" },
  },
];

// ─── The verdict modal ─────────────────────────────────────────────────────

const EXCERPT_LENGTH = 120;

/**
 * A one-line stand-in for `body` in the row. The full text is the modal's
 * job (`decisions.md` Part 5E: *"the full body, not the excerpt — the
 * excerpt is the row; the evidence is the decision"*).
 */
export function reviewExcerpt(body: string): string {
  const trimmed = body.trim();
  if (trimmed.length <= EXCERPT_LENGTH) return trimmed;
  return `${trimmed.slice(0, EXCERPT_LENGTH).trimEnd()}…`;
}

/**
 * `customers` "Review moderation": *"the note only ever reaches the
 * customer on rejection … nothing exposes approval notes."* The label is
 * load-bearing for exactly that reason — a moderator writing a note they
 * believe the customer will read on approval is writing into a void.
 */
export const MODERATION_NOTE_LABEL =
  "Reason (shown to the customer when rejecting)";

export const MODERATION_NOTE_DESCRIPTION =
  "Stored either way, but the customer only ever sees it if you reject.";

/** `customers` "Review moderation": `note?` is ≤ 255 on the wire. */
export const MODERATION_NOTE_MAX = 255;

/**
 * Not part of the contract — a UI-level requirement, because the note is
 * the *only* channel a rejection explains itself through. Approving needs
 * no reason (it is stored and surfaces nowhere), but rejecting without one
 * leaves the customer with a hidden review and no explanation at all.
 * `components/verdict-modal` enforces this client-side; see its own
 * docblock for why it is not expressed as a Zod schema.
 */
export const REJECT_NOTE_REQUIRED_MESSAGE =
  "Give a reason — it's the only thing the customer will see.";

// ─── Reading an error ────────────────────────────────────────────────────────

/** Every code this module's endpoints emit. From the digest's Error codes table. */
export type ReviewsErrorCode =
  | "CUSTOMERS_REVIEW_STATUS_INVALID"
  | "VALIDATION_ERROR"
  | "PERMISSION_DENIED"
  | "NOT_FOUND";

interface ApiErrorShape {
  response?: {
    status?: number;
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
  status?: number;
  error?: { code?: string; details?: ApiErrorDetails };
}

/** The `error.code` from a rejection. Reads the Axios shape and the fixture shape. */
export function reviewsErrorCode(error: unknown): ReviewsErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  const code = shape?.response?.data?.error?.code ?? shape?.error?.code;
  return code as ReviewsErrorCode | undefined;
}

/**
 * The HTTP status behind a rejection.
 *
 * Needed for exactly one thing: `isPageOutOfRange` (`lib/pagination.ts`)
 * distinguishes "this page is empty" from a real error by the status *and*
 * the page number, not by `error.code` alone.
 */
export function reviewsErrorStatus(error: unknown): number | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.status ?? shape?.status;
}

/** `customers` "Error codes — the admin surface" — the status each code returns. */
const REVIEWS_ERROR_STATUS: Record<ReviewsErrorCode, number> = {
  CUSTOMERS_REVIEW_STATUS_INVALID: 400,
  VALIDATION_ERROR: 400,
  PERMISSION_DENIED: 403,
  NOT_FOUND: 404,
};

/**
 * Builds a rejection in the envelope's shape — used by the fixture server.
 * The status comes from the table above, the same way the real API's status
 * follows from its code, so a fixture call site never has to name a status
 * by hand.
 */
export function REVIEWS_ERROR(
  code: ReviewsErrorCode,
  details: ApiErrorDetails = {},
): Error & ApiErrorShape {
  const error = new Error(code) as Error & ApiErrorShape;
  error.error = { code, details };
  error.status = REVIEWS_ERROR_STATUS[code];
  return error;
}

/**
 * `customers` "Review moderation" · "Error → UI Behavior": the one sentence
 * that is not generic. Someone else's verdict landed first — the row this
 * modal is holding is already gone from the Waiting tab; the queue-refresh
 * half of that behaviour lives in `components/verdict-modal`, not here.
 */
export const REVIEW_ALREADY_MODERATED_MESSAGE =
  "Someone already moderated this.";

/**
 * The sentence for a failed write.
 *
 * `VALIDATION_ERROR` here is deliberately generic: the requirements doc's
 * own reading is *"missing `approve` is a form bug; a bad `?status=` is a
 * tab bug"* — neither is something an operator caused, so there is nothing
 * more specific to tell them.
 */
export function reviewsRefusalFor(error: unknown): string {
  switch (reviewsErrorCode(error)) {
    case "CUSTOMERS_REVIEW_STATUS_INVALID":
      return REVIEW_ALREADY_MODERATED_MESSAGE;
    case "VALIDATION_ERROR":
      return "That could not be saved. Try again, or refresh the page.";
    case "PERMISSION_DENIED":
      return "You are not allowed to do that.";
    case "NOT_FOUND":
      return "That review no longer exists.";
    default:
      return "That could not be saved.";
  }
}
