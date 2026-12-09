/**
 * `GET /company/public/profile/` — anonymous, a sent token is ignored.
 *
 * In fixtures mode this returns the profile exactly as the backend does before
 * staff first save it, so every field falls back to the storefront's built-in
 * contact details.
 */

import { get } from "@/lib/api";
import { FIXTURES_ENABLED, fixtureDelay } from "@/lib/mode";

import type { CompanyPublic } from "./company.types";

const UNSAVED_PROFILE: CompanyPublic = {
  name: "Microworld",
  tagline: "",
  description: "",
  pan_number: "",
  vat_registered: false,
  contact_email: "",
  support_email: "",
  phone_primary: "",
  phone_secondary: "",
  whatsapp_number: "",
  address: "",
  latitude: null,
  longitude: null,
  map_url: "",
  facebook_url: "",
  instagram_url: "",
  tiktok_url: "",
  traffic_note: "",
  media: { logo_light: null, logo_dark: null, hero_image: null },
  hours: [],
  is_open_now: null,
};

export async function fetchCompanyProfile(): Promise<CompanyPublic> {
  if (FIXTURES_ENABLED) return fixtureDelay(UNSAVED_PROFILE);
  return get<CompanyPublic>("/company/public/profile/");
}
