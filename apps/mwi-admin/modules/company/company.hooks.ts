"use client";

import { useAppMutation } from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import * as api from "./company.api";
import { companyRefusalFor } from "./company.constants";
import { companyKeys } from "./company.keys";
import type {
  BusinessHour,
  CompanyAdmin,
  HourRowValues,
  HoursFormValues,
  MediaPatch,
  ProfileFormValues,
  ProfilePatch,
} from "./company.types";

/**
 * The company module's reads and writes.
 *
 * **One read.** The profile carries the week as `hours` (1.1.0) — there is no
 * hours `GET` — so both tabs read the same cache entry.
 *
 * Every mutation writes its response straight into that entry rather than
 * invalidating: `PATCH` returns the full `CompanyAdmin` and `PUT` returns the
 * whole week, so there is nothing left to fetch.
 *
 * That is also what makes the **dirty tracking correct**. Text is
 * Unicode-normalised server-side, so a form re-seeded from the *response*
 * settles; a form compared against what was typed would stay dirty forever.
 */

const PROFILE_KEY = companyKeys.detail("profile");

export function useProfile() {
  return useQuery({
    queryKey: PROFILE_KEY,
    queryFn: api.getProfile,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (fields: ProfilePatch) => api.updateProfile(fields),
    successMessage: "The storefront is updated.",
    errorMessage: companyRefusalFor,
    onSuccess: (record) => {
      queryClient.setQueryData(PROFILE_KEY, record);
    },
  });
}

/**
 * One image, uploaded or cleared on its own `PATCH`.
 *
 * Writes only `media` and `updated_at` into the cache — not the whole record.
 * The profile form re-seeds only after a *text* save (see `ProfilePanel`), so
 * an image saved mid-edit leaves the typed-but-unsaved text where it is.
 */
export function usePatchMedia() {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: MediaPatch) => api.patchMedia(input),
    successMessage: (_record: CompanyAdmin, input: MediaPatch) =>
      input.file ? "Image saved." : "Image removed.",
    errorMessage: companyRefusalFor,
    onSuccess: (record) => {
      queryClient.setQueryData<CompanyAdmin>(PROFILE_KEY, (current) =>
        current
          ? { ...current, media: record.media, updated_at: record.updated_at }
          : record,
      );
    },
  });
}

export function useSetHours() {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (rows: BusinessHour[]) => api.setHours(rows),
    successMessage: "The week is saved.",
    errorMessage: companyRefusalFor,
    onSuccess: (rows) => {
      // The contract says to write the response into the profile's `hours`.
      queryClient.setQueryData<CompanyAdmin>(PROFILE_KEY, (current) =>
        current ? { ...current, hours: rows } : current,
      );
    },
  });
}

// ─── Wire ⇄ form ─────────────────────────────────────────────────────────────

/** The response, as the profile form holds it. `null` coordinates become `""`. */
export function profileToForm(record: CompanyAdmin): ProfileFormValues {
  return {
    name: record.name,
    tagline: record.tagline,
    description: record.description,
    contact_email: record.contact_email,
    support_email: record.support_email,
    phone_primary: record.phone_primary,
    phone_secondary: record.phone_secondary,
    whatsapp_number: record.whatsapp_number,
    address: record.address,
    latitude: record.latitude ?? "",
    longitude: record.longitude ?? "",
    map_url: record.map_url,
    facebook_url: record.facebook_url,
    instagram_url: record.instagram_url,
    tiktok_url: record.tiktok_url,
    traffic_note: record.traffic_note,
    pan_number: record.pan_number,
    vat_registered: record.vat_registered,
  };
}

/**
 * The form, as the `PATCH` receives it.
 *
 * An empty coordinate goes back as `null` rather than `""` — the wire types it
 * `string | null`, and `""` is not a decimal.
 */
export function formToProfile(values: ProfileFormValues): ProfilePatch {
  return {
    ...values,
    latitude: values.latitude.trim() === "" ? null : values.latitude.trim(),
    longitude: values.longitude.trim() === "" ? null : values.longitude.trim(),
  };
}

/**
 * The week, as the seven-row grid holds it.
 *
 * **Always seven rows, Monday-first, whatever the server sent.** The endpoint
 * returns them weekday-ordered, but a missing row would otherwise render a
 * six-row grid that cannot be saved — the `PUT` demands 0–6 once each — and the
 * operator would have no way to add the seventh. A gap becomes a closed day,
 * which is the safe reading: a day with no hours is not open.
 */
export function hoursToForm(rows: BusinessHour[]): HoursFormValues {
  const byWeekday = new Map(rows.map((row) => [row.weekday, row]));

  return {
    rows: Array.from({ length: 7 }, (_unused, weekday): HourRowValues => {
      const row = byWeekday.get(weekday);
      return {
        weekday,
        is_closed: row?.is_closed ?? true,
        opens_at: toInputTime(row?.opens_at),
        closes_at: toInputTime(row?.closes_at),
      };
    }),
  };
}

/** The grid, as the `PUT` receives it — a bare array of seven. */
export function formToHours(values: HoursFormValues): BusinessHour[] {
  return values.rows.map((row) => ({
    weekday: row.weekday,
    is_closed: row.is_closed,
    opens_at: row.is_closed ? null : toWireTime(row.opens_at),
    closes_at: row.is_closed ? null : toWireTime(row.closes_at),
  }));
}

/** `"10:00:00"` → `"10:00"`. A `TimeInput` holds `HH:MM`. */
function toInputTime(value: string | null | undefined): string {
  return value ? value.slice(0, 5) : "";
}

/** `"10:00"` → `"10:00:00"`. The wire carries seconds. */
function toWireTime(value: string): string | null {
  if (!value) return null;
  return value.length === 5 ? `${value}:00` : value;
}
