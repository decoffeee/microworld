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
