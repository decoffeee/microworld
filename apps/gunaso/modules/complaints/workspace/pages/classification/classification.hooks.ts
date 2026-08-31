"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import { complaintKeys } from "../../workspace.hooks";
import {
  assignClassification,
  fetchCategories,
  fetchClassification,
  fetchDistricts,
  fetchProvinces,
  fetchServiceTypes,
  fetchSubcategories,
  reviseClassification,
} from "./classification.api";
import type { ClassificationFormValues } from "./classification.types";

/**
 * Array-form keys for the classification record itself. Kept separate from
 * `vocabularyKeys` below because the two invalidate on entirely different
 * events — assigning or revising never changes the vocabulary, and the
 * vocabulary lists never need invalidating from a mutation on one complaint.
 */
export const classificationKeys = createQueryKeys("classification");

/** Array-form keys for the four vocabulary lists, one `.list()` variant each. */
export const vocabularyKeys = createQueryKeys("classificationVocabulary");

/**
 * The classification behind one complaint.
 *
 * `retry: false` for the same reason `useComplaint` sets it: the failure
 * that matters here is a 404, and a 404 means "unclassified" — a real,
 * expected branch, not a network fluke worth retrying three times before the
 * assign form can render.
 */
export function useClassification(complaintId: string) {
  return useQuery({
    queryKey: classificationKeys.detail(complaintId),
    queryFn: () => fetchClassification(complaintId),
    retry: false,
  });
}

/**
 * `staleTime: Infinity` on all five vocabulary reads. Category, subcategory,
 * province, district and service type do not change within a staff member's
 * session, and a form that opened a `Select` mid-keystroke to a list that
 * silently changed underneath it would be its own bug.
 */
export function useCategories() {
  return useQuery({
    queryKey: vocabularyKeys.list({ kind: "category" }),
    queryFn: fetchCategories,
    staleTime: Infinity,
  });
}

export function useSubcategories() {
  return useQuery({
    queryKey: vocabularyKeys.list({ kind: "subcategory" }),
    queryFn: fetchSubcategories,
    staleTime: Infinity,
  });
}

export function useProvinces() {
  return useQuery({
    queryKey: vocabularyKeys.list({ kind: "province" }),
    queryFn: fetchProvinces,
    staleTime: Infinity,
  });
}

export function useDistricts() {
  return useQuery({
    queryKey: vocabularyKeys.list({ kind: "district" }),
    queryFn: fetchDistricts,
    staleTime: Infinity,
  });
}

export function useServiceTypes() {
  return useQuery({
    queryKey: vocabularyKeys.list({ kind: "serviceType" }),
    queryFn: fetchServiceTypes,
    staleTime: Infinity,
  });
}

/**
 * First assignment. Invalidates the complaint detail too — assigning moves
 * the complaint from `registered` to `under_classification`, so the
 * workspace header's status chip and every other tab reading `useComplaint`
 * must see the new value, not just this tab.
 */
export function useAssignClassification(complaintId: string) {
  return useAppMutation({
    mutationFn: (values: ClassificationFormValues) =>
      assignClassification(complaintId, values),
    successMessage:
      "Classification assigned. The complaint has moved to under classification.",
    invalidateKeys: [
      classificationKeys.detail(complaintId),
      complaintKeys.detail(complaintId),
    ],
  });
}

/**
 * Revise an already-classified record. Does **not** invalidate the complaint
 * detail — revising never moves the complaint's own `status` (only
 * `assignClassification` does, once, on the way in).
 */
export function useReviseClassification(complaintId: string) {
  return useAppMutation({
    mutationFn: ({
      values,
      reason,
    }: {
      values: ClassificationFormValues;
      reason: string;
    }) => reviseClassification(complaintId, values, reason),
    successMessage: "Classification updated.",
    invalidateKeys: [classificationKeys.detail(complaintId)],
  });
}
