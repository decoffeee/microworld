"use client";

import { useAppMutation } from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import * as api from "./company.api";
import { companyRefusalFor } from "./company.constants";
import { companyKeys, hoursKeys } from "./company.keys";
import type {
  BusinessHour,
  CompanyAdmin,
  HourRowValues,
  HoursFormValues,
  ProfileFormValues,
  ProfilePatch,
  ProfileUpdateInput,
} from "./company.types";

/**
 * The company module's reads and writes.
 *
 * Both mutations write their response straight into the cache rather than
 * invalidating: `PATCH` returns the full `CompanyAdmin` and `PUT` returns the
 * whole week, so there is nothing left to fetch, and a round trip would put a
 * loading state on a screen the operator is already reading.
 *
 * That is also what makes the **dirty tracking correct**. `company` warns that
 * text is Unicode-normalised server-side, so Devanagari or accented input can
 * come back byte-different from what was typed. A form re-seeded from the
 * *response* settles; a form compared against what was typed would show an
 * unsaved change that cannot be saved away, and the operator would press save
 * forever.
 */

export function useProfile() {
  return useQuery({
    queryKey: companyKeys.detail("profile"),
    queryFn: api.getProfile,
  });
}

export function useHours() {
  return useQuery({
    queryKey: hoursKeys.detail("week"),
    queryFn: api.listHours,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (input: ProfileUpdateInput) => api.updateProfile(input),
    successMessage: "The storefront is updated.",
    errorMessage: companyRefusalFor,
    onSuccess: (record) => {
      queryClient.setQueryData(companyKeys.detail("profile"), record);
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
      queryClient.setQueryData(hoursKeys.detail("week"), rows);
      // The week's save moves the profile's `updated_at`, and that value is
      // the image cache key — so a stale profile here would leave the previews
      // pointing at a key the server no longer stamps.
      void queryClient.invalidateQueries({
        queryKey: companyKeys.detail("profile"),
      });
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
    address: record.address,
    latitude: record.latitude ?? "",
    longitude: record.longitude ?? "",
    facebook_url: record.facebook_url,
    instagram_url: record.instagram_url,
    tiktok_url: record.tiktok_url,
    traffic_note: record.traffic_note,
    pan_number: record.pan_number,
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
