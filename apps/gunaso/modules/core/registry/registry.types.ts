import type { ReactNode } from "react";

import type { MantineColor } from "@peppermint/ui";

/**
 * The registry's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so these
 * shapes are the frontend's proposal rather than a digest of `/sync-api`. They
 * are derived from the documented lifecycle in
 * `.references/ux-flows/diagrams/uc-013-drive-to-closure/states.md` and the
 * filter set in UC-003, not invented. When the real contract arrives, run
 * `/sync-api gunaso registry` and reconcile this file against it —
 * `registry.api.ts` is the only other place that has to move.
 */

/**
 * The complaint lifecycle. Every value here appears in the UC-013 state diagram;
 * anything not drawn there is refused by the backend.
 *
 * Three of these are never settable by hand — `ready_to_forward`, `forwarded`
 * and `forwarding_failed` are consequences of an SMTP conversation (UC-010). The
 * registry only ever *reports* status, so that distinction does not constrain
 * this module; it constrains the workspace.
 */
export type ComplaintStatus =
  | "draft"
  | "registered"
  | "under_classification"
  | "awaiting_manual_update"
  | "ready_to_forward"
  | "forwarded"
  | "forwarding_failed"
  | "resolved"
  | "closed"
  | "reopened";

/**
 * How the complaint reached the office.
 *
 * There is no complainant-facing portal in this release (UC-002), so every
 * channel is one a staff member transcribed from — `web_form` and `social_media`
 * mean staff copied it across, not that a citizen filed it directly.
 */
export type SourceChannel =
  | "phone"
  | "walk_in"
  | "email"
  | "postal"
  | "web_form"
  | "social_media"
  | "qr_code"
  | "referral"
  | "other";

/**
 * How much of the complainant's identity may be disclosed.
 *
 * Never searchable and never a column value beyond this label — UC-003 is
 * explicit that identity is deliberately unsearchable.
 */
export type IdentityMode = "anonymous" | "confidential" | "identified";

/** One row of the registry. */
export interface Complaint {
  /** Internal row id. Present on drafts, unlike `publicId`. */
  id: string;
  /**
   * The dictation-safe public identifier, e.g. `GN-2083-4KX92MB7QD`.
   *
   * `null` until the complaint is registered — no ID is minted before that
   * (UC-002), and rendering a placeholder that looks like one would be a lie the
   * format cannot afford.
   */
  publicId: string | null;
  title: string;
  status: ComplaintStatus;
  sourceChannel: SourceChannel;
  identityMode: IdentityMode;
  /**
   * Registration date in Bikram Sambat, `YYYY-MM-DD`, e.g. `2083-04-21`.
   * `null` for a draft, which has not been registered.
   */
  registeredAtBs: string | null;
  /** The same instant in the Gregorian calendar. `null` for a draft. */
  registeredAtAd: string | null;
}

/** Query parameters the registry list endpoint accepts. */
export interface ComplaintListParams {
  page: number;
  pageSize: number;
  /** Matches the public ID and the title **only** — never identity, never the description. */
  search: string;
  /**
   * Each filter takes exactly one value (UC-003). A multi-status view needs
   * several requests merged client-side; the API will not take a list.
   */
  status?: ComplaintStatus;
  sourceChannel?: SourceChannel;
  identityMode?: IdentityMode;
  registeredAt?: string;
  /** Filters on registration time, so drafts drop out of any fiscal-year view. */
  fiscalYear?: string;
}

export interface ComplaintListResult {
  rows: Complaint[];
  total: number;
}

/**
 * The narrative and provenance a draft carries.
 *
 * Split from `Complaint` because the registry list never reads these — a list
 * row is identity and status, and pulling the full narrative into it would
 * invite a column that leaks a confidential complainant's details.
 */
export interface ComplaintContent {
  title: string;
  /** The complainant's account, as given. Transcribed verbatim, never cleaned up. */
  description: string;
  /**
   * The operator's own summary — and the **only** narrative field still editable
   * once the complaint is registered.
   */
  staffSummary: string;
  sourceChannel: SourceChannel;
  /** Call log number, letter reference — whatever ties this to its paper trail. */
  sourceReference: string;
  /** How verification happened, which took place outside this system. */
  verificationNote: string;
  identityMode: IdentityMode;
  /**
   * Personal details. Refused outright when `identityMode` is `anonymous`
   * (`COMPLAINTS_IDENTITY_MODE_INVALID`), and redacted on every read — including
   * for administrators — when it is `confidential`.
   */
  complainantName: string;
  complainantPhone: string;
  complainantEmail: string;
  /** Set when someone reported on another person's behalf. */
  onBehalfOf: string;
}

/**
 * What the new/edit form edits.
 *
 * The index signature is here and **not** on `ComplaintContent` or on any
 * domain entity. `FormWrapper` constrains its generic to
 * `Record<string, unknown>`, so the form's value type has to carry one; the
 * entity types must not, because an index signature lets a typo'd key through
 * (CLAUDE.md → Anti-Patterns). Keeping it on this one alias is what lets both
 * rules hold at once.
 */
export interface ComplaintFormValues
  extends ComplaintContent, Record<string, unknown> {}

/** One complaint, in full. `GET /complaints/{id}/`. */
export interface ComplaintDetail extends Complaint, ComplaintContent {
  /**
   * Content freezes at registration. Anything but the staff summary needs an
   * administrator correction from here on, so the edit form reads this rather
   * than inferring it from `status`.
   */
  isRegistered: boolean;
}

/**
 * The register response — the one and only disclosure of the credential.
 *
 * There is no endpoint that reissues or recovers `trackingCredential`. If the
 * operator loses this response, the complainant has no way to track their
 * complaint. Nothing may persist it, log it, or put it in a URL.
 */
export interface RegisterResult {
  publicId: string;
  trackingCredential: string;
  registeredAtBs: string;
  registeredAtAd: string;
  registeredBy: string;
}

/** Why a register attempt failed, when it failed in a way the UI must distinguish. */
export type RegisterFailure = "already_registered" | "rate_limited" | "unknown";

/**
 * Props for the registry table's two private cell components
 * (`registry.columns.tsx`). Here rather than inline in that file, per
 * CLAUDE.md → TypeScript: props always live in a `.types.ts`.
 */
export interface RegistryCellLinesProps {
  primary: ReactNode;
  secondary: ReactNode;
  /** The Gregorian date, kept recoverable on the cell's tooltip. */
  title?: string;
}

export interface RegistryRowIconProps {
  href: string;
  label: string;
  icon: ReactNode;
  /**
   * The lever's own colour. Grey by default — a row of coloured icons is a row
   * of nothing. Set it only where one act on the row is the act.
   */
  color?: MantineColor;
}
