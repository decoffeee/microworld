/**
 * The shapes behind `/company` — the store as the public sees it.
 *
 * Taken from `company` "Models" verbatim. Two of them carry a trap the type
 * system cannot express, so both are named here rather than left to a reader:
 *
 * 1. **The three image fields are write-only.** They are absent from
 *    `CompanyAdmin` on purpose — an upload never echoes the field back, and the
 *    only way to read an image is the `media` map. A `logo_light?: string` on
 *    this interface would be a field that is never populated.
 * 2. **`weekday` is `0` = Monday.** Python's convention, not ISO's 1–7 and not
 *    JavaScript's `getDay()`, where `0` is Sunday. The integer is converted in
 *    exactly one place (`company.constants.ts` → `WEEKDAYS`) and is never shown.
 */

/** Each value is a relative streaming path, or `null` when the slot is unset. */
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
  /** **Never public.** Absent from the storefront's shape entirely. */
  pan_number: string;
  contact_email: string;
  support_email: string;
  phone_primary: string;
  phone_secondary: string;
  address: string;
  /** Decimal strings with six places (`"27.704300"`), or `null`. */
  latitude: string | null;
  longitude: string | null;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  traffic_note: string;
  /** Read-only here — the counterpart to the write-only image fields. */
  media: MediaMap;
  /**
   * Also the cache-buster. A replaced image **keeps its path**, so this is the
   * only thing that changes when the bytes do.
   */
  updated_at: string;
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
  address: string;
  latitude: string;
  longitude: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  traffic_note: string;
  pan_number: string;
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
 * What `PATCH /company/admin/profile/` receives.
 *
 * A **subset** is valid — the endpoint patches. The files ride as
 * `multipart/form-data` parts when any are present, which is why they are a
 * separate member rather than fields on the same object.
 */
export interface ProfileUpdateInput {
  fields: ProfilePatch;
  files?: Partial<Record<MediaField, File>>;
}
