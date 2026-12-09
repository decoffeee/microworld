/**
 * The shapes behind `/company` — the store as the public sees it.
 *
 * Taken from `company` "Models" verbatim. Two of them carry a trap the type
 * system cannot express, so both are named here rather than left to a reader:
 *
 * 1. **The three image fields are write-only.** They are absent from
 *    `CompanyAdmin` on purpose — an upload never echoes the field back, and the
 *    only way to read an image is the `media` map. A `logo_light?: string` on
 *    this interface would be a field that is never populated. Writing one as
 *    JSON `null` clears it (1.2.0).
 * 2. **`weekday` is `0` = Monday.** Python's convention, not ISO's 1–7 and not
 *    JavaScript's `getDay()`, where `0` is Sunday. The integer is converted in
 *    exactly one place (`company.constants.ts` → `WEEKDAYS`) and is never shown.
 */

/**
 * Each value is a **root-relative, versioned** path
 * (`/api/v1/company/media/logo_light/?v=<µs>`), or `null` when unset. The `?v=`
 * moves whenever the bytes do — use it exactly as given, through `toApiPath`.
 */
export interface MediaMap {
  /**
   * **For dark backgrounds.** The key reads like the opposite of its use, and
   * `company` §4 says so explicitly. Never label a control with this name.
   */
  logo_light: string | null;
  /** **For light backgrounds.** See `logo_light`. */
  logo_dark: string | null;
  hero_image: string | null;
}

/** The staff view of the profile. There is exactly one, forever. */
export interface CompanyAdmin {
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** **Public since 1.4.0** — printed in the storefront footer. */
  pan_number: string;
  /** Public; shown beside the PAN as "VAT registered". */
  vat_registered: boolean;
  contact_email: string;
  support_email: string;
  phone_primary: string;
  phone_secondary: string;
  /** E.164 (`"+9779801234567"`) or `""`, which hides the WhatsApp button. */
  whatsapp_number: string;
  address: string;
  /** Decimal strings with six places (`"27.704300"`), or `null`. */
  latitude: string | null;
  longitude: string | null;
  /** An `https://` map place page for "Visit store", or `""`. */
  map_url: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  traffic_note: string;
  /** Read-only here — the counterpart to the write-only image fields. */
  media: MediaMap;
  updated_at: string;
  /**
   * The week, weekday-ordered, or `[]` until first set (1.1.0). **The only way
   * to read the hours** — there is no `GET /company/admin/hours/`.
   */
  hours: BusinessHour[];
}

/** One row per weekday. Times are `null` exactly when `is_closed`. */
export interface BusinessHour {
  /** `0` = Monday … `6` = Sunday. Never rendered. */
  weekday: number;
  /** Wall-clock Nepal time, `"HH:MM:SS"`. */
  opens_at: string | null;
  closes_at: string | null;
  is_closed: boolean;
}

/** The three write-only slots, as the form holds a pending file. */
export type MediaField = keyof MediaMap;

// ─── Form value shapes ───────────────────────────────────────────────────────

/**
 * The profile form's values.
 *
 * `latitude`/`longitude` are strings here and not numbers, because the wire
 * carries six-decimal **strings** and a `NumberInput` that round-trips through
 * a float is how a coordinate loses its last place.
 */
export interface ProfileFormValues extends Record<string, unknown> {
  name: string;
  tagline: string;
  description: string;
  contact_email: string;
  support_email: string;
  phone_primary: string;
  phone_secondary: string;
  whatsapp_number: string;
  address: string;
  latitude: string;
  longitude: string;
  map_url: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  traffic_note: string;
  pan_number: string;
  vat_registered: boolean;
}

/** One row of the hours form. `""` rather than `null`, because a `TimeInput` is a text input. */
export interface HourRowValues {
  weekday: number;
  is_closed: boolean;
  opens_at: string;
  closes_at: string;
}

export interface HoursFormValues extends Record<string, unknown> {
  /** Always exactly seven, Monday-first. The API accepts nothing else. */
  rows: HourRowValues[];
}

// ─── Inputs ──────────────────────────────────────────────────────────────────

/**
 * The profile's **wire** shape for a `PATCH`, which is not the form's shape.
 *
 * It differs on exactly two fields, and that is why it is named rather than
 * derived: the coordinates are `string | null` on the wire, because the wire
 * types them that way and `""` is not a decimal, while the form holds `""`
 * because a text input cannot hold `null`. Intersecting `Partial<
 * ProfileFormValues>` with an override would put both types on one field and
 * satisfy neither.
 */
export type ProfilePatch = Omit<
  Partial<ProfileFormValues>,
  "latitude" | "longitude"
> & {
  latitude?: string | null;
  longitude?: string | null;
};

/**
 * One image, sent alone.
 *
 * Core refuses a request carrying more than one file (`BAD_REQUEST`), so each
 * slot is its own `PATCH`: a `File` uploads it, `null` clears it (1.2.0).
 */
export interface MediaPatch {
  field: MediaField;
  file: File | null;
}

// ─── The page's own pieces ───────────────────────────────────────────────────

export interface HoursFormProps {
  hours: BusinessHour[];
  onSave: (rows: BusinessHour[]) => Promise<BusinessHour[]>;
  pending: boolean;
}

export interface LoadFailedProps {
  title: string;
  error: unknown;
  onRetry: () => void;
}

export interface SaveRowProps {
  label: string;
  note?: string;
}
