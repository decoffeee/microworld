import { createElement } from "react";
import type { AdminShellNavSection } from "@peppermint/admin";
import {
  ChartDonutIcon,
  ChatTextIcon,
  EyeIcon,
  FileTextIcon,
  GlobeSimpleIcon,
  IdentificationCardIcon,
  MagnifyingGlassIcon,
  NoteIcon,
  PulseIcon,
  StackIcon,
  TargetIcon,
} from "@peppermint/ui/icons";

/** One size for every nav icon, so no row's glyph reads heavier than another's. */
const ICON_SIZE = 16;

/**
 * The admin navigation.
 *
 * The incumbent's rail is a list of *lenses over one corpus* — explore it,
 * monitor it, analyse it, alert on it, mail it. Every row is the same data
 * viewed again, which is why the object model underneath stays invisible and
 * why its most powerful features go unused.
 *
 * This rail is a list of *stages of the work*: what arrived, what we made of
 * it, what we are standing on, and whether the machine is telling the truth.
 *
 * ### The loop — the top block, no heading
 *
 * `Brief` is the landing page because the daily synthesis is the product, not a
 * scheduled email bolted to the side of a search tool. `Stories` is second
 * because a story — one real-world event, not one URL — is the unit every
 * figure is reported in; mention counts live underneath and are never the
 * headline. `Signals` is the machine saying *this changed* — a spike, a
 * sentiment shift, press and social diverging, a source that went quiet — as a
 * surface you read, not a notification rule you configure. `Search` is last in
 * the block on purpose: it answers the question the loop did not.
 *
 * ### Analysis — the block the incumbent does not have
 *
 * The machine drafts; a human writes the judgement. `Assessments` is where that
 * seam lives, so a half-finished piece of work is a first-class object rather
 * than an export sitting in someone's downloads folder.
 *
 * `Narratives` are persistent objects, not per-report findings — the point of
 * naming one is recognising it when it comes back in November. `Predictions` is
 * the row almost no intelligence product has: a scenario with a probability,
 * later marked right or wrong. It earns its place by being visible; a forecast
 * ledger nobody can see is a forecast ledger nobody keeps.
 *
 * ### Subjects — configuration, not a place you go to read
 *
 * `Watches` replaces "saved searches". A watch is a standing subject or an
 * event window, and it is what the collector runs on — so it belongs with the
 * things being watched, not in the toolbar of the query screen. `Entities` is
 * the dossier layer the watches and the stories both resolve against.
 *
 * ### Provenance — the honesty block
 *
 * `Sources` classifies every domain (original / syndicator / aggregator /
 * mirror), which is what makes "independent sources" a real number instead of
 * one wire story counted forty times. `Coverage` answers what we hold against
 * what we expected to hold: per-source baselines, gaps, and the retrieval stats
 * a report's limitations section is generated from. The incumbent has no
 * equivalent — there, absence and missing entitlements are invisible until you
 * trip over them mid-analysis.
 *
 * ### Deliberately absent
 *
 * - **Tags** — applied on a document, in place. A page for managing them is
 *   furniture.
 * - **Newsletters / digests / dashboards** — three ways to re-render the brief.
 *   One brief, one row, until something genuinely different is needed.
 * - **Comparisons, filter sets, author lists** — each is a watch or a filter
 *   away from something already on this rail.
 *
 * `matchExact` on Brief: it owns `/`, and prefix matching would leave it lit on
 * every route beneath it.
 *
 * `createElement` rather than JSX so this stays a `.ts` file: it is data, and
 * only the icons make it look otherwise.
 */
export const ADMIN_NAVIGATION: AdminShellNavSection[] = [
  {
    key: "loop",
    items: [
      {
        key: "brief",
        label: "Brief",
        href: "/",
        icon: createElement(NoteIcon, { size: ICON_SIZE }),
        matchExact: true,
      },
      {
        key: "stories",
        label: "Stories",
        href: "/stories",
        icon: createElement(StackIcon, { size: ICON_SIZE }),
      },
      {
        key: "signals",
        label: "Signals",
        href: "/signals",
        icon: createElement(PulseIcon, { size: ICON_SIZE }),
      },
      {
        key: "search",
        label: "Search",
        href: "/search",
        icon: createElement(MagnifyingGlassIcon, { size: ICON_SIZE }),
      },
    ],
  },
  {
    key: "analysis",
    label: "Analysis",
    items: [
      {
        key: "assessments",
        label: "Assessments",
        href: "/assessments",
        icon: createElement(FileTextIcon, { size: ICON_SIZE }),
      },
      {
        key: "narratives",
        label: "Narratives",
        href: "/narratives",
        icon: createElement(ChatTextIcon, { size: ICON_SIZE }),
      },
      {
        key: "predictions",
        label: "Predictions",
        href: "/predictions",
        icon: createElement(TargetIcon, { size: ICON_SIZE }),
      },
    ],
  },
  {
    key: "subjects",
    label: "Subjects",
    items: [
      {
        key: "watches",
        label: "Watches",
        href: "/watches",
        icon: createElement(EyeIcon, { size: ICON_SIZE }),
      },
      {
        key: "entities",
        label: "Entities",
        href: "/entities",
        icon: createElement(IdentificationCardIcon, { size: ICON_SIZE }),
      },
    ],
  },
  {
    key: "provenance",
    label: "Provenance",
    items: [
      {
        key: "sources",
        label: "Sources",
        href: "/sources",
        icon: createElement(GlobeSimpleIcon, { size: ICON_SIZE }),
      },
      {
        key: "coverage",
        label: "Coverage",
        href: "/coverage",
        icon: createElement(ChartDonutIcon, { size: ICON_SIZE }),
      },
    ],
  },
];
