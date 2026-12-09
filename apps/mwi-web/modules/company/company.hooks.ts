"use client";

import { useQuery } from "@tanstack/react-query";

import { WHATSAPP_NUMBER } from "@/config/contact";

import { fetchCompanyProfile } from "./company.api";
import { companyKeys } from "./company.keys";

/** The profile changes when staff edit it: rarely. One read an hour at most. */
const PROFILE_STALE_MS = 60 * 60 * 1000;

export function useCompanyProfile() {
  return useQuery({
    queryKey: companyKeys.profile(),
    queryFn: fetchCompanyProfile,
    staleTime: PROFILE_STALE_MS,
    gcTime: PROFILE_STALE_MS,
  });
}

/**
 * The WhatsApp order number as wa.me wants it — digits only. The profile's
 * `whatsapp_number` wins; until it loads, or while staff have not set it, the
 * env-configured number stands in.
 */
export function useWhatsAppNumber(): string {
  const { data } = useCompanyProfile();
  const digits = data?.whatsapp_number.replace(/\D/g, "") ?? "";
  return digits || WHATSAPP_NUMBER;
}

/**
 * The contact details the site chrome prints, each `null` (or `[]`) while the
 * profile loads or when staff have not set it — the caller keeps its built-in
 * text then.
 *
 * `mapUrl` is the "Visit store" link: the profile's `map_url`, else a map search
 * on its coordinates, as the contract says.
 */
export function useStoreContact() {
  const { data } = useCompanyProfile();

  const phones = [data?.phone_primary, data?.phone_secondary].filter(
    (phone): phone is string => Boolean(phone),
  );
  const coordinates =
    data?.latitude && data?.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${data.latitude},${data.longitude}`
      : null;

  return {
    phones,
    email: data?.contact_email || null,
    mapUrl: data?.map_url || coordinates,
  };
}
