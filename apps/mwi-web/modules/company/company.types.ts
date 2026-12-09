/**
 * The store's public profile — `company/INTEGRATION.md` §4 CompanyPublic.
 *
 * Returned in full from the very first request: until staff save the profile,
 * `name` is `"Microworld"`, every other text field is `""`, and coordinates and
 * media are `null`. So `""` means "not set", and every reader falls back.
 */

/** 0 (Monday) – 6 (Sunday); times are null exactly when `is_closed`. */
export interface BusinessHour {
  weekday: number;
  opens_at?: string | null;
  closes_at?: string | null;
  is_closed: boolean;
}

/** Versioned relative paths (`?v=`), or null when unset. `mediaUrl()` them. */
export interface CompanyMedia {
  /** For dark backgrounds. */
  logo_light?: string | null;
  /** For light backgrounds. */
  logo_dark?: string | null;
  hero_image?: string | null;
}

export interface CompanyPublic {
  name: string;
  tagline: string;
  description: string;
  pan_number: string;
  vat_registered: boolean;
  contact_email: string;
  support_email: string;
  phone_primary: string;
  phone_secondary: string;
  /** International form, `+9779801234567`; `""` hides the WhatsApp button. */
  whatsapp_number: string;
  address: string;
  latitude?: string | null;
  longitude?: string | null;
  /** The map place page for "Visit store". */
  map_url: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  traffic_note: string;
  media: CompanyMedia;
  hours: BusinessHour[];
  /** Null when today's row is unset. */
  is_open_now?: boolean | null;
}
