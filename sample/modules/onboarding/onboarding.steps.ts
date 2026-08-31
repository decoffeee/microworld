import type { CompletionGroup, SectionSegment } from "@/lib/profiles";

/**
 * The one definition of what first-login onboarding asks for.
 *
 * Both the wizard and the gate in `LayoutAppShell` read this, so "which steps
 * exist", "which are required", and "which completion group each satisfies"
 * cannot drift apart — a gate that demands a group the wizard never collects
 * would trap the user in a redirect loop.
 */

export type OnboardingStepId =
  | "password"
  | "identity"
  | "photo"
  | "work_contact"
  | "emergency_contact"
  | "about"
  | "background";

export interface OnboardingStep {
  id: OnboardingStepId;
  label: string;
  /** One sentence on why this is being asked, shown under the step heading. */
  description: string;
  /**
   * The completion group this step satisfies, or `null` for the password step,
   * which the profiles module knows nothing about.
   */
  group: CompletionGroup | null;
  /**
   * Required steps gate entry to the app. Skippable ones are offered once and
   * then left to `/profile`, so a new employee reaches their work rather than a
   * wall of forms.
   */
  required: boolean;
  /**
   * Which profiles endpoint the step writes to, for explaining a `403`. `null`
   * where the write is not a section resource (password, identity, photo,
   * biography).
   */
  segment: SectionSegment | null;
}

/**
 * Ordered: password first because a temporary credential should not outlive the
 * session, then identity, then the things the organization most needs to be
 * able to reach someone — a work contact and an emergency contact. Education,
 * skills and languages come last and are skippable: they are the least urgent
 * and the most tedious, and demanding them at first login is how onboarding
 * flows get abandoned.
 */
export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: "password",
    label: "Set your password",
    description:
      "You've been signed in with a password someone else chose. Replace it with one only you know.",
    group: null,
    required: true,
    segment: null,
  },
  {
    id: "identity",
    label: "Your legal name",
    description:
      "As it appears on your citizenship or official records. HR verifies this against a document later.",
    group: "identity",
    required: true,
    segment: null,
  },
  {
    id: "photo",
    label: "A photo",
    description:
      "Used on your profile and in the staff directory. Colleagues use it to recognise you.",
    group: "photo",
    required: true,
    segment: null,
  },
  {
    id: "work_contact",
    label: "How to reach you at work",
    description:
      "A work email or phone number. This is what appears in the directory — your personal contacts never do.",
    group: "work_directory_contact",
    required: true,
    segment: "contacts",
  },
  {
    id: "emergency_contact",
    label: "Emergency contact",
    description:
      "Someone to reach if something happens to you at work. Only visible to HR, and every viewing is recorded.",
    group: "emergency_contact",
    required: true,
    segment: "emergency-contacts",
  },
  {
    id: "about",
    label: "About you",
    description:
      "Optional. A short professional summary and your pronouns, if you'd like colleagues to see them.",
    group: "biography",
    required: false,
    segment: null,
  },
  {
    id: "background",
    label: "Education, skills and languages",
    description:
      "Optional. This is how colleagues find someone with a particular qualification or language.",
    group: "education",
    required: false,
    segment: "education",
  },
];

/** The completion groups that must be satisfied before the app opens. */
export const REQUIRED_COMPLETION_GROUPS: CompletionGroup[] =
  ONBOARDING_STEPS.filter(
    (step): step is OnboardingStep & { group: CompletionGroup } =>
      step.required && step.group !== null,
  ).map((step) => step.group);

/**
 * Whether onboarding should still be shown, given what the profile is missing.
 *
 * Deliberately narrower than "completion is below 100%". `review_status` is
 * HR's and can never be satisfied by the subject; the optional groups are
 * offered once and then belong to `/profile`. Gating on either would leave a
 * user redirected to a wizard they cannot finish.
 */
export function hasOutstandingOnboarding(
  groupsMissing: CompletionGroup[],
): boolean {
  return groupsMissing.some((group) =>
    REQUIRED_COMPLETION_GROUPS.includes(group),
  );
}
