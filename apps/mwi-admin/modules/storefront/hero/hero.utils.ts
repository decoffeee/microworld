import {
  fromNepalWallTimeOrNull,
  toNepalWallTime,
  toNepalWallTimeOrNull,
} from "@/lib/nepal-time";
import { toMoneyString } from "@/lib/money";
import { fieldMessages, type ApiErrorDetails } from "@/lib/types";

import { CAP_REASON, EMPTY_HERO_FORM, SAVE_FALLBACK } from "./hero.constants";
import type {
  HeroFormValues,
  HeroServerErrors,
  HeroSlideAdmin,
  HeroSlideWrite,
} from "./hero.types";

// ─── Form ↔ wire ─────────────────────────────────────────────────────────────

/** Form values from a row (edit) or nothing (create). */
export function toHeroFormValues(
  slide?: Partial<HeroSlideAdmin>,
): HeroFormValues {
  if (!slide) return { ...EMPTY_HERO_FORM };
  return {
    product: slide.product?.id ?? "",
    youtube_url: slide.youtube_url ?? "",
    quote: slide.quote ?? "",
    // A NumberInput holds a number, not a decimal string; it goes back through
    // `toMoneyString` below, so the wire never sees the float.
    display_price: slide.display_price ? Number(slide.display_price) : "",
    shows_from: toNepalWallTimeOrNull(slide.shows_from),
    shows_until: toNepalWallTimeOrNull(slide.shows_until),
    is_published: slide.is_published ?? false,
  };
}

/** The request body. Text is trimmed as the server will; a cleared price is `null`. */
export function toHeroPayload(values: HeroFormValues): HeroSlideWrite {
  const price = values.display_price;
  return {
    product: values.product,
    youtube_url: values.youtube_url.trim(),
    quote: values.quote.trim(),
    display_price: price === "" ? null : toMoneyString(price),
    is_published: values.is_published,
    shows_from: fromNepalWallTimeOrNull(values.shows_from),
    shows_until: fromNepalWallTimeOrNull(values.shows_until),
  };
}

// ─── Display ─────────────────────────────────────────────────────────────────

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** `2026-12-10T12:15:00Z` → `10 Dec 2026, 18:00` on the Nepal clock. */
export function formatNepalStamp(iso: string): string {
  const wall = toNepalWallTime(iso); // YYYY-MM-DD HH:mm:ss
  const month = MONTHS[Number(wall.slice(5, 7)) - 1] ?? "";
  return `${Number(wall.slice(8, 10))} ${month} ${wall.slice(0, 4)}, ${wall.slice(11, 16)}`;
}

/** The window as one line; `null` when the slide has no window at all. */
export function windowLine(slide: HeroSlideAdmin): string | null {
  const { shows_from: from, shows_until: until } = slide;
  if (from && until)
    return `${formatNepalStamp(from)} – ${formatNepalStamp(until)}`;
  if (from) return `From ${formatNepalStamp(from)}`;
  if (until) return `Until ${formatNepalStamp(until)}`;
  return null;
}

/** The BS twin of {@link windowLine}, as the server pre-rendered it. */
export function windowBsLine(slide: HeroSlideAdmin): string | null {
  const from = slide.shows_from_bs?.display;
  const until = slide.shows_until_bs?.display;
  if (from && until) return `${from} – ${until}`;
  if (from) return `From ${from}`;
  if (until) return `Until ${until}`;
  return null;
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
export function heroErrorCode(error: unknown): string | undefined {
  return envelopeError(error)?.code;
}

/** The envelope's `error.details` — an open map, narrowed per code by callers. */
export function heroErrorDetails(error: unknown): ApiErrorDetails {
  return envelopeError(error)?.details ?? {};
}

/**
 * The notification sentence for a failed hero write.
 *
 * Branches on `error.code`, never on the server's `message`. Field errors are
 * also shown inline by the form; the sentence here is the summary that makes the
 * modal's refusal visible when the field is scrolled away.
 */
export function heroRefusalFor(error: unknown): string {
  switch (heroErrorCode(error)) {
    case "CONTENT_HERO_FULL":
      return CAP_REASON;
    case "CONTENT_HERO_PRODUCT_INVALID":
      return "That product can't go on the home page. Choose another.";
    case "CONTENT_HERO_WINDOW_INVALID":
      return "The end of the window must be later than its start.";
    case "NOT_FOUND":
      return "That slide was deleted in the meantime. The list has been reloaded.";
    case "VALIDATION_ERROR": {
      const general = fieldMessages(
        heroErrorDetails(error),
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
 * Shown only while the field still holds what was sent, so editing it clears the
 * refusal. `CONTENT_HERO_FULL` files its text under `details.product`, but the
 * product is not what is wrong — that one is a notification, never inline.
 */
export function serverFieldError(
  errors: HeroServerErrors | null,
  values: HeroFormValues,
  field: keyof HeroFormValues & string,
): string | undefined {
  if (!errors || errors.code === "CONTENT_HERO_FULL") return undefined;
  if (values[field] !== errors.submitted[field]) return undefined;
  return fieldMessages(errors.details, field)?.[0];
}
