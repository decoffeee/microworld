/**
 * Profiles-domain DTOs, field-for-field from docs/api-contracts/profiles.md
 * (backend v1.3.0), which in turn traces to `profiles/serializers.py`. Where the
 * backend docs and the serializers disagree the serializers win — notably
 * `CurrentPosition` / `CurrentUnit`, whose shapes are NOT the ones in
 * `INTEGRATION.md` §4.
 *
 * Read types are what the API returns; `*Write` types are what it accepts. No
 * write type carries a server-owned field (`verification_status`, `verified_at`,
 * `verified_by`, `normalized_*`, `created_by`, `updated_by`, `profile`).
 */

import type { BikramSambatDate, Page, Paginated } from "@/lib/work";
import type {
  AccessType,
  AddressType,
  AwardScope,
  CertificationStatus,
  ChangeActionType,
  CitizenshipType,
  CompletionGroup,
  ContactType,
  ContactUsageType,
  DataSourceType,
  EducationCompletionStatus,
  EmploymentType,
  Gender,
  LegalSex,
  MaritalStatus,
  NameType,
  PhotoType,
  ProficiencyLevel,
  ProfessionalMembershipStatus,
  ProfileSectionType,
  ProfileStatus,
  PublicationContributionType,
  TrainingDeliveryMode,
  TrainingResultStatus,
  VerifiableSectionType,
  VerificationStatus,
  VisibilityClassification,
} from "./enums";

/**
 * Pagination and BS dates are identical across `work` and `profiles` (both come
 * from `core`), so they are re-exported rather than redeclared — one shape, one
 * `toPage`.
 */
export type { BikramSambatDate, Page, Paginated };

/* ------------------------------------------------------------------------ */
/* Employee profile                                                          */
/* ------------------------------------------------------------------------ */

/** List shape, and what `GET /me/contexts/` returns (as a plain array). */
export interface EmployeeProfileSummary {
  id: string;
  organization_id: string;
  membership_id: string;
  preferred_display_name: string;
  profile_status: ProfileStatus;
  verification_status: VerificationStatus;
  completion_percentage: number;
  is_directory_visible: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Position/unit projections — `serializers.py:57-68`. NOT the
 * `{ id, code, title_np, title_en }` shape `INTEGRATION.md` §4 shows.
 */
export interface CurrentPosition {
  position_id: string;
  position_title_np: string;
  position_title_en: string;
  unit_id: string | null;
}

export interface CurrentUnit {
  unit_id: string;
  unit_name_np: string;
  unit_name_en: string;
}

/**
 * Admin detail shape. Note what is absent: `archived_by`, `created_by`,
 * `updated_by`, and every confidential section (contacts, addresses, emergency
 * contacts, citizenships) — those are reachable only through their own
 * endpoints, so a profile page must fetch them separately.
 */
export interface EmployeeProfileAdmin {
  id: string;
  organization_id: string;
  membership_id: string;
  preferred_display_name: string;
  biography_summary: string;
  professional_summary: string;
  profile_status: ProfileStatus;
  verification_status: VerificationStatus;
  completion_percentage: number;
  is_directory_visible: boolean;
  last_reviewed_at: string | null;
  last_reviewed_at_bs: BikramSambatDate | null;
  /** No `_bs` sibling, unlike `last_reviewed_at`. */
  next_review_due_at: string | null;
  /** No `_bs` sibling. */
  archived_at: string | null;
  archive_reason: string;
  names: ProfileName[];
  biography: ProfileBiographyPublic;
  education: ProfileEducation[];
  certifications: ProfileCertification[];
  skills: ProfileSkill[];
  languages: ProfileLanguage[];
  training: ProfileTraining[];
  career_history: ProfileCareerHistory[];
  awards: ProfileAward[];
  professional_memberships: ProfileProfessionalMembership[];
  publications: ProfilePublication[];
  current_position: CurrentPosition | null;
  current_unit: CurrentUnit | null;
  current_photo: ProfilePhoto | null;
  created_at: string;
  updated_at: string;
}

/**
 * `GET /me/` and the `PATCH /me/biography/` response. Identical to the admin
 * shape except `biography` carries the full confidential object — date of
 * birth, gender, legal sex, marital status, internal biography.
 */
export interface EmployeeProfileSelf extends Omit<
  EmployeeProfileAdmin,
  "biography"
> {
  biography: ProfileBiography;
}

/**
 * Directory card. Deliberately narrower than the admin shape and can never
 * carry the confidential biography, personal contacts, or emergency contacts —
 * `q` does not even search them.
 */
export interface EmployeeProfileDirectory {
  id: string;
  organization_id: string;
  preferred_display_name: string;
  biography_summary: string;
  is_directory_visible: boolean;
  primary_name: {
    full_name: string;
    native_script_full_name: string;
  } | null;
  current_position: CurrentPosition | null;
  current_unit: CurrentUnit | null;
  current_photo: ProfilePhoto | null;
  /** Active skills only. */
  skills: { skill_name: string; proficiency_level: ProficiencyLevel }[];
  languages: { language_name: string; is_native: boolean }[];
}

export interface EmployeeProfileWrite {
  preferred_display_name?: string;
  biography_summary?: string;
  professional_summary?: string;
  is_directory_visible?: boolean;
}

/* ------------------------------------------------------------------------ */
/* Names                                                                     */
/* ------------------------------------------------------------------------ */

export interface ProfileName {
  id: string;
  name_type: NameType;
  honorific: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  native_script_full_name: string;
  latin_transliteration: string;
  is_primary: boolean;
  valid_from: string | null;
  valid_from_bs: BikramSambatDate | null;
  valid_to: string | null;
  valid_to_bs: BikramSambatDate | null;
  verification_status: VerificationStatus;
  source_type: DataSourceType;
  source_reference: string;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Creating a name with `is_primary` demotes the prior primary of that type.
 * Changing primacy on an existing name goes through `set-primary/` instead —
 * setting the flag on a write is `PROFILES_PROFILE_NAME_PRIMARY_CONFLICT`.
 */
export interface ProfileNameWrite {
  name_type: NameType;
  full_name: string;
  honorific?: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  native_script_full_name?: string;
  latin_transliteration?: string;
  is_primary?: boolean;
  valid_from?: string | null;
  valid_to?: string | null;
  source_type?: DataSourceType;
  source_reference?: string;
}

export type ProfileNameUpdate = Partial<ProfileNameWrite>;

/* ------------------------------------------------------------------------ */
/* Biography                                                                 */
/* ------------------------------------------------------------------------ */

/** Full confidential biography — returned only on the `/me/` (self) shape. */
export interface ProfileBiography {
  date_of_birth: string | null;
  date_of_birth_bs: BikramSambatDate | null;
  place_of_birth: string;
  nationality_text: string;
  /** Blank-allowed on the backend, so `""` is a real value, not a bug. */
  gender_value: Gender | "";
  legal_sex_value: LegalSex | "";
  marital_status: MaritalStatus | "";
  pronouns: string;
  professional_interests: string;
  areas_of_expertise: string;
  public_biography: string;
  internal_biography: string;
  verification_status: VerificationStatus;
  source_type: DataSourceType;
  verified_at: string | null;
}

/** What a non-self reader sees embedded on the admin/directory shapes. */
export type ProfileBiographyPublic = Pick<
  ProfileBiography,
  "pronouns" | "areas_of_expertise" | "public_biography"
>;

/**
 * `PATCH /me/biography/` body — the ONLY biography write path in the module.
 * An HR administrator cannot set another person's date of birth, gender, legal
 * sex or marital status at all.
 */
export interface ProfileBiographyWrite {
  date_of_birth?: string | null;
  place_of_birth?: string;
  nationality_text?: string;
  gender_value?: Gender | "";
  legal_sex_value?: LegalSex | "";
  marital_status?: MaritalStatus | "";
  pronouns?: string;
  professional_interests?: string;
  areas_of_expertise?: string;
  public_biography?: string;
  internal_biography?: string;
  reason?: string;
}

/* ------------------------------------------------------------------------ */
/* Photos                                                                    */
/* ------------------------------------------------------------------------ */

export interface ProfilePhoto {
  id: string;
  /**
   * An AUTHENTICATED endpoint, not a static asset — a bare `<img src>` 401s.
   * Go through `usePhotoObjectUrl` in `./photos`. `null` means the photo
   * predates the file lake and `migrate_profile_photos_to_documents` has not
   * run: render a placeholder, never an error.
   */
  image_url: string | null;
  mime_type: string;
  size_bytes: number;
  width: number;
  height: number;
  /**
   * Of the STORED bytes. Images are re-encoded on ingest, so this will not
   * match a hash of the file that was uploaded.
   */
  sha256_checksum: string;
  photo_type: PhotoType;
  is_current: boolean;
  visibility_classification: VisibilityClassification;
  verified_at: string | null;
  superseded_at: string | null;
  /** This IS the upload time — there is no `uploaded_at`. */
  created_at: string;
}

export interface ProfilePhotoUpload {
  image: File;
  photo_type?: PhotoType;
  visibility_classification?: VisibilityClassification;
  /** Defaults to `true` server-side. */
  make_current?: boolean;
}

/* ------------------------------------------------------------------------ */
/* Completion, history, access                                               */
/* ------------------------------------------------------------------------ */

export interface Completion {
  completion_percentage: number;
  /** Always all nine groups. */
  groups_evaluated: CompletionGroup[];
  groups_completed: CompletionGroup[];
  groups_missing: CompletionGroup[];
  /**
   * Plural section labels (`names`, `addresses`, `career_history`, …) — a
   * THIRD vocabulary, matching neither `CompletionGroup` nor
   * `ProfileSectionType`. Left as `string[]` deliberately so nothing is
   * tempted to cast it into one of the other two.
   */
  unverified_sections: string[];
}

export interface ProfileChangeEvent {
  id: string;
  action_type: ChangeActionType;
  section_type: ProfileSectionType;
  object_type: string;
  object_id: string | null;
  changed_field_names: string[];
  change_summary: string;
  change_reason: string;
  source_type: DataSourceType | "";
  permission_key: string;
  actor_username: string;
  occurred_at: string;
}

export interface ProfileAccessEvent {
  id: string;
  access_type: AccessType;
  field_groups: string[];
  permission_key: string;
  access_reason: string;
  viewer_username: string;
  occurred_at: string;
}

/** `POST /{id}/verify/` — only three `section_type` values are accepted. */
export interface VerifyProfilePayload {
  section_type: VerifiableSectionType;
  object_id?: string | null;
  status?: Extract<
    VerificationStatus,
    "verified" | "disputed" | "partially_verified"
  >;
  source_type?: DataSourceType;
  source_reference?: string;
  note?: string;
}

/* ------------------------------------------------------------------------ */
/* Section records                                                           */
/* ------------------------------------------------------------------------ */

/** Fields every verifiable section record carries on read. */
interface VerifiableRead {
  id: string;
  verification_status: VerificationStatus;
  source_type: DataSourceType;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Provenance fields every verifiable section record accepts on write. */
interface VerifiableWrite {
  source_type?: DataSourceType;
  source_reference?: string;
}

/**
 * Contacts are NOT a verifiable record — no `verification_status` /
 * `source_type`, an `is_verified` boolean instead, and no `source_*` on write.
 */
export interface ProfileContact {
  id: string;
  contact_type: ContactType;
  usage_type: ContactUsageType;
  value: string;
  is_primary: boolean;
  is_verified: boolean;
  verified_at: string | null;
  valid_from: string | null;
  valid_from_bs: BikramSambatDate | null;
  valid_to: string | null;
  valid_to_bs: BikramSambatDate | null;
  visibility_classification: VisibilityClassification;
  created_at: string;
  updated_at: string;
}

export interface ProfileContactWrite {
  contact_type: ContactType;
  usage_type: ContactUsageType;
  value: string;
  is_primary?: boolean;
  valid_from?: string | null;
  valid_to?: string | null;
  /** Defaults to `confidential` server-side — set `directory` for work contacts. */
  visibility_classification?: VisibilityClassification;
}

export interface ProfileAddress extends VerifiableRead {
  address_type: AddressType;
  country_code: string;
  country_name: string;
  province_state: string;
  district_county: string;
  local_level: string;
  ward: string;
  street_locality: string;
  postal_code: string;
  formatted_address: string;
  valid_from: string | null;
  valid_from_bs: BikramSambatDate | null;
  valid_to: string | null;
  valid_to_bs: BikramSambatDate | null;
  is_primary: boolean;
  visibility_classification: VisibilityClassification;
}

export interface ProfileAddressWrite extends VerifiableWrite {
  address_type: AddressType;
  country_code?: string;
  country_name?: string;
  province_state?: string;
  district_county?: string;
  local_level?: string;
  ward?: string;
  street_locality?: string;
  postal_code?: string;
  formatted_address?: string;
  valid_from?: string | null;
  valid_to?: string | null;
  is_primary?: boolean;
  visibility_classification?: VisibilityClassification;
}

/**
 * Not a verifiable record, and carries no `_bs` blocks. Every list read writes
 * a `restricted_view` access event against the viewer — do not prefetch or poll.
 */
export interface ProfileEmergencyContact {
  id: string;
  full_name: string;
  relationship: string;
  primary_phone: string;
  secondary_phone: string;
  email: string;
  address_summary: string;
  priority: number;
  is_active: boolean;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileEmergencyContactWrite {
  full_name: string;
  relationship?: string;
  primary_phone?: string;
  secondary_phone?: string;
  email?: string;
  address_summary?: string;
  priority?: number;
  is_active?: boolean;
}

export interface ProfileEducation extends VerifiableRead {
  institution_name: string;
  institution_type: string;
  /** Free text on the backend — there is no enum. */
  education_level: string;
  qualification: string;
  field_of_study: string;
  start_date: string | null;
  start_date_bs: BikramSambatDate | null;
  end_date: string | null;
  end_date_bs: BikramSambatDate | null;
  completion_status: EducationCompletionStatus;
  grade_result: string;
  country_code: string;
  country_name: string;
  honors: string;
}

export interface ProfileEducationWrite extends VerifiableWrite {
  institution_name: string;
  institution_type?: string;
  education_level?: string;
  qualification?: string;
  field_of_study?: string;
  start_date?: string | null;
  end_date?: string | null;
  completion_status?: EducationCompletionStatus;
  grade_result?: string;
  country_code?: string;
  country_name?: string;
  honors?: string;
}

export interface ProfileCertification extends VerifiableRead {
  name: string;
  issuer: string;
  /** Masked server-side — the raw identifier is never returned. */
  credential_identifier_masked: string;
  issue_date: string | null;
  issue_date_bs: BikramSambatDate | null;
  expiry_date: string | null;
  expiry_date_bs: BikramSambatDate | null;
  status: CertificationStatus;
  jurisdiction: string;
  renewal_required: boolean;
}

export interface ProfileCertificationWrite extends VerifiableWrite {
  name: string;
  issuer?: string;
  credential_identifier_masked?: string;
  issue_date?: string | null;
  /** Must be >= `issue_date` (`PROFILES_PROFILE_CERTIFICATION_DATE_INVALID`). */
  expiry_date?: string | null;
  status?: CertificationStatus;
  jurisdiction?: string;
  renewal_required?: boolean;
}

export interface ProfileSkill extends VerifiableRead {
  skill_name: string;
  skill_category: string;
  proficiency_level: ProficiencyLevel;
  /** A backend Decimal — DRF serializes it as a string, e.g. `"12.5"`. */
  years_experience: string | null;
  last_used_at: string | null;
  last_used_at_bs: BikramSambatDate | null;
  is_active: boolean;
}

export interface ProfileSkillWrite extends VerifiableWrite {
  skill_name: string;
  skill_category?: string;
  proficiency_level?: ProficiencyLevel;
  years_experience?: string | number | null;
  last_used_at?: string | null;
  is_active?: boolean;
}

/** Carries no `_bs` blocks, and no `source_type` on read. */
export interface ProfileLanguage {
  id: string;
  language_name: string;
  language_code: string;
  /** Blank-allowed with no default — `""` is a real value. */
  speaking_level: ProficiencyLevel | "";
  reading_level: ProficiencyLevel | "";
  writing_level: ProficiencyLevel | "";
  listening_level: ProficiencyLevel | "";
  is_native: boolean;
  verification_status: VerificationStatus;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileLanguageWrite extends VerifiableWrite {
  language_name: string;
  language_code?: string;
  speaking_level?: ProficiencyLevel | "";
  reading_level?: ProficiencyLevel | "";
  writing_level?: ProficiencyLevel | "";
  listening_level?: ProficiencyLevel | "";
  is_native?: boolean;
}

export interface ProfileCitizenship extends VerifiableRead {
  country_code: string;
  country_name: string;
  citizenship_type: CitizenshipType | "";
  acquired_at: string | null;
  acquired_at_bs: BikramSambatDate | null;
  ended_at: string | null;
  ended_at_bs: BikramSambatDate | null;
  is_primary: boolean;
}

export interface ProfileCitizenshipWrite extends VerifiableWrite {
  country_code?: string;
  country_name: string;
  citizenship_type?: CitizenshipType | "";
  acquired_at?: string | null;
  ended_at?: string | null;
  is_primary?: boolean;
}

export interface ProfileTraining extends VerifiableRead {
  title: string;
  provider: string;
  category: string;
  start_date: string | null;
  start_date_bs: BikramSambatDate | null;
  completion_date: string | null;
  completion_date_bs: BikramSambatDate | null;
  /** A backend Decimal — serialized as a string. */
  duration_hours: string | null;
  delivery_mode: TrainingDeliveryMode | "";
  result_status: TrainingResultStatus;
  /** A reference string, not a file — no section resource accepts an upload. */
  certificate_reference: string;
  skills_summary: string;
}

export interface ProfileTrainingWrite extends VerifiableWrite {
  title: string;
  provider?: string;
  category?: string;
  start_date?: string | null;
  completion_date?: string | null;
  duration_hours?: string | number | null;
  delivery_mode?: TrainingDeliveryMode | "";
  result_status?: TrainingResultStatus;
  certificate_reference?: string;
  skills_summary?: string;
}

export interface ProfileCareerHistory extends VerifiableRead {
  employer_name: string;
  department_text: string;
  position_title: string;
  employment_type: EmploymentType | "";
  start_date: string | null;
  start_date_bs: BikramSambatDate | null;
  end_date: string | null;
  end_date_bs: BikramSambatDate | null;
  location_text: string;
  responsibilities: string;
  achievements: string;
}

export interface ProfileCareerHistoryWrite extends VerifiableWrite {
  employer_name: string;
  department_text?: string;
  position_title?: string;
  employment_type?: EmploymentType | "";
  start_date?: string | null;
  end_date?: string | null;
  location_text?: string;
  responsibilities?: string;
  achievements?: string;
}

export interface ProfileAward extends VerifiableRead {
  title: string;
  issuing_body: string;
  category: string;
  award_date: string | null;
  award_date_bs: BikramSambatDate | null;
  scope: AwardScope | "";
  description: string;
}

export interface ProfileAwardWrite extends VerifiableWrite {
  title: string;
  issuing_body?: string;
  category?: string;
  award_date?: string | null;
  scope?: AwardScope | "";
  description?: string;
}

export interface ProfileProfessionalMembership extends VerifiableRead {
  organization_name: string;
  membership_type: string;
  membership_identifier_masked: string;
  start_date: string | null;
  start_date_bs: BikramSambatDate | null;
  end_date: string | null;
  end_date_bs: BikramSambatDate | null;
  status: ProfessionalMembershipStatus;
  jurisdiction: string;
}

export interface ProfileProfessionalMembershipWrite extends VerifiableWrite {
  organization_name: string;
  membership_type?: string;
  membership_identifier_masked?: string;
  start_date?: string | null;
  end_date?: string | null;
  status?: ProfessionalMembershipStatus;
  jurisdiction?: string;
}

export interface ProfilePublication extends VerifiableRead {
  title: string;
  contribution_type: PublicationContributionType | "";
  publisher: string;
  publication_date: string | null;
  publication_date_bs: BikramSambatDate | null;
  url_reference: string;
  external_identifier: string;
  contribution_role: string;
  summary: string;
}

export interface ProfilePublicationWrite extends VerifiableWrite {
  title: string;
  contribution_type?: PublicationContributionType | "";
  publisher?: string;
  publication_date?: string | null;
  /** Must be http(s) (`PROFILES_PROFILE_URL_INVALID`). */
  url_reference?: string;
  external_identifier?: string;
  contribution_role?: string;
  summary?: string;
}

/* ------------------------------------------------------------------------ */
/* Section dispatch                                                          */
/* ------------------------------------------------------------------------ */

/**
 * URL path segments for the 13 uniform section resources. The permission base
 * is NOT derivable from the segment — `emergency-contacts` maps to
 * `profiles.emergency_contact` and `professional-memberships` to
 * `profiles.professional_membership`, both breaking the `profile_` prefix.
 * `./api` holds the authoritative segment → key table.
 */
export const SECTION_SEGMENT = [
  "contacts",
  "addresses",
  "emergency-contacts",
  "education",
  "certifications",
  "skills",
  "languages",
  "citizenships",
  "training",
  "career-history",
  "awards",
  "professional-memberships",
  "publications",
] as const;
export type SectionSegment = (typeof SECTION_SEGMENT)[number];

/** Read shape per segment, so a generic section list stays typed. */
export interface SectionReadMap {
  contacts: ProfileContact;
  addresses: ProfileAddress;
  "emergency-contacts": ProfileEmergencyContact;
  education: ProfileEducation;
  certifications: ProfileCertification;
  skills: ProfileSkill;
  languages: ProfileLanguage;
  citizenships: ProfileCitizenship;
  training: ProfileTraining;
  "career-history": ProfileCareerHistory;
  awards: ProfileAward;
  "professional-memberships": ProfileProfessionalMembership;
  publications: ProfilePublication;
}

/** Write shape per segment. */
export interface SectionWriteMap {
  contacts: ProfileContactWrite;
  addresses: ProfileAddressWrite;
  "emergency-contacts": ProfileEmergencyContactWrite;
  education: ProfileEducationWrite;
  certifications: ProfileCertificationWrite;
  skills: ProfileSkillWrite;
  languages: ProfileLanguageWrite;
  citizenships: ProfileCitizenshipWrite;
  training: ProfileTrainingWrite;
  "career-history": ProfileCareerHistoryWrite;
  awards: ProfileAwardWrite;
  "professional-memberships": ProfileProfessionalMembershipWrite;
  publications: ProfilePublicationWrite;
}

/* ------------------------------------------------------------------------ */
/* Query params                                                              */
/* ------------------------------------------------------------------------ */

export interface ProfileListParams {
  /**
   * Required in practice. The backend applies the organization filter only
   * when it is supplied (`profiles/selectors.py:68-71`), so omitting it lets an
   * actor holding a global-scoped grant read profiles across every
   * organization — and runs the permission check at `organization_id=null`,
   * which nothing but a global grant satisfies anyway.
   */
  organization: string;
  profile_status?: ProfileStatus;
  verification_status?: VerificationStatus;
  directory_visible?: boolean;
  page?: number;
  page_size?: number;
}

/**
 * `organization` is hard-required (400 `PROFILES_PROFILE_CONTEXT_REQUIRED`
 * without it) and never defaults to the caller's organization.
 * `profile_completion_min`/`_max` parse as ints and are silently dropped if
 * unparseable — send numbers, not strings.
 */
export interface DirectoryParams {
  organization: string;
  q?: string;
  profile_status?: ProfileStatus;
  verification_status?: VerificationStatus;
  membership_status?: string;
  skill?: string;
  language?: string;
  education_level?: string;
  certification_status?: CertificationStatus;
  organization_unit_id?: string;
  include_descendant_units?: boolean;
  position_id?: string;
  directory_visible?: boolean;
  has_photo?: boolean;
  profile_completion_min?: number;
  profile_completion_max?: number;
  page?: number;
  page_size?: number;
}
