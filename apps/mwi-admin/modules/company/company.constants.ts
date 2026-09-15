import type { ApiErrorDetails } from "@/lib/types";

import type { MediaField } from "./company.types";

/**
 * The company module's words, its weekday table, and its error codes.
 *
 * Most of the strings here exist to say something the contract enforces but the
 * screen would not otherwise reveal: two different upload limits, an image that
 * cannot be removed, and a holiday calendar that does not exist.
 */

export const COMPANY_LABEL = "Company profile";

export const COMPANY_LEAD = "What does the store look like to the public?";

/**
 * Said on the profile's save, not in a toast that disappears.
 *
 * `company` "The profile form": *"Changes are **live on the public profile
 * immediately**."* There is no draft, no preview and no publish step — so the
 * save button is the publish button, and an operator editing a tagline during
 * shop hours should know that before they press it rather than after.
 */
export const PROFILE_LIVE_NOTE =
  "Saving publishes straight to the storefront. There is no draft.";

// ─── The week ────────────────────────────────────────────────────────────────

/**
 * **The one place `weekday` is converted, and the only place it appears.**
 *
 * `company` "Models": *"`0` = Monday … `6` = Sunday. Python convention, NOT
 * ISO's 1–7."* JavaScript's `Date.getDay()` is `0` = **Sunday**, so anything
 * that reaches for a `Date` to label a row shifts the whole week by one day —
 * and the store then appears to open on the wrong days, which nobody notices
 * until a customer arrives on a Sunday.
 *
 * The index into this array **is** the wire value. Rows render in this order,
 * labelled by name, and the integer is never shown: a column of integers in a
 * seven-row grid is an invitation to get the week one day out.
 */
export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

/** Tuesday–Friday, the rows "Copy Monday" fills. Named so the intent survives. */
export const COPY_MONDAY_TARGETS = [1, 2, 3, 4] as const;

export const HOURS_SAVE_LABEL = "Save the week";

/**
 * `PUT` replaces all seven rows and there is no per-day update, so the save
 * says "the week" rather than "changes". A button labelled "Save" over a grid
 * where one row was touched implies the other six were left alone.
 */
export const HOURS_WHOLE_WEEK_NOTE =
  "Every day is saved together — there is no way to save one row.";

/**
 * Open question 19, stated where the operator is looking at the schedule.
 *
 * `company` "`is_open_now`": *"There is no holiday or exception calendar, so
 * `is_open_now` is weekly-schedule-versus-clock only: **a festival closure
 * reads 'open'**."* In Nepal that is not an edge case, and an operator should
 * not learn it from a customer standing outside a closed shop on Dashain.
 */
export const NO_HOLIDAY_CALENDAR_NOTE =
  "The storefront's open/closed sign follows this schedule against Nepal time. There is no holiday calendar, so a festival closure will still show as open — take the day off the schedule if it matters.";

// ─── The three image slots ───────────────────────────────────────────────────

/**
 * The slots, labelled by **use** rather than by key.
 *
 * `company` "Models": *"`logo_light` is FOR dark backgrounds; `logo_dark` FOR
 * light ones."* A control labelled with its own field name would have somebody
 * upload the pair the wrong way round, and it would surface on the live
 * storefront rather than here. So the label is the job, and `preview` says
 * which ground the thumbnail sits on — the dark-background logo is previewed on
 * ink — so the choice is checked by looking instead of by reading a key.
 */
export const MEDIA_SLOTS: {
  field: MediaField;
  label: string;
  description: string;
  /** The ground the preview sits on: the background this image is *for*. */
  preview: "ink" | "paper";
  maxBytes: number;
}[] = [
  {
    field: "logo_light",
    label: "Logo for dark backgrounds",
    description: "Shown on the dark header and in dark mode.",
    preview: "ink",
    maxBytes: 2 * 1024 * 1024,
  },
  {
    field: "logo_dark",
    label: "Logo for light backgrounds",
    description: "Shown on the light header and on printed material.",
    preview: "paper",
    maxBytes: 2 * 1024 * 1024,
  },
  {
    field: "hero_image",
    label: "Storefront hero",
    description: "The wide image across the top of the home page.",
    preview: "paper",
    maxBytes: 5 * 1024 * 1024,
  },
];

/**
 * Two limits on one screen, said once on the section.
 *
 * "Logos ≤ 2 MB, hero ≤ 5 MB" is exactly the kind of rule that otherwise gets
 * discovered by a rejection after the upload has already been waited for.
 */
export const MEDIA_SECTION_NOTE =
  "Logos up to 2 MB, the hero up to 5 MB. JPEG, PNG or WEBP. An image can be replaced but never removed.";

/** JPEG/PNG/WEBP, content-validated server-side by decoding. */
export const MEDIA_ACCEPT = ["image/jpeg", "image/png", "image/webp"];

/**
 * A replaced image keeps its path, so the path alone can never tell a browser
 * the bytes changed — `company` says to bust the key yourself. `updated_at` is
 * the one value that moves on every save, which makes it the natural nonce.
 */
export function mediaSrc(path: string, updatedAt: string): string {
  return `${path}?v=${encodeURIComponent(updatedAt)}`;
}

// ─── Reading an error ────────────────────────────────────────────────────────

/** Every code this surface emits (`company` "Error codes"). */
export type CompanyErrorCode =
  | "COMPANY_HOURS_INVALID"
  | "VALIDATION_ERROR"
  | "PERMISSION_DENIED"
  | "NOT_FOUND";

interface CompanyErrorShape {
  response?: {
    data?: { error?: { code?: string; message?: string; details?: unknown } };
  };
}

export function companyErrorCode(error: unknown): string | undefined {
  return (error as CompanyErrorShape | null)?.response?.data?.error?.code;
}

export function companyErrorMessage(error: unknown): string | undefined {
  return (error as CompanyErrorShape | null)?.response?.data?.error?.message;
}

export function companyErrorDetails(error: unknown): ApiErrorDetails {
  const details = (error as CompanyErrorShape | null)?.response?.data?.error
    ?.details;
  return details && typeof details === "object"
    ? (details as ApiErrorDetails)
    : {};
}

/**
 * What the operator is told when a save is refused.
 *
 * `COMPANY_HOURS_INVALID` is passed through **verbatim**, because the contract
 * guarantees the message names the weekday — *"the only thing that makes it
 * actionable in a 7-row grid"* — and any wording of our own would throw that
 * away. `VALIDATION_ERROR` is not handled here at all: it carries per-field
 * messages in `details`, and those belong on the fields.
 */
export function companyRefusalFor(error: unknown): string {
  const code = companyErrorCode(error);

  if (code === "COMPANY_HOURS_INVALID") {
    return (
      companyErrorMessage(error) ??
      "The week was refused. Check that every open day has both times, and that each one closes after it opens."
    );
  }

  if (code === "PERMISSION_DENIED") {
    return "Your account cannot change the company profile.";
  }

  if (code === "VALIDATION_ERROR") {
    return "Some fields were refused — see the messages on them.";
  }

  return "The save did not go through. Nothing was changed.";
}

export const COMPANY_ERROR = (code: CompanyErrorCode, message: string) =>
  Object.assign(new Error(message), {
    response: { data: { error: { code, message } } },
  });
