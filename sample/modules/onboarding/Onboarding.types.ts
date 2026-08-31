import type { CompletionGroup, EmployeeProfileSelf } from "@/lib/profiles";
import type { OnboardingStep } from "./onboarding.steps";

/** What every step component receives. */
export interface OnboardingStepProps {
  profile: EmployeeProfileSelf;
  organizationId: string | null;
  /** Advance. A skippable step calls this from both Save and Skip. */
  onDone: () => void;
  /**
   * Called when a write is refused for lack of authority. The wizard turns the
   * step into an explanation and lets the user move on — the missing role
   * binding is an administrator's to fix, not theirs.
   */
  onDenied: (step: OnboardingStep) => void;
}

export interface OnboardingState {
  /** Steps still to show, required ones first. */
  steps: OnboardingStep[];
  activeIndex: number;
  activeStep: OnboardingStep | null;
  /** Groups the backend still reports as missing. */
  missing: CompletionGroup[];
  /** Steps the actor is not authorised to complete. */
  deniedSteps: Set<string>;
  isLoading: boolean;
  isError: boolean;
  /** No profile exists in this context — HR has to create one first. */
  hasNoProfile: boolean;
  /** More than one membership and no organization chosen yet. */
  needsOrganization: boolean;
  profile: EmployeeProfileSelf | null;
  organizationId: string | null;
  goTo: (index: number) => void;
  next: () => void;
  markDenied: (step: OnboardingStep) => void;
  finish: () => void;
  refetch: () => void;
}
