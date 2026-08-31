/**
 * Frozen profiles-domain enums — the single source of truth for every value the
 * backend `profiles` app emits or accepts. Mirrors docs/api-contracts/profiles.md
 * (backend v1.3.0). Value arrays exist for iteration (selects, tabs, filters);
 * label maps give human copy. Visual token mapping stays in each module's
 * presentational layer — this file is pure domain, no design tokens.
 */

export const PROFILE_STATUS = ["draft", "active", "archived"] as const;
export type ProfileStatus = (typeof PROFILE_STATUS)[number];

export const PROFILE_STATUS_LABEL: Record<ProfileStatus, string> = {
  draft: "Draft",
  active: "Active",
  archived: "Archived",
};

/**
 * Applies to the profile roll-up AND to every individual verifiable record —
 * `partially_verified` is legal on a single name or section row, not only on
 * the profile. Badges must handle all four.
 */
export const VERIFICATION_STATUS = [
  "unverified",
  "partially_verified",
  "verified",
  "disputed",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUS)[number];

export const VERIFICATION_STATUS_LABEL: Record<VerificationStatus, string> = {
  unverified: "Self-declared",
  partially_verified: "Partly verified",
  verified: "Verified",
  disputed: "Disputed",
};

export const NAME_TYPE = [
  "legal",
  "preferred",
  "former",
  "alias",
  "official_directory",
] as const;
export type NameType = (typeof NAME_TYPE)[number];

export const NAME_TYPE_LABEL: Record<NameType, string> = {
  legal: "Legal name",
  preferred: "Preferred name",
  former: "Former name",
  alias: "Alias",
  official_directory: "Directory name",
};

export const PHOTO_TYPE = ["official", "directory", "personal"] as const;
export type PhotoType = (typeof PHOTO_TYPE)[number];

export const PHOTO_TYPE_LABEL: Record<PhotoType, string> = {
  official: "Official",
  directory: "Directory",
  personal: "Personal",
};

export const VISIBILITY_CLASSIFICATION = [
  "directory",
  "internal",
  "confidential",
  "restricted",
] as const;
export type VisibilityClassification =
  (typeof VISIBILITY_CLASSIFICATION)[number];

export const VISIBILITY_CLASSIFICATION_LABEL: Record<
  VisibilityClassification,
  string
> = {
  directory: "Visible in the directory",
  internal: "Internal",
  confidential: "Confidential",
  restricted: "Restricted",
};

export const DATA_SOURCE_TYPE = [
  "self_declared",
  "hr_entry",
  "document",
  "system_import",
  "external_verification",
] as const;
export type DataSourceType = (typeof DATA_SOURCE_TYPE)[number];

export const DATA_SOURCE_TYPE_LABEL: Record<DataSourceType, string> = {
  self_declared: "Self-declared",
  hr_entry: "Entered by HR",
  document: "From a document",
  system_import: "Imported",
  external_verification: "Externally verified",
};

export const PROFILE_SECTION_TYPE = [
  "employee_profile",
  "name",
  "biography",
  "photo",
  "contact",
  "address",
  "emergency_contact",
  "education",
  "certification",
  "skill",
  "language",
  "citizenship",
  "training",
  "career_history",
  "award",
  "professional_membership",
  "publication",
] as const;
export type ProfileSectionType = (typeof PROFILE_SECTION_TYPE)[number];

/**
 * The only `section_type` values `POST /{id}/verify/` accepts
 * (`profiles/serializers.py:1090`). The service layer supports all 11
 * verifiable sections but no HTTP path reaches it, so a generic per-section
 * verify UI is impossible — see docs/api-contracts/profiles.md gap 1.
 */
export const VERIFIABLE_SECTION_TYPES = [
  "employee_profile",
  "name",
  "biography",
] as const satisfies readonly ProfileSectionType[];
export type VerifiableSectionType = (typeof VERIFIABLE_SECTION_TYPES)[number];

export const CHANGE_ACTION_TYPE = [
  "create",
  "update",
  "verify",
  "dispute",
  "archive",
  "restore",
  "set_primary",
  "photo_upload",
  "photo_set_current",
  "photo_retire",
  "review",
] as const;
export type ChangeActionType = (typeof CHANGE_ACTION_TYPE)[number];

export const CHANGE_ACTION_TYPE_LABEL: Record<ChangeActionType, string> = {
  create: "Added",
  update: "Updated",
  verify: "Verified",
  dispute: "Disputed",
  archive: "Archived",
  restore: "Restored",
  set_primary: "Set as primary",
  photo_upload: "Photo uploaded",
  photo_set_current: "Photo set as current",
  photo_retire: "Photo retired",
  review: "Reviewed",
};

export const ACCESS_TYPE = [
  "detail_view",
  "restricted_view",
  "export",
  "identifier_lookup",
  "history_view",
] as const;
export type AccessType = (typeof ACCESS_TYPE)[number];

export const ACCESS_TYPE_LABEL: Record<AccessType, string> = {
  detail_view: "Viewed the profile",
  restricted_view: "Viewed confidential records",
  export: "Exported",
  identifier_lookup: "Looked up an identifier",
  history_view: "Viewed the history",
};

export const GENDER = ["female", "male", "other", "undisclosed"] as const;
export type Gender = (typeof GENDER)[number];

export const GENDER_LABEL: Record<Gender, string> = {
  female: "Female",
  male: "Male",
  other: "Other",
  undisclosed: "Prefer not to say",
};

export const LEGAL_SEX = ["female", "male", "other", "undisclosed"] as const;
export type LegalSex = (typeof LEGAL_SEX)[number];

export const LEGAL_SEX_LABEL: Record<LegalSex, string> = {
  female: "Female",
  male: "Male",
  other: "Other",
  undisclosed: "Prefer not to say",
};

export const MARITAL_STATUS = [
  "single",
  "married",
  "divorced",
  "widowed",
  "other",
  "undisclosed",
] as const;
export type MaritalStatus = (typeof MARITAL_STATUS)[number];

export const MARITAL_STATUS_LABEL: Record<MaritalStatus, string> = {
  single: "Single",
  married: "Married",
  divorced: "Divorced",
  widowed: "Widowed",
  other: "Other",
  undisclosed: "Prefer not to say",
};

export const CONTACT_TYPE = [
  "email",
  "phone",
  "mobile",
  "website",
  "other",
] as const;
export type ContactType = (typeof CONTACT_TYPE)[number];

export const CONTACT_TYPE_LABEL: Record<ContactType, string> = {
  email: "Email",
  phone: "Phone",
  mobile: "Mobile",
  website: "Website",
  other: "Other",
};

export const CONTACT_USAGE_TYPE = [
  "work",
  "personal",
  "emergency_secondary",
  "public_directory",
] as const;
export type ContactUsageType = (typeof CONTACT_USAGE_TYPE)[number];

export const CONTACT_USAGE_TYPE_LABEL: Record<ContactUsageType, string> = {
  work: "Work",
  personal: "Personal",
  emergency_secondary: "Emergency (secondary)",
  public_directory: "Public directory",
};

export const ADDRESS_TYPE = [
  "permanent",
  "current",
  "mailing",
  "other",
] as const;
export type AddressType = (typeof ADDRESS_TYPE)[number];

export const ADDRESS_TYPE_LABEL: Record<AddressType, string> = {
  permanent: "Permanent",
  current: "Current",
  mailing: "Mailing",
  other: "Other",
};

export const EDUCATION_COMPLETION_STATUS = [
  "completed",
  "in_progress",
  "incomplete",
  "awarded",
] as const;
export type EducationCompletionStatus =
  (typeof EDUCATION_COMPLETION_STATUS)[number];

export const EDUCATION_COMPLETION_STATUS_LABEL: Record<
  EducationCompletionStatus,
  string
> = {
  completed: "Completed",
  in_progress: "In progress",
  incomplete: "Incomplete",
  awarded: "Awarded",
};

export const PROFICIENCY_LEVEL = [
  "none",
  "basic",
  "intermediate",
  "advanced",
  "expert",
] as const;
export type ProficiencyLevel = (typeof PROFICIENCY_LEVEL)[number];

export const PROFICIENCY_LEVEL_LABEL: Record<ProficiencyLevel, string> = {
  none: "None",
  basic: "Basic",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
};

export const CERTIFICATION_STATUS = [
  "active",
  "expired",
  "revoked",
  "pending",
] as const;
export type CertificationStatus = (typeof CERTIFICATION_STATUS)[number];

export const CERTIFICATION_STATUS_LABEL: Record<CertificationStatus, string> = {
  active: "Active",
  expired: "Expired",
  revoked: "Revoked",
  pending: "Pending",
};

export const CITIZENSHIP_TYPE = [
  "birth",
  "descent",
  "naturalized",
  "other",
] as const;
export type CitizenshipType = (typeof CITIZENSHIP_TYPE)[number];

export const CITIZENSHIP_TYPE_LABEL: Record<CitizenshipType, string> = {
  birth: "By birth",
  descent: "By descent",
  naturalized: "Naturalized",
  other: "Other",
};

export const EMPLOYMENT_TYPE = [
  "permanent",
  "contract",
  "temporary",
  "internship",
  "consultant",
  "volunteer",
  "other",
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPE)[number];

export const EMPLOYMENT_TYPE_LABEL: Record<EmploymentType, string> = {
  permanent: "Permanent",
  contract: "Contract",
  temporary: "Temporary",
  internship: "Internship",
  consultant: "Consultant",
  volunteer: "Volunteer",
  other: "Other",
};

export const TRAINING_RESULT_STATUS = [
  "completed",
  "attended",
  "in_progress",
  "failed",
] as const;
export type TrainingResultStatus = (typeof TRAINING_RESULT_STATUS)[number];

export const TRAINING_RESULT_STATUS_LABEL: Record<
  TrainingResultStatus,
  string
> = {
  completed: "Completed",
  attended: "Attended",
  in_progress: "In progress",
  failed: "Not passed",
};

export const TRAINING_DELIVERY_MODE = [
  "in_person",
  "online",
  "hybrid",
] as const;
export type TrainingDeliveryMode = (typeof TRAINING_DELIVERY_MODE)[number];

export const TRAINING_DELIVERY_MODE_LABEL: Record<
  TrainingDeliveryMode,
  string
> = {
  in_person: "In person",
  online: "Online",
  hybrid: "Hybrid",
};

export const AWARD_SCOPE = [
  "internal",
  "national",
  "international",
  "professional",
  "academic",
] as const;
export type AwardScope = (typeof AWARD_SCOPE)[number];

export const AWARD_SCOPE_LABEL: Record<AwardScope, string> = {
  internal: "Internal",
  national: "National",
  international: "International",
  professional: "Professional",
  academic: "Academic",
};

export const PROFESSIONAL_MEMBERSHIP_STATUS = [
  "active",
  "expired",
  "lapsed",
  "honorary",
] as const;
export type ProfessionalMembershipStatus =
  (typeof PROFESSIONAL_MEMBERSHIP_STATUS)[number];

export const PROFESSIONAL_MEMBERSHIP_STATUS_LABEL: Record<
  ProfessionalMembershipStatus,
  string
> = {
  active: "Active",
  expired: "Expired",
  lapsed: "Lapsed",
  honorary: "Honorary",
};

export const PUBLICATION_CONTRIBUTION_TYPE = [
  "article",
  "book",
  "chapter",
  "conference_paper",
  "report",
  "thesis",
  "other",
] as const;
export type PublicationContributionType =
  (typeof PUBLICATION_CONTRIBUTION_TYPE)[number];

export const PUBLICATION_CONTRIBUTION_TYPE_LABEL: Record<
  PublicationContributionType,
  string
> = {
  article: "Article",
  book: "Book",
  chapter: "Chapter",
  conference_paper: "Conference paper",
  report: "Report",
  thesis: "Thesis",
  other: "Other",
};

/**
 * `education_level` is a free CharField(64) on the backend — there is
 * deliberately NO enum, which is also why the directory's `education_level`
 * filter has no value domain. These are a UI convenience for an editable
 * select, not a contract: the field accepts any string.
 */
export const EDUCATION_LEVEL_SUGGESTIONS = [
  "SLC / SEE",
  "Intermediate / +2",
  "Bachelor's",
  "Master's",
  "MPhil",
  "PhD",
  "Diploma",
  "Certificate",
] as const;

/* ------------------------------------------------------------------------ */
/* Completion                                                                */
/* ------------------------------------------------------------------------ */

/**
 * The nine equally-weighted groups behind `completion_percentage`
 * (`profiles/selectors.py:33-43`). This is the spine of onboarding and of the
 * profile completion card.
 *
 * Do NOT conflate these with the other two profiles vocabularies: the 13
 * plural labels in `Completion.unverified_sections` (`names`, `addresses`,
 * `career_history`, …) and the 17 `ProfileSectionType` enum values are
 * separate string sets that overlap without matching.
 */
export const COMPLETION_GROUP = [
  "identity",
  "photo",
  "biography",
  "work_directory_contact",
  "emergency_contact",
  "education",
  "skills",
  "language",
  "review_status",
] as const;
export type CompletionGroup = (typeof COMPLETION_GROUP)[number];

export const COMPLETION_GROUP_LABEL: Record<CompletionGroup, string> = {
  identity: "Your name",
  photo: "A photo",
  biography: "About you",
  work_directory_contact: "A work contact",
  emergency_contact: "An emergency contact",
  education: "Education",
  skills: "Skills",
  language: "Languages",
  review_status: "HR review",
};

/**
 * The groups a subject can be *asked* about — everything except
 * `review_status`, which is satisfied only by `last_reviewed_at` and stamped by
 * HR via `POST /{id}/review/`. A "what's left for you to do" count must exclude
 * it, or the most diligent possible user is stuck at 8/9 with no way to finish.
 *
 * **Being asked is not the same as being able.** Only the `biography` group is
 * reachable with no permission provisioning: `_assert_self_or_permission(...,
 * self_service=True)` is called from exactly one view, `SelfBiographyView.patch`
 * (`profiles/views.py:176-193`). Names, photos and every section go through the
 * permission engine with an administrative key
 * (`profiles.profile_name.create`, `profiles.profile_skill.create`, …), which
 * an ordinary employee typically does not hold.
 *
 * So a completion checklist built on this list is a list of what the
 * *organization* still needs, not a to-do list the user can necessarily clear.
 * Surfaces must handle a `403` per item as an explained, expected state — see
 * `isProfilesPermissionDenied` — rather than presenting an actionable control
 * that always fails.
 */
export const SUBJECT_FILLABLE_COMPLETION_GROUPS = COMPLETION_GROUP.filter(
  (group): group is Exclude<CompletionGroup, "review_status"> =>
    group !== "review_status",
);

/**
 * The one completion group a subject can always satisfy themselves, whatever
 * their role bindings. Useful for deciding whether an onboarding flow can
 * promise progress or must warn that an administrator has to act.
 */
export const OWNERSHIP_AUTHORIZED_COMPLETION_GROUPS = [
  "biography",
] as const satisfies readonly CompletionGroup[];
