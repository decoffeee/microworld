import type {
  SeedComplaint,
  SeedComplaintStatus,
  SeedDate,
  SeedGovernmentBody,
  SeedIdentityMode,
  SeedPerson,
  SeedSourceChannel,
  SeedVocabularyEntry,
} from "./seed.types";

/**
 * The shared fixture seed.
 *
 * ## Why this exists
 *
 * Roughly twenty modules render slices of the same records. If each invented its
 * own the portal would be internally incoherent: a queue counting fourteen
 * complaints that the registry has never heard of, a workspace tab opening a
 * complaint whose ID appears in no list, a duplicate group naming members that
 * do not exist. Every cross-link in the wireframes would be a dead end, and the
 * whole point of building the flows would be lost.
 *
 * So the *identities* live here — complaints, people, government bodies,
 * vocabulary — and each module's own `.fixtures.ts` projects them into whatever
 * shape its endpoint returns. A module still owns its DTOs and its fixture file;
 * it just does not get to invent a complaint.
 *
 * ## What this is not
 *
 * Not a mock server, and not an API type. There is no latency, no request
 * matching, and no envelope. Every module's `.api.ts` is still the integration
 * seam; this is only the data those seams currently hand back.
 *
 * **Delete this directory when the backend is wired.** Nothing outside a
 * `.fixtures.ts` may import it.
 *
 * ## The dataset
 *
 * Sixteen complaints, chosen so every state the portal has to render is reachable
 * without editing code: drafts with no public ID, unclassified records for the
 * queue, a group of three describing one incident, a failed handoff, a resolved
 * and a closed record, and one reopened. `GN-2083-4KX92MB7QD` is the record the
 * wireframes walk through and is deliberately the richest.
 */

export const SEED_PEOPLE: SeedPerson[] = [
  { username: "r.shrestha", displayName: "R. Shrestha" },
  { username: "b.thapa", displayName: "B. Thapa" },
  { username: "s.gurung", displayName: "S. Gurung" },
];

export const SEED_ACTOR = SEED_PEOPLE[0]!;

/**
 * The dictation-safe public ID alphabet.
 *
 * I, L, O and U are excluded so a credential read down a phone line cannot be
 * transcribed back as 1, 1, 0 or V. Any fabricated ID must respect it — an ID
 * containing an O teaches the format wrong to everyone who reads the fixtures.
 */
export const PUBLIC_ID_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export const SEED_COMPLAINTS: SeedComplaint[] = [
  {
    id: "cmp-001",
    publicId: "GN-2083-4KX92MB7QD",
    title: "Ward 6 water supply interrupted for nine days",
    status: "under_classification",
    sourceChannel: "phone",
    sourceReference: "Call log 2083-04-21/118",
    identityMode: "confidential",
    description:
      "Caller reports that piped water to Ward 6 has been off since Bhadra 12. Households are carrying water from the tanker point near the school. Two tankers arrived last week and none since. The caller says the ward office told them the pump motor burned out and no replacement has been ordered.",
    staffSummary:
      "Nine-day supply outage in Ward 6 attributed to a failed pump motor. No replacement ordered. Tanker relief has stopped.",
    verificationNote:
      "Caller's ward confirmed against the tole address given. No documents received.",
    registeredAt: { bs: "2083-04-21", ad: "2026-08-05" },
    registeredBy: "r.shrestha",
    createdAt: { bs: "2083-04-21", ad: "2026-08-05" },
    createdBy: "r.shrestha",
    ageDays: 3,
    classificationId: "cls-001",
    groupCode: "DG-2083-02W5AT",
  },
  {
    id: "cmp-002",
    publicId: "GN-2083-7TQ4NB2HXK",
    title: "No water in Ward 6 since Bhadra",
    status: "registered",
    sourceChannel: "walk_in",
    sourceReference: "Counter slip 2083/0442",
    identityMode: "identified",
    description:
      "Resident attended the counter to report that the water supply to their tole has not run since the middle of Bhadra. They ask when it will be restored.",
    staffSummary: "",
    verificationNote: "Citizenship number sighted at the counter.",
    registeredAt: { bs: "2083-04-19", ad: "2026-08-03" },
    registeredBy: "b.thapa",
    createdAt: { bs: "2083-04-19", ad: "2026-08-03" },
    createdBy: "b.thapa",
    ageDays: 5,
    classificationId: null,
    groupCode: "DG-2083-02W5AT",
  },
  {
    id: "cmp-003",
    publicId: "GN-2083-9WFJ3KP6TN",
    title: "Water tanker did not arrive at the promised time",
    status: "registered",
    sourceChannel: "phone",
    sourceReference: "Call log 2083-04-18/094",
    identityMode: "anonymous",
    description:
      "Caller states a tanker was promised for the morning and did not arrive. They did not give a name.",
    staffSummary: "",
    verificationNote: "Anonymous call. Nothing verified beyond the ward named.",
    registeredAt: { bs: "2083-04-18", ad: "2026-08-02" },
    registeredBy: "r.shrestha",
    createdAt: { bs: "2083-04-18", ad: "2026-08-02" },
    createdBy: "r.shrestha",
    ageDays: 6,
    classificationId: null,
    groupCode: "DG-2083-02W5AT",
  },
  {
    id: "cmp-004",
    publicId: "GN-2083-2HMR8VC5XW",
    title: "Street light out on the Kalimati approach road",
    status: "forwarded",
    sourceChannel: "web_form",
    sourceReference: "web/2083/1188",
    identityMode: "identified",
    description:
      "Four street lights on the approach road have been out for a month. The road is used by school children before dawn in winter.",
    staffSummary:
      "Four lights out on a school route. Forwarded to the metropolitan city's works division.",
    verificationNote: "Location confirmed from the coordinates submitted.",
    registeredAt: { bs: "2083-04-11", ad: "2026-07-26" },
    registeredBy: "s.gurung",
    createdAt: { bs: "2083-04-11", ad: "2026-07-26" },
    createdBy: "s.gurung",
    ageDays: 13,
    classificationId: "cls-004",
    groupCode: null,
  },
  {
    id: "cmp-005",
    publicId: "GN-2083-6PB3TKN9ZR",
    title: "Ambulance refused to attend without payment",
    status: "forwarding_failed",
    sourceChannel: "phone",
    sourceReference: "Call log 2083-04-14/031",
    identityMode: "confidential",
    description:
      "Caller reports that an ambulance crew asked for cash before agreeing to attend a delivery case at night. The patient was taken by private vehicle.",
    staffSummary:
      "Alleged demand for payment before an emergency response. Handoff to the health office rejected at the mail server.",
    verificationNote:
      "Caller gave the vehicle number. Not independently checked.",
    registeredAt: { bs: "2083-04-14", ad: "2026-07-29" },
    registeredBy: "r.shrestha",
    createdAt: { bs: "2083-04-14", ad: "2026-07-29" },
    createdBy: "r.shrestha",
    ageDays: 10,
    classificationId: "cls-005",
    groupCode: null,
  },
  {
    id: "cmp-006",
    publicId: "GN-2083-5XQW7DJ2VH",
    title: "Land revenue office demanded an unofficial fee",
    status: "awaiting_manual_update",
    sourceChannel: "email",
    sourceReference: "gunaso@moha.gov.np 2083-04-09",
    identityMode: "confidential",
    description:
      "Complainant states a fee was demanded beyond the published schedule to release a land ownership certificate.",
    staffSummary:
      "Fee alleged beyond the published schedule. Referred; awaiting a response from the district office.",
    verificationNote: "Receipt image attached to the original email.",
    registeredAt: { bs: "2083-04-09", ad: "2026-07-24" },
    registeredBy: "b.thapa",
    createdAt: { bs: "2083-04-09", ad: "2026-07-24" },
    createdBy: "b.thapa",
    ageDays: 15,
    classificationId: "cls-006",
    groupCode: null,
  },
  {
    id: "cmp-007",
    publicId: "GN-2083-8NKD4RT6QM",
    title: "School boundary wall collapsed onto the footpath",
    status: "resolved",
    sourceChannel: "referral",
    sourceReference: "DEO referral 2083/019",
    identityMode: "identified",
    description:
      "A section of the boundary wall fell during rain. The rubble blocks the footpath and children walk on the carriageway.",
    staffSummary:
      "Wall rebuilt and the footpath cleared. Confirmed by the ward.",
    verificationNote: "Photographs supplied by the district education office.",
    registeredAt: { bs: "2083-03-28", ad: "2026-07-13" },
    registeredBy: "s.gurung",
    createdAt: { bs: "2083-03-28", ad: "2026-07-13" },
    createdBy: "s.gurung",
    ageDays: 26,
    classificationId: "cls-007",
    groupCode: null,
  },
  {
    id: "cmp-008",
    publicId: "GN-2083-3JVH9WX4BP",
    title: "Waste collection has not run on this street for a month",
    status: "closed",
    sourceChannel: "social_media",
    sourceReference: "Post reference 2083/SM/204",
    identityMode: "anonymous",
    description:
      "Public post reporting that the municipal waste vehicle has not visited the street since Shrawan.",
    staffSummary:
      "Collection route was changed without notice. Route restored and the change published.",
    verificationNote: "Post captured and the street identified from the image.",
    registeredAt: { bs: "2083-03-20", ad: "2026-07-05" },
    registeredBy: "r.shrestha",
    createdAt: { bs: "2083-03-20", ad: "2026-07-05" },
    createdBy: "r.shrestha",
    ageDays: 34,
    classificationId: "cls-008",
    groupCode: null,
  },
  {
    id: "cmp-009",
    publicId: "GN-2083-4RTM2QZ8KV",
    title: "Pension payment not credited for two quarters",
    status: "reopened",
    sourceChannel: "postal",
    sourceReference: "Letter 2083/PN/77",
    identityMode: "identified",
    description:
      "Pensioner writes that two quarterly payments have not reached their account despite the bank confirming the account is active.",
    staffSummary:
      "Closed once on a bank confirmation that proved wrong. Reopened at the complainant's request.",
    verificationNote: "Pension book copy enclosed with the letter.",
    registeredAt: { bs: "2083-02-14", ad: "2026-05-28" },
    registeredBy: "b.thapa",
    createdAt: { bs: "2083-02-14", ad: "2026-05-28" },
    createdBy: "b.thapa",
    ageDays: 72,
    classificationId: "cls-009",
    groupCode: null,
  },
  {
    // The worked example. Every workspace tab has real data for this one:
    // classified, forwarded to the District Health Office, three files, a note
    // and a published response, and a history that matches all of it.
    id: "cmp-010",
    publicId: "GN-2083-7CQF5NW3HT",
    title: "Health post closed during posted opening hours",
    status: "forwarded",
    sourceChannel: "phone",
    sourceReference: "Call log 2083-04-22/006",
    identityMode: "anonymous",
    description:
      "Caller found the health post shut at eleven in the morning with no notice on the door.",
    staffSummary:
      "Third report of an unannounced closure at this post since Jestha. Referred to the District Health Office with the two earlier call logs cited.",
    verificationNote: "Ward identified from the caller's description only.",
    registeredAt: { bs: "2083-04-22", ad: "2026-08-06" },
    registeredBy: "r.shrestha",
    createdAt: { bs: "2083-04-22", ad: "2026-08-06" },
    createdBy: "r.shrestha",
    ageDays: 3,
    classificationId: "cls-010",
    groupCode: null,
  },
  {
    id: "cmp-011",
    publicId: "GN-2083-9MZB6HK4WD",
    title: "Drinking water tested unsafe at the community tap",
    status: "registered",
    sourceChannel: "walk_in",
    sourceReference: "Counter slip 2083/0451",
    identityMode: "identified",
    description:
      "Resident brought a laboratory report showing coliform contamination at the community tap serving forty households.",
    staffSummary: "",
    verificationNote: "Laboratory report sighted and copied at the counter.",
    registeredAt: { bs: "2083-04-22", ad: "2026-08-06" },
    registeredBy: "b.thapa",
    createdAt: { bs: "2083-04-22", ad: "2026-08-06" },
    createdBy: "b.thapa",
    ageDays: 2,
    classificationId: null,
    groupCode: null,
  },
  {
    id: "cmp-012",
    publicId: "GN-2083-2WKJ8PR5NQ",
    title: "Bridge railing missing on the river crossing",
    status: "registered",
    sourceChannel: "qr_code",
    sourceReference: "QR/BRG/2083/12",
    identityMode: "anonymous",
    description:
      "Report submitted from the QR notice at the crossing: the railing on the upstream side is missing over about six metres.",
    staffSummary: "",
    verificationNote: "Location fixed by the QR notice's own identifier.",
    registeredAt: { bs: "2083-04-20", ad: "2026-08-04" },
    registeredBy: "s.gurung",
    createdAt: { bs: "2083-04-20", ad: "2026-08-04" },
    createdBy: "s.gurung",
    ageDays: 4,
    classificationId: null,
    groupCode: null,
  },
  {
    id: "cmp-013",
    publicId: "GN-2083-6HTN3XQ9BF",
    title: "Teacher absent from the secondary school for three weeks",
    status: "registered",
    sourceChannel: "referral",
    sourceReference: "Ward referral 2083/W6/08",
    identityMode: "confidential",
    description:
      "Parents' committee reports that the mathematics teacher has not attended for three weeks and no substitute has been arranged.",
    staffSummary: "",
    verificationNote: "Referral letter carries the ward chair's signature.",
    registeredAt: { bs: "2083-04-17", ad: "2026-08-01" },
    registeredBy: "r.shrestha",
    createdAt: { bs: "2083-04-17", ad: "2026-08-01" },
    createdBy: "r.shrestha",
    ageDays: 7,
    classificationId: null,
    groupCode: null,
  },
  {
    id: "cmp-014",
    publicId: "GN-2083-8QDW4MK7RJ",
    title: "Sewer overflow beside the vegetable market",
    status: "ready_to_forward",
    sourceChannel: "other",
    sourceReference: "Field note 2083/FN/22",
    identityMode: "anonymous",
    description:
      "Standing sewage beside the market stalls for several days. Reported by an inspector during a routine visit.",
    staffSummary:
      "Standing sewage adjacent to food stalls. Classified and drafted for handoff to the metropolitan city.",
    verificationNote: "Observed directly by the reporting inspector.",
    registeredAt: { bs: "2083-04-16", ad: "2026-07-31" },
    registeredBy: "s.gurung",
    createdAt: { bs: "2083-04-16", ad: "2026-07-31" },
    createdBy: "s.gurung",
    ageDays: 8,
    classificationId: "cls-014",
    groupCode: null,
  },
  {
    id: "cmp-015",
    publicId: null,
    title: "Untitled draft",
    status: "draft",
    sourceChannel: "phone",
    sourceReference: "",
    identityMode: "anonymous",
    description:
      "Caller rang off before the details were complete. Held as a draft pending a call back.",
    staffSummary: "",
    verificationNote: "",
    registeredAt: null,
    registeredBy: "",
    createdAt: { bs: "2083-04-23", ad: "2026-08-07" },
    createdBy: "r.shrestha",
    ageDays: 1,
    classificationId: null,
    groupCode: null,
  },
  {
    id: "cmp-016",
    publicId: null,
    title: "Road widening compensation not paid",
    status: "draft",
    sourceChannel: "walk_in",
    sourceReference: "Counter slip 2083/0455",
    identityMode: "identified",
    description:
      "Complainant states compensation agreed for land taken during road widening has not been paid after fourteen months.",
    staffSummary: "",
    verificationNote: "",
    registeredAt: null,
    registeredBy: "",
    createdAt: { bs: "2083-04-23", ad: "2026-08-07" },
    createdBy: "b.thapa",
    ageDays: 1,
    classificationId: null,
    groupCode: null,
  },
];

/**
 * Volume rows — `cmp-017` … `cmp-058`.
 *
 * The sixteen complaints above are hand-authored because each carries a state
 * the portal has to render correctly. These forty-two exist for a different
 * reason: **the registry needs enough depth to page, filter and sort against**,
 * and sixteen rows fit on one page and prove nothing.
 *
 * They are generated rather than typed out because their *content* is not the
 * point — their existence is. What matters is that each one is a real seed
 * complaint with a real id, so a row opened from the registry lands in a
 * working workspace instead of a "no such complaint". That was the bug this
 * block fixes: the registry used to invent its own `complaint-N` ids, and every
 * row in the app's main list was a dead end.
 *
 * The spread is deliberate: every status, every channel and every identity mode
 * appears, ages fan out from one day to two years so the aging bands have
 * something in each, and two more drafts land at the end so the no-public-ID
 * row is not a single special case.
 */
const VOLUME_TITLES = [
  "Street lighting out along the main bazaar approach road, reported twice before and still unrepaired",
  "Irrigation canal blocked upstream of the ward boundary",
  "School toilet block without running water since the term began",
  "Land registration paperwork returned without a stated reason",
  "Repeated power failure affecting the secondary school",
  "Road excavation left unfinished beside the health post",
  "Drain overflowing onto the lane after every rainfall",
  "Public tap running dry by mid-morning every day",
  "Ward office closed during posted hours on three visits",
  "Bridge approach slab cracked and settling",
  "Rubbish burning behind the market at night",
  "Footpath obstructed by construction material for a month",
  "Vaccination camp cancelled without notice",
  "Scholarship payment not received for two terms",
  "Boundary dispute marker removed overnight",
];

const VOLUME_STATUSES: SeedComplaintStatus[] = [
  "registered",
  "under_classification",
  "forwarded",
  "resolved",
  "awaiting_manual_update",
  "ready_to_forward",
  "forwarding_failed",
  "closed",
  "reopened",
];

const VOLUME_CHANNELS: SeedSourceChannel[] = [
  "phone",
  "walk_in",
  "email",
  "qr_code",
  "postal",
  "web_form",
  "referral",
  "social_media",
  "other",
];

const VOLUME_IDENTITIES: SeedIdentityMode[] = [
  "identified",
  "confidential",
  "anonymous",
];

/**
 * Dictation-safe suffix. The alphabet excludes I, L, O and U so a credential
 * read down a phone line cannot come back as 1, 1, 0 or V — the same rule the
 * real minting service follows.
 */
function volumePublicId(seed: number): string {
  let suffix = "";
  for (let index = 0; index < 10; index += 1) {
    suffix +=
      PUBLIC_ID_ALPHABET[(seed * 31 + index * 17) % PUBLIC_ID_ALPHABET.length];
  }
  return `GN-2083-${suffix}`;
}

/** Walks back one day at a time from 2083-04-21 BS / 2026-08-05 AD. */
function volumeDate(offset: number): SeedDate {
  const bsDay = 21 - (offset % 21);
  const ad = new Date(Date.UTC(2026, 7, 5) - offset * 86_400_000);
  return {
    bs: `2083-04-${String(bsDay).padStart(2, "0")}`,
    ad: ad.toISOString().slice(0, 10),
  };
}

const VOLUME_COMPLAINTS: SeedComplaint[] = Array.from(
  { length: 42 },
  (_, index): SeedComplaint => {
    const n = index + 17;
    const id = `cmp-${String(n).padStart(3, "0")}`;
    // The last two are drafts, so an unregistered row is not a single special
    // case sitting alone at the top of the list.
    const isDraft = index >= 40;
    const at = volumeDate(index + 2);
    const author = SEED_PEOPLE[index % SEED_PEOPLE.length]!;
    const title = VOLUME_TITLES[index % VOLUME_TITLES.length]!;

    return {
      id,
      publicId: isDraft ? null : volumePublicId(n),
      title,
      status: isDraft
        ? "draft"
        : VOLUME_STATUSES[index % VOLUME_STATUSES.length]!,
      sourceChannel: VOLUME_CHANNELS[index % VOLUME_CHANNELS.length]!,
      sourceReference: isDraft ? "" : `Ref 2083/${String(n).padStart(4, "0")}`,
      identityMode: VOLUME_IDENTITIES[index % VOLUME_IDENTITIES.length]!,
      description: `${title}. Recorded from the reporter's account at the time it was received.`,
      staffSummary: index % 3 === 0 ? `${title}. Referred onward.` : "",
      verificationNote: isDraft
        ? ""
        : "Location confirmed against the reference given.",
      registeredAt: isDraft ? null : at,
      registeredBy: isDraft ? "" : author.username,
      createdAt: at,
      createdBy: author.username,
      // Fanned out so every aging band has something in it rather than all
      // forty-two landing in "under 3 days".
      ageDays: [1, 2, 5, 9, 20, 45, 120, 400][index % 8]!,
      classificationId:
        index % 4 === 0 ? null : `cls-${String(n).padStart(3, "0")}`,
      groupCode: null,
    };
  },
);

SEED_COMPLAINTS.push(...VOLUME_COMPLAINTS);

/**
 * The complaint every wireframe walks through. Modules that need "the" complaint
 * take this rather than `SEED_COMPLAINTS[0]`, so the intent survives a reorder.
 */
export const SEED_FEATURED_COMPLAINT_ID = "cmp-001";

export function findSeedComplaint(id: string) {
  return SEED_COMPLAINTS.find((complaint) => complaint.id === id);
}

export function findSeedComplaintByPublicId(publicId: string) {
  return SEED_COMPLAINTS.find((complaint) => complaint.publicId === publicId);
}

export function seedPersonName(username: string): string {
  return (
    SEED_PEOPLE.find((person) => person.username === username)?.displayName ??
    username
  );
}

/**
 * The government body directory.
 *
 * `isSendable` is a separate field from `status` on purpose: both `active` and
 * `verified` bodies may receive a handoff, and the picker reads the flag. One
 * body here is deliberately inactive, and one has no primary recipient — that
 * second case is the crossing into the console the forwarding flow has to
 * handle.
 */
export const SEED_BODIES: SeedGovernmentBody[] = [
  {
    id: "gov-001",
    nameEn: "Kathmandu Metropolitan City — Water Division",
    nameNe: "काठमाडौँ महानगरपालिका — खानेपानी महाशाखा",
    status: "verified",
    isSendable: true,
    primaryRecipient: "water@kathmandu.gov.np",
    ccRecipients: ["records@kathmandu.gov.np"],
  },
  {
    id: "gov-002",
    nameEn: "Kathmandu Metropolitan City — Works Division",
    nameNe: "काठमाडौँ महानगरपालिका — निर्माण महाशाखा",
    status: "active",
    isSendable: true,
    primaryRecipient: "works@kathmandu.gov.np",
    ccRecipients: [],
  },
  {
    id: "gov-003",
    nameEn: "District Health Office, Kathmandu",
    nameNe: "जिल्ला स्वास्थ्य कार्यालय, काठमाडौँ",
    status: "verified",
    isSendable: true,
    primaryRecipient: "dho.ktm@mohp.gov.np",
    ccRecipients: [],
  },
  {
    id: "gov-004",
    nameEn: "Land Revenue Office, Dillibazar",
    nameNe: "मालपोत कार्यालय, दिल्लीबजार",
    status: "active",
    isSendable: true,
    // No primary recipient — the handoff flow must send the operator to the
    // console to add one rather than silently drafting to nobody.
    primaryRecipient: null,
    ccRecipients: [],
  },
  {
    id: "gov-005",
    nameEn: "District Education Office, Kathmandu",
    nameNe: "जिल्ला शिक्षा कार्यालय, काठमाडौँ",
    status: "inactive",
    isSendable: false,
    primaryRecipient: "deo.ktm@moest.gov.np",
    ccRecipients: [],
  },
];

/**
 * The classification vocabulary.
 *
 * Categories, subcategories, service types and the two geography levels that
 * are actually curated. **Municipality and ward are not here** — Nepal's 753
 * local units are not in the system, so those two fields are free text and the
 * form says so rather than faking a list.
 */
export const SEED_CATEGORIES: SeedVocabularyEntry[] = [
  {
    id: "cat-water",
    nameEn: "Water and sanitation",
    nameNe: "खानेपानी तथा सरसफाइ",
  },
  {
    id: "cat-roads",
    nameEn: "Roads and infrastructure",
    nameNe: "सडक तथा पूर्वाधार",
  },
  { id: "cat-health", nameEn: "Health services", nameNe: "स्वास्थ्य सेवा" },
  { id: "cat-education", nameEn: "Education", nameNe: "शिक्षा" },
  { id: "cat-revenue", nameEn: "Revenue and land", nameNe: "राजस्व तथा भूमि" },
  { id: "cat-conduct", nameEn: "Official conduct", nameNe: "कर्मचारी आचरण" },
];

export const SEED_SUBCATEGORIES: SeedVocabularyEntry[] = [
  {
    id: "sub-supply",
    nameEn: "Supply interruption",
    nameNe: "आपूर्ति अवरोध",
    parentId: "cat-water",
  },
  {
    id: "sub-quality",
    nameEn: "Water quality",
    nameNe: "पानीको गुणस्तर",
    parentId: "cat-water",
  },
  {
    id: "sub-sewer",
    nameEn: "Sewerage and drainage",
    nameNe: "ढल तथा निकास",
    parentId: "cat-water",
  },
  {
    id: "sub-lighting",
    nameEn: "Street lighting",
    nameNe: "सडक बत्ती",
    parentId: "cat-roads",
  },
  {
    id: "sub-surface",
    nameEn: "Road surface",
    nameNe: "सडक सतह",
    parentId: "cat-roads",
  },
  {
    id: "sub-bridge",
    nameEn: "Bridges and crossings",
    nameNe: "पुल तथा क्रसिङ",
    parentId: "cat-roads",
  },
  {
    id: "sub-emergency",
    nameEn: "Emergency response",
    nameNe: "आकस्मिक सेवा",
    parentId: "cat-health",
  },
  {
    id: "sub-facility",
    nameEn: "Facility availability",
    nameNe: "सेवा उपलब्धता",
    parentId: "cat-health",
  },
  {
    id: "sub-staffing",
    nameEn: "Staffing",
    nameNe: "जनशक्ति",
    parentId: "cat-education",
  },
  {
    id: "sub-fees",
    nameEn: "Fees and charges",
    nameNe: "शुल्क",
    parentId: "cat-revenue",
  },
  {
    id: "sub-compensation",
    nameEn: "Compensation",
    nameNe: "क्षतिपूर्ति",
    parentId: "cat-revenue",
  },
  {
    id: "sub-bribery",
    nameEn: "Improper demand",
    nameNe: "अनुचित माग",
    parentId: "cat-conduct",
  },
];

export const SEED_SERVICE_TYPES: SeedVocabularyEntry[] = [
  { id: "svc-delivery", nameEn: "Service delivery", nameNe: "सेवा प्रवाह" },
  {
    id: "svc-infra",
    nameEn: "Infrastructure maintenance",
    nameNe: "पूर्वाधार मर्मत",
  },
  { id: "svc-conduct", nameEn: "Staff conduct", nameNe: "कर्मचारी आचरण" },
  {
    id: "svc-payment",
    nameEn: "Payment and entitlement",
    nameNe: "भुक्तानी तथा हकदाबी",
  },
];

export const SEED_PROVINCES: SeedVocabularyEntry[] = [
  { id: "prv-1", nameEn: "Koshi", nameNe: "कोशी" },
  { id: "prv-2", nameEn: "Madhesh", nameNe: "मधेश" },
  { id: "prv-3", nameEn: "Bagmati", nameNe: "बागमती" },
  { id: "prv-4", nameEn: "Gandaki", nameNe: "गण्डकी" },
  { id: "prv-5", nameEn: "Lumbini", nameNe: "लुम्बिनी" },
  { id: "prv-6", nameEn: "Karnali", nameNe: "कर्णाली" },
  { id: "prv-7", nameEn: "Sudurpashchim", nameNe: "सुदूरपश्चिम" },
];

export const SEED_DISTRICTS: SeedVocabularyEntry[] = [
  { id: "dst-ktm", nameEn: "Kathmandu", nameNe: "काठमाडौँ", parentId: "prv-3" },
  { id: "dst-lal", nameEn: "Lalitpur", nameNe: "ललितपुर", parentId: "prv-3" },
  { id: "dst-bkt", nameEn: "Bhaktapur", nameNe: "भक्तपुर", parentId: "prv-3" },
  { id: "dst-chi", nameEn: "Chitwan", nameNe: "चितवन", parentId: "prv-3" },
  { id: "dst-kas", nameEn: "Kaski", nameNe: "कास्की", parentId: "prv-4" },
  { id: "dst-mor", nameEn: "Morang", nameNe: "मोरङ", parentId: "prv-1" },
];
