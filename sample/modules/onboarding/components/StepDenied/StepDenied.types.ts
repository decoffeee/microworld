import type { OnboardingStep } from "../../onboarding.steps";

export interface StepDeniedProps {
  step: OnboardingStep;
  onContinue: () => void;
}
