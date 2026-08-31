import {
  ADDRESS_TYPE_LABEL,
  AWARD_SCOPE_LABEL,
  CERTIFICATION_STATUS_LABEL,
  CITIZENSHIP_TYPE_LABEL,
  CONTACT_TYPE_LABEL,
  CONTACT_USAGE_TYPE_LABEL,
  EDUCATION_COMPLETION_STATUS_LABEL,
  EDUCATION_LEVEL_SUGGESTIONS,
  EMPLOYMENT_TYPE_LABEL,
  PROFESSIONAL_MEMBERSHIP_STATUS_LABEL,
  PROFICIENCY_LEVEL_LABEL,
  PUBLICATION_CONTRIBUTION_TYPE_LABEL,
  TRAINING_DELIVERY_MODE_LABEL,
  TRAINING_RESULT_STATUS_LABEL,
  VISIBILITY_CLASSIFICATION_LABEL,
} from "@/lib/profiles/enums";
import type { SectionSegment } from "@/lib/profiles/types";

/**
 * The one table describing all thirteen profile sections.
 *
 * Every section is the same four endpoints over a different shape, so the UI is
 * driven from here rather than written thirteen times. `SectionList` and
 * `SectionFormModal` read this; adding a field is a line in this file, not a
 * new component.
 *
 * Two things it encodes that are not cosmetic:
 *
 * - **`embedded`** — whether the section already arrives on the profile payload.
 *   The eight "internal" sections do; the four confidential ones (contacts,
 *   addresses, emergency contacts, citizenships) are reachable only through
 *   their own endpoints and must be fetched separately.
 * - **`audited`** — whether *reading* the list writes an access event naming the
 *   viewer. Only emergency contacts do, and they must therefore never be loaded
 *   on mount.
 */

export type FieldControl =
  | { kind: "text"; placeholder?: string }
  | { kind: "textarea"; placeholder?: string; rows?: number }
  | { kind: "number"; placeholder?: string }
  | { kind: "date" }
  | { kind: "switch" }
  | { kind: "select"; options: Record<string, string> }
  | { kind: "autocomplete"; options: readonly string[]; placeholder?: string };

export interface SectionField {
  /** Key on the section's `*Write` type. */
  name: string;
  label: string;
  control: FieldControl;
  required?: boolean;
  /** Shown under the input where the field needs explaining. */
  help?: string;
}

export interface SectionDefinition {
  segment: SectionSegment;
  /** Plural, for the section heading. */
  title: string;
  /** Singular, for "Add a …" and the modal title. */
  singular: string;
  /** One line on what the section is for, shown when it is empty. */
  description: string;
  /** Field to use as each row's headline. */
  primaryField: string;
  /** Optional second line on each row. */
  secondaryFields?: string[];
  /** Already present on the profile detail payload. */
  embedded: boolean;
  /** Reading the list writes a `restricted_view` access event. */
  audited: boolean;
  /** Whether records carry a verification status worth badging. */
  verifiable: boolean;
  /** Records support `is_active`, the only available stand-in for deletion. */
  deactivatable: boolean;
  fields: SectionField[];
}

const dateField = (name: string, label: string): SectionField => ({
  name,
  label,
  control: { kind: "date" },
});

export const SECTION_DEFINITIONS: SectionDefinition[] = [
  {
    segment: "contacts",
    title: "Contact details",
    singular: "contact",
    description:
      "How you can be reached. Work contacts appear in the staff directory; personal ones never do.",
    primaryField: "value",
    secondaryFields: ["usage_type"],
    embedded: false,
    audited: false,
    verifiable: false,
    deactivatable: false,
    fields: [
      {
        name: "contact_type",
        label: "Kind",
        control: { kind: "select", options: CONTACT_TYPE_LABEL },
        required: true,
      },
      {
        name: "usage_type",
        label: "Used for",
        control: { kind: "select", options: CONTACT_USAGE_TYPE_LABEL },
        required: true,
      },
      {
        name: "value",
        label: "Value",
        control: { kind: "text", placeholder: "you@ministry.gov.np" },
        required: true,
      },
      {
        name: "visibility_classification",
        label: "Who can see it",
        control: {
          kind: "select",
          options: VISIBILITY_CLASSIFICATION_LABEL,
        },
        help: "Defaults to confidential. Choose “Visible in the directory” for a work contact.",
      },
      { name: "is_primary", label: "Primary", control: { kind: "switch" } },
    ],
  },
  {
    segment: "addresses",
    title: "Addresses",
    singular: "address",
    description: "Your permanent and current addresses. Kept confidential.",
    primaryField: "formatted_address",
    secondaryFields: ["address_type"],
    embedded: false,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "address_type",
        label: "Kind",
        control: { kind: "select", options: ADDRESS_TYPE_LABEL },
        required: true,
      },
      {
        name: "province_state",
        label: "Province",
        control: { kind: "text" },
      },
      {
        name: "district_county",
        label: "District",
        control: { kind: "text" },
      },
      {
        name: "local_level",
        label: "Municipality / Rural municipality",
        control: { kind: "text" },
      },
      { name: "ward", label: "Ward", control: { kind: "text" } },
      {
        name: "street_locality",
        label: "Street or locality",
        control: { kind: "text" },
      },
      { name: "postal_code", label: "Postal code", control: { kind: "text" } },
      {
        name: "formatted_address",
        label: "Full address",
        control: { kind: "textarea", rows: 2 },
        help: "How the address should be written out in full.",
      },
      { name: "is_primary", label: "Primary", control: { kind: "switch" } },
    ],
  },
  {
    segment: "emergency-contacts",
    title: "Emergency contacts",
    singular: "emergency contact",
    description:
      "Who to reach if something happens to you at work. Visible only to HR — and every time someone looks, the system records who did.",
    primaryField: "full_name",
    secondaryFields: ["relationship", "primary_phone"],
    embedded: false,
    audited: true,
    verifiable: false,
    deactivatable: true,
    fields: [
      {
        name: "full_name",
        label: "Their name",
        control: { kind: "text" },
        required: true,
      },
      {
        name: "relationship",
        label: "Relationship to you",
        control: { kind: "text", placeholder: "Spouse, parent, sibling…" },
      },
      {
        name: "primary_phone",
        label: "Phone",
        control: { kind: "text", placeholder: "98XXXXXXXX" },
      },
      {
        name: "secondary_phone",
        label: "Another phone",
        control: { kind: "text" },
      },
      { name: "email", label: "Email", control: { kind: "text" } },
      {
        name: "address_summary",
        label: "Address",
        control: { kind: "textarea", rows: 2 },
      },
      {
        name: "priority",
        label: "Order to try",
        control: { kind: "number", placeholder: "1" },
        help: "1 is contacted first.",
      },
    ],
  },
  {
    segment: "education",
    title: "Education",
    singular: "qualification",
    description: "Where you studied and what you qualified in.",
    primaryField: "institution_name",
    secondaryFields: ["qualification", "education_level"],
    embedded: true,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "institution_name",
        label: "Institution",
        control: { kind: "text", placeholder: "Tribhuvan University" },
        required: true,
      },
      {
        name: "education_level",
        label: "Level",
        control: {
          kind: "autocomplete",
          options: EDUCATION_LEVEL_SUGGESTIONS,
          placeholder: "Bachelor's",
        },
        help: "Free text — type anything if none of the suggestions fit.",
      },
      {
        name: "qualification",
        label: "Qualification",
        control: { kind: "text", placeholder: "BA Public Administration" },
      },
      {
        name: "field_of_study",
        label: "Subject",
        control: { kind: "text" },
      },
      dateField("start_date", "Started"),
      dateField("end_date", "Finished"),
      {
        name: "completion_status",
        label: "Status",
        control: {
          kind: "select",
          options: EDUCATION_COMPLETION_STATUS_LABEL,
        },
      },
      { name: "grade_result", label: "Result", control: { kind: "text" } },
    ],
  },
  {
    segment: "certifications",
    title: "Certifications",
    singular: "certification",
    description:
      "Licences and certificates you hold. Expiry dates matter — a lapsed certification can block work that depends on it.",
    primaryField: "name",
    secondaryFields: ["issuer", "status"],
    embedded: true,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "name",
        label: "Certification",
        control: { kind: "text" },
        required: true,
      },
      { name: "issuer", label: "Issued by", control: { kind: "text" } },
      dateField("issue_date", "Issued"),
      dateField("expiry_date", "Expires"),
      {
        name: "status",
        label: "Status",
        control: { kind: "select", options: CERTIFICATION_STATUS_LABEL },
      },
      {
        name: "jurisdiction",
        label: "Jurisdiction",
        control: { kind: "text" },
      },
      {
        name: "renewal_required",
        label: "Needs renewing",
        control: { kind: "switch" },
      },
    ],
  },
  {
    segment: "skills",
    title: "Skills",
    singular: "skill",
    description:
      "What colleagues can find you by. This feeds directory search directly.",
    primaryField: "skill_name",
    secondaryFields: ["proficiency_level", "skill_category"],
    embedded: true,
    audited: false,
    verifiable: true,
    deactivatable: true,
    fields: [
      {
        name: "skill_name",
        label: "Skill",
        control: { kind: "text", placeholder: "Legal drafting" },
        required: true,
      },
      { name: "skill_category", label: "Category", control: { kind: "text" } },
      {
        name: "proficiency_level",
        label: "Level",
        control: { kind: "select", options: PROFICIENCY_LEVEL_LABEL },
      },
      {
        name: "years_experience",
        label: "Years of experience",
        control: { kind: "number", placeholder: "5" },
      },
      dateField("last_used_at", "Last used"),
    ],
  },
  {
    segment: "languages",
    title: "Languages",
    singular: "language",
    description: "Languages you can work in. Also feeds directory search.",
    primaryField: "language_name",
    secondaryFields: ["speaking_level"],
    embedded: true,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "language_name",
        label: "Language",
        control: { kind: "text", placeholder: "Nepali" },
        required: true,
      },
      {
        name: "is_native",
        label: "First language",
        control: { kind: "switch" },
      },
      {
        name: "speaking_level",
        label: "Speaking",
        control: { kind: "select", options: PROFICIENCY_LEVEL_LABEL },
      },
      {
        name: "reading_level",
        label: "Reading",
        control: { kind: "select", options: PROFICIENCY_LEVEL_LABEL },
      },
      {
        name: "writing_level",
        label: "Writing",
        control: { kind: "select", options: PROFICIENCY_LEVEL_LABEL },
      },
      {
        name: "listening_level",
        label: "Listening",
        control: { kind: "select", options: PROFICIENCY_LEVEL_LABEL },
      },
    ],
  },
  {
    segment: "citizenships",
    title: "Citizenship",
    singular: "citizenship",
    description: "Confidential. Facts only — no document numbers are stored.",
    primaryField: "country_name",
    secondaryFields: ["citizenship_type"],
    embedded: false,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "country_name",
        label: "Country",
        control: { kind: "text", placeholder: "Nepal" },
        required: true,
      },
      {
        name: "country_code",
        label: "Country code",
        control: { kind: "text", placeholder: "NP" },
      },
      {
        name: "citizenship_type",
        label: "Acquired",
        control: { kind: "select", options: CITIZENSHIP_TYPE_LABEL },
      },
      dateField("acquired_at", "Acquired on"),
      { name: "is_primary", label: "Primary", control: { kind: "switch" } },
    ],
  },
  {
    segment: "training",
    title: "Training",
    singular: "training course",
    description: "Courses and programmes you've completed.",
    primaryField: "title",
    secondaryFields: ["provider", "result_status"],
    embedded: true,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "title",
        label: "Course",
        control: { kind: "text" },
        required: true,
      },
      { name: "provider", label: "Provider", control: { kind: "text" } },
      { name: "category", label: "Category", control: { kind: "text" } },
      dateField("start_date", "Started"),
      dateField("completion_date", "Completed"),
      {
        name: "duration_hours",
        label: "Hours",
        control: { kind: "number" },
      },
      {
        name: "delivery_mode",
        label: "Delivered",
        control: { kind: "select", options: TRAINING_DELIVERY_MODE_LABEL },
      },
      {
        name: "result_status",
        label: "Result",
        control: { kind: "select", options: TRAINING_RESULT_STATUS_LABEL },
      },
      {
        name: "certificate_reference",
        label: "Certificate reference",
        control: { kind: "text" },
        help: "A reference number, not a file — this section takes no uploads.",
      },
    ],
  },
  {
    segment: "career-history",
    title: "Career history",
    singular: "role",
    description: "Where you've worked before, inside or outside government.",
    primaryField: "position_title",
    secondaryFields: ["employer_name", "employment_type"],
    embedded: true,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "employer_name",
        label: "Employer",
        control: { kind: "text" },
        required: true,
      },
      {
        name: "position_title",
        label: "Role",
        control: { kind: "text" },
      },
      {
        name: "department_text",
        label: "Department",
        control: { kind: "text" },
      },
      {
        name: "employment_type",
        label: "Kind",
        control: { kind: "select", options: EMPLOYMENT_TYPE_LABEL },
      },
      dateField("start_date", "From"),
      dateField("end_date", "Until"),
      { name: "location_text", label: "Location", control: { kind: "text" } },
      {
        name: "responsibilities",
        label: "Responsibilities",
        control: { kind: "textarea", rows: 3 },
      },
      {
        name: "achievements",
        label: "Achievements",
        control: { kind: "textarea", rows: 3 },
      },
    ],
  },
  {
    segment: "awards",
    title: "Awards",
    singular: "award",
    description: "Recognition you've received.",
    primaryField: "title",
    secondaryFields: ["issuing_body", "scope"],
    embedded: true,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "title",
        label: "Award",
        control: { kind: "text" },
        required: true,
      },
      {
        name: "issuing_body",
        label: "Awarded by",
        control: { kind: "text" },
      },
      { name: "category", label: "Category", control: { kind: "text" } },
      dateField("award_date", "Awarded on"),
      {
        name: "scope",
        label: "Scope",
        control: { kind: "select", options: AWARD_SCOPE_LABEL },
      },
      {
        name: "description",
        label: "What it was for",
        control: { kind: "textarea", rows: 2 },
      },
    ],
  },
  {
    segment: "professional-memberships",
    title: "Professional memberships",
    singular: "membership",
    description: "Professional bodies you belong to.",
    primaryField: "organization_name",
    secondaryFields: ["membership_type", "status"],
    embedded: true,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "organization_name",
        label: "Organization",
        control: { kind: "text" },
        required: true,
      },
      {
        name: "membership_type",
        label: "Kind of membership",
        control: { kind: "text" },
      },
      dateField("start_date", "From"),
      dateField("end_date", "Until"),
      {
        name: "status",
        label: "Status",
        control: {
          kind: "select",
          options: PROFESSIONAL_MEMBERSHIP_STATUS_LABEL,
        },
      },
      {
        name: "jurisdiction",
        label: "Jurisdiction",
        control: { kind: "text" },
      },
    ],
  },
  {
    segment: "publications",
    title: "Publications",
    singular: "publication",
    description: "Anything you've published or contributed to.",
    primaryField: "title",
    secondaryFields: ["publisher", "contribution_type"],
    embedded: true,
    audited: false,
    verifiable: true,
    deactivatable: false,
    fields: [
      {
        name: "title",
        label: "Title",
        control: { kind: "text" },
        required: true,
      },
      {
        name: "contribution_type",
        label: "Kind",
        control: {
          kind: "select",
          options: PUBLICATION_CONTRIBUTION_TYPE_LABEL,
        },
      },
      { name: "publisher", label: "Publisher", control: { kind: "text" } },
      dateField("publication_date", "Published"),
      {
        name: "url_reference",
        label: "Link",
        control: { kind: "text", placeholder: "https://…" },
        help: "Must start with http:// or https://.",
      },
      {
        name: "contribution_role",
        label: "Your role",
        control: { kind: "text", placeholder: "Lead author" },
      },
      {
        name: "summary",
        label: "Summary",
        control: { kind: "textarea", rows: 3 },
      },
    ],
  },
];

export const SECTION_BY_SEGMENT = new Map(
  SECTION_DEFINITIONS.map((definition) => [definition.segment, definition]),
);

/**
 * Grouped for the page. The order is deliberate: the sections the organization
 * needs to reach or identify someone come first, then what they can do, then
 * the professional record. Confidentiality is called out per group because the
 * distinction genuinely changes who sees what.
 */
export interface SectionGroup {
  id: string;
  title: string;
  note?: string;
  segments: SectionSegment[];
}

export const SECTION_GROUPS: SectionGroup[] = [
  {
    id: "contact",
    title: "Contact and identity",
    note: "Only work contacts appear in the directory.",
    segments: ["contacts", "addresses", "emergency-contacts", "citizenships"],
  },
  {
    id: "capability",
    title: "Skills and languages",
    note: "This is what colleagues search the directory by.",
    segments: ["skills", "languages"],
  },
  {
    id: "record",
    title: "Professional record",
    segments: [
      "education",
      "certifications",
      "training",
      "career-history",
      "awards",
      "professional-memberships",
      "publications",
    ],
  },
];
