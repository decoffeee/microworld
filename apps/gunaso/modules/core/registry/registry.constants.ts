import {
  ArrowBendUpRightIcon,
  BuildingsIcon,
  EnvelopeSimpleIcon,
  GlobeSimpleIcon,
  MailboxIcon,
  MegaphoneSimpleIcon,
  PhoneIcon,
  QrCodeIcon,
  QuestionIcon,
} from "@peppermint/ui/icons";
import type { MantineColor } from "@peppermint/ui";
import type { Icon } from "@peppermint/ui/icons";

import type {
  ComplaintFormValues,
  ComplaintStatus,
  IdentityMode,
  SourceChannel,
} from "./registry.types";

/**
 * The vocabulary the registry is written in.
 *
 * Kept out of the components so a status never wears two colours or two names in
 * two places (DESIGN.md §1.8 — consistency is what lets an expert stop reading
 * the legend). The dashboard has its own, shorter status list; see the module
 * AI.md for why the two have not been merged.
 */

/**
 * Human labels. Sentence case, because these read inside a control, not as
 * headings. They match `COMPLAINT_TONES` in
 * `@/components/complaint-status-chip` word for word; that map owns the colour,
 * this one owns the filter menu. Change one and change the other.
 */
export const STATUS_LABELS: Record<ComplaintStatus, string> = {
  draft: "Draft",
  registered: "Registered",
  under_classification: "Under classification",
  awaiting_manual_update: "Awaiting update",
  ready_to_forward: "Ready to forward",
  forwarded: "Forwarded",
  forwarding_failed: "Forwarding failed",
  resolved: "Resolved",
  closed: "Closed",
  reopened: "Reopened",
};

/**
 * There is no status colour map here.
 *
 * There used to be, and it disagreed with `COMPLAINT_TONES` on six of the ten
 * statuses — the registry drew `registered` in brand green and `forwarded` in
 * violet while every other screen in the app drew them blue and cyan. That is
 * exactly the failure the comment at the top of this file claims to prevent
 * (DESIGN.md §1.8). One map, in `@/components/complaint-status-chip`, for the
 * whole app.
 */

export const CHANNEL_LABELS: Record<SourceChannel, string> = {
  phone: "Phone",
  walk_in: "Walk-in",
  email: "Email",
  postal: "Postal",
  web_form: "Web form",
  social_media: "Social media",
  qr_code: "QR code",
  referral: "Referral",
  other: "Other",
};

/**
 * A filled, coloured glyph per channel, so the column can be scanned rather
 * than read.
 *
 * Nine labels of similar length and shape ("Web form", "Walk-in", "Referral")
 * force the eye to read every cell to tell them apart. A solid silhouette in a
 * fixed hue does that work at a glance — filled rather than outlined because at
 * 12px an outline is a smudge, and the shape has to survive being small.
 *
 * The palette is **categorical, and grouped by how the complaint reached the
 * office** rather than assigned at random — spoken (phone, walk-in) sit in the
 * greens, written (email, postal) in the blues, self-serve digital (web form,
 * QR, social) in the violets, and a referral is orange because it came from
 * somewhere outside this office. Nothing here is a severity, and none of these
 * hues is used for severity anywhere else in the app.
 *
 * It is only ever a *second* cue. The label stays beside it at full contrast,
 * never replaced by it, and the glyph is `aria-hidden` — an icon alone is a
 * rebus, and colour alone fails a colourblind operator (DESIGN.md Layer 4).
 *
 * `other` is a grey question mark on purpose. It is the one value that means
 * "we did not record how this arrived", and a confident glyph would hide that.
 */
export const CHANNEL_GLYPHS: Record<
  SourceChannel,
  { icon: Icon; color: MantineColor }
> = {
  phone: { icon: PhoneIcon, color: "teal" },
  walk_in: { icon: BuildingsIcon, color: "green" },
  email: { icon: EnvelopeSimpleIcon, color: "blue" },
  postal: { icon: MailboxIcon, color: "indigo" },
  web_form: { icon: GlobeSimpleIcon, color: "violet" },
  social_media: { icon: MegaphoneSimpleIcon, color: "grape" },
  qr_code: { icon: QrCodeIcon, color: "cyan" },
  referral: { icon: ArrowBendUpRightIcon, color: "orange" },
  other: { icon: QuestionIcon, color: "gray" },
};

export const IDENTITY_LABELS: Record<IdentityMode, string> = {
  anonymous: "Anonymous",
  confidential: "Confidential",
  identified: "Identified",
};

/** `{ label, value }` option lists for the shell's filter menu. */
export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(
  ([value, label]) => ({ value, label }),
);
export const CHANNEL_OPTIONS = Object.entries(CHANNEL_LABELS).map(
  ([value, label]) => ({ value, label }),
);
export const IDENTITY_OPTIONS = Object.entries(IDENTITY_LABELS).map(
  ([value, label]) => ({ value, label }),
);

/**
 * What the search box covers, as a phrase completing "Searches …".
 *
 * UC-003 requires this to be permanently visible rather than confessed in an
 * empty state: a staff member who types a complainant's phone number will get
 * nothing back, and must be able to see why without guessing. The same string
 * feeds the no-results state.
 */
export const SEARCH_SCOPE_LABEL = "the complaint ID and title only";

export const SEARCH_PLACEHOLDER = "GN-2083-… or a title fragment";

/**
 * The statuses that earn a tab.
 *
 * Not all ten. A tab is a view the operator switches between all day, and one
 * tab per status would put ten segments on the row and cost a decision on every
 * glance (DESIGN.md §1.6). These five are the working states; everything else
 * remains reachable through the status filter, which takes any of the ten.
 *
 * `draft` leads because it is the one state that is *owed work by this
 * operator* — an unregistered complaint is a promise not yet made, and it has
 * no public ID and no registration date, so it is invisible to every
 * fiscal-year view. Ordering the rest follows the lifecycle.
 *
 * The tab filter is a `filter`, not a `forceFilter` — it goes to the API as a
 * query parameter rather than narrowing an already-paged response, so the count
 * and the pagination bar stay honest.
 */
export const TAB_STATUSES: ComplaintStatus[] = [
  "draft",
  "registered",
  "under_classification",
  "forwarded",
  "resolved",
];

/**
 * Identity modes, each with the sentence that makes it choosable.
 *
 * The labels alone are not enough: "Confidential" reads as "hidden from
 * everyone", and the operator has to know it means the opposite — recorded, then
 * redacted on read, recoverable only through an audited reveal. Getting this
 * wrong is not a UI slip, it is a promise made to a complainant that the system
 * will not keep.
 */
export const IDENTITY_OPTION_HINTS: Record<IdentityMode, string> = {
  anonymous:
    "No personal details at all. The complainant cannot be contacted about this.",
  confidential:
    "Details are recorded, then redacted on every read — including for administrators. Seeing them again takes a reasoned, recorded reveal.",
  identified:
    "Details are recorded and visible to staff working the complaint.",
};

/**
 * A blank draft.
 *
 * `sourceChannel` defaults to `phone` because it is the commonest intake and a
 * `Select` with no value costs a click on every single complaint. `identityMode`
 * defaults to `identified` — the mode that records the most — so that choosing
 * a more protective one is a deliberate act rather than something the operator
 * has to remember to undo.
 */
export const EMPTY_COMPLAINT_FORM: ComplaintFormValues = {
  title: "",
  description: "",
  staffSummary: "",
  sourceChannel: "phone",
  sourceReference: "",
  verificationNote: "",
  identityMode: "identified",
  complainantName: "",
  complainantPhone: "",
  complainantEmail: "",
  onBehalfOf: "",
};
