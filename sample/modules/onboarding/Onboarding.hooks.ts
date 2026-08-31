"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@peppermint/ui";

import {
  getMyCompletion,
  getMyProfile,
  isProfileNotFound,
  profileKeys,
} from "@/lib/profiles";
import { useOrgContext } from "@/lib/orgContext";
import { ONBOARDING_STEPS, type OnboardingStep } from "./onboarding.steps";
import type { OnboardingState } from "./Onboarding.types";

/**
 * Drives the onboarding wizard.
 *
 * The step list is computed from what the backend says is missing rather than
 * from local progress, so a user who filled something in on another device, or
 * whose HR administrator already entered it, is not asked twice. Optional steps
 * are always offered once — their whole purpose is to be seen and declined.
 */
export function useOnboarding(onComplete: () => void): OnboardingState {
  const org = useOrgContext();
  const organizationId = org.organizationId;

  // Wait for the organization to resolve. Sending `/me/` without it when the
  // actor holds several memberships gets `CONTEXT_REQUIRED` rather than a
  // profile, and would show a spurious error before the picker appears.
  const enabled = !org.isLoading && !org.needsSelection;

  const profileQuery = useQuery({
    queryKey: profileKeys.meProfile(organizationId ?? undefined),
    queryFn: () => getMyProfile(organizationId ?? undefined),
    enabled,
    retry: false,
  });

  const completionQuery = useQuery({
    queryKey: profileKeys.meCompletion(organizationId ?? undefined),
    queryFn: () => getMyCompletion(organizationId ?? undefined),
    enabled: enabled && Boolean(profileQuery.data),
    retry: false,
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [deniedSteps, setDeniedSteps] = useState<Set<string>>(new Set());

  const completion = completionQuery.data;

  // A fresh `[]` literal each render would churn every memo that depends on it.
  const missing = useMemo(() => completion?.groups_missing ?? [], [completion]);

  /**
   * Required steps whose group is still missing, then every optional step.
   * The password step has no completion group and cannot be observed as done,
   * so it is always shown — offering it twice costs a click; skipping it when
   * the credential really is temporary costs much more.
   */
  const steps = useMemo(() => {
    if (!completion) return ONBOARDING_STEPS;
    return ONBOARDING_STEPS.filter((step) => {
      if (step.group === null) return true;
      if (!step.required) return true;
      return missing.includes(step.group);
    });
  }, [completion, missing]);

  const goTo = useCallback((index: number) => setActiveIndex(index), []);

  const next = useCallback(() => {
    setActiveIndex((current) => {
      if (current + 1 >= steps.length) {
        onComplete();
        return current;
      }
      return current + 1;
    });
  }, [steps.length, onComplete]);

  const markDenied = useCallback((step: OnboardingStep) => {
    setDeniedSteps((current) => new Set(current).add(step.id));
  }, []);

  const refetch = useCallback(() => {
    void profileQuery.refetch();
    void completionQuery.refetch();
    org.refetch();
  }, [profileQuery, completionQuery, org]);

  const hasNoProfile =
    profileQuery.isError && isProfileNotFound(profileQuery.error);

  return {
    steps,
    activeIndex,
    activeStep: steps[activeIndex] ?? null,
    missing,
    deniedSteps,
    isLoading: org.isLoading || profileQuery.isLoading,
    // A "no profile" answer is a state the UI handles, not a failure.
    isError: profileQuery.isError && !hasNoProfile,
    hasNoProfile,
    needsOrganization: org.needsSelection,
    profile: profileQuery.data ?? null,
    organizationId,
    goTo,
    next,
    markDenied,
    finish: onComplete,
    refetch,
  };
}
