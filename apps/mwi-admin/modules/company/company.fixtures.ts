import {
  COMPANY_ERROR,
  MEDIA_ACCEPT,
  MEDIA_SLOTS,
  WEEKDAYS,
} from "./company.constants";
import type {
  BusinessHour,
  CompanyAdmin,
  MediaField,
  ProfileUpdateInput,
} from "./company.types";

/**
 * The stand-in for the company backend.
 *
 * The only file in the module that knows the data is fabricated. Delete it at
 * the Phase 10 cutover.
 *
 * **It enforces the rules rather than echoing the shapes**, because the rules
 * are the interesting part of this endpoint: seven rows exactly, close after
 * open, images replaced but never cleared, and a `weekday` set that must be
 * 0–6 once each. A fixture that accepted a six-row week would let a real bug
 * ship and only surface it against the live server.
 *
 * No artificial latency — a fake delay makes a pending state look better than
 * it will behave on a real network.
 */

const NEPAL_ADDRESS = "Kumaripati, Lalitpur — first floor, above the pharmacy";

let profile: CompanyAdmin = {
  id: "c0000001-0000-4000-8000-000000000001",
  name: "Microworld",
  tagline: "काठमाडौंको भरपर्दो टेक पसल",
  description:
    "Laptops, components and peripherals, sold by people who use them. We open the box with you, we set the machine up, and we are the ones who answer the phone afterwards.",
  pan_number: "301234567",
  contact_email: "hello@microworld.com.np",
  support_email: "support@microworld.com.np",
  phone_primary: "9801234567",
  phone_secondary: "01-5432100",
  address: NEPAL_ADDRESS,
  latitude: "27.667100",
  longitude: "85.316400",
  facebook_url: "https://facebook.com/microworldnp",
  instagram_url: "https://instagram.com/microworldnp",
  tiktok_url: "",
  traffic_note:
    "Parking is behind the building, off the lane — not on Kumaripati road. Use the side door after 7pm.",
  media: {
    logo_light: "/company/media/logo_light/",
    logo_dark: "/company/media/logo_dark/",
    // Deliberately unset, so the empty slot is a state the screen has to
    // render rather than one it only claims to handle.
    hero_image: null,
  },
  updated_at: "2026-09-12T09:14:00Z",
};

/**
 * A week with a real shape: one weekday schedule, a short Saturday, and Sunday
 * closed. Also the seed that makes "Copy Monday" worth pressing — Tuesday to
 * Friday start out deliberately inconsistent.
 */
let hours: BusinessHour[] = [
  { weekday: 0, opens_at: "10:00:00", closes_at: "19:00:00", is_closed: false },
  { weekday: 1, opens_at: "10:00:00", closes_at: "19:00:00", is_closed: false },
  { weekday: 2, opens_at: "10:30:00", closes_at: "19:00:00", is_closed: false },
  { weekday: 3, opens_at: "10:00:00", closes_at: "18:30:00", is_closed: false },
  { weekday: 4, opens_at: "10:00:00", closes_at: "19:00:00", is_closed: false },
  { weekday: 5, opens_at: "11:00:00", closes_at: "16:00:00", is_closed: false },
  { weekday: 6, opens_at: null, closes_at: null, is_closed: true },
];

export function getProfileFixture(): CompanyAdmin {
  return profile;
}

export function listHoursFixture(): BusinessHour[] {
  return [...hours].sort((a, b) => a.weekday - b.weekday);
}

/**
 * Patch the profile, checking the images the way the real endpoint does.
 *
 * Size and type are checked here because both are documented, per-field, and
 * both are refusals the operator has to be able to see on this screen. The
 * real endpoint also decodes the bytes to confirm the format — that is not
 * reproducible in a fixture, and pretending otherwise would be worse than
 * leaving the gap visible.
 */
export function updateProfileFixture(input: ProfileUpdateInput): CompanyAdmin {
  const details: Record<string, string[]> = {};

  for (const [field, file] of Object.entries(input.files ?? {})) {
    const slot = MEDIA_SLOTS.find((entry) => entry.field === field);
    if (!slot || !file) continue;

    if (!MEDIA_ACCEPT.includes(file.type)) {
      details[field] = ["Use a JPEG, PNG or WEBP image."];
      continue;
    }

    if (file.size > slot.maxBytes) {
      const mb = Math.round(slot.maxBytes / (1024 * 1024));
      details[field] = [`That image is over ${mb} MB.`];
    }
  }

  if (Object.keys(details).length > 0) {
    throw Object.assign(new Error("VALIDATION_ERROR"), {
      response: {
        data: {
          error: {
            code: "VALIDATION_ERROR",
            message: "Some fields were refused.",
            details,
          },
        },
      },
    });
  }

  const uploaded = Object.keys(input.files ?? {}) as MediaField[];

  profile = {
    ...profile,
    ...input.fields,
    media: {
      ...profile.media,
      // A replaced image keeps its path. The path is set for a slot that was
      // empty; for one that already had bytes, nothing about it changes —
      // which is the whole reason `updated_at` is the cache key.
      ...Object.fromEntries(
        uploaded.map((field) => [field, `/company/media/${field}/`]),
      ),
    },
    updated_at: new Date().toISOString(),
  };

  return profile;
}

/**
 * Replace the week, refusing it the way the real endpoint refuses it.
 *
 * Every refusal here **names the weekday**, because that is what the contract
 * guarantees of `COMPANY_HOURS_INVALID` and what `companyRefusalFor` passes
 * through untouched. A fixture that returned "invalid hours" would make the
 * screen look like it handles the error when the thing that makes the error
 * usable is missing.
 */
export function setHoursFixture(rows: BusinessHour[]): BusinessHour[] {
  const weekdays = rows.map((row) => row.weekday).sort((a, b) => a - b);
  const complete =
    rows.length === 7 && weekdays.every((day, index) => day === index);

  if (!complete) {
    throw COMPANY_ERROR(
      "COMPANY_HOURS_INVALID",
      "Send all seven days, each exactly once.",
    );
  }

  for (const row of rows) {
    if (row.is_closed) continue;
    const day = WEEKDAYS[row.weekday];

    if (!row.opens_at || !row.closes_at) {
      throw COMPANY_ERROR(
        "COMPANY_HOURS_INVALID",
        `${day} is open, so it needs both an opening and a closing time.`,
      );
    }

    if (row.closes_at <= row.opens_at) {
      throw COMPANY_ERROR(
        "COMPANY_HOURS_INVALID",
        `${day} closes before it opens.`,
      );
    }
  }

  // Closed rows have their times nulled server-side, whatever was sent.
  hours = rows.map((row) =>
    row.is_closed ? { ...row, opens_at: null, closes_at: null } : { ...row },
  );

  profile = { ...profile, updated_at: new Date().toISOString() };

  return listHoursFixture();
}
