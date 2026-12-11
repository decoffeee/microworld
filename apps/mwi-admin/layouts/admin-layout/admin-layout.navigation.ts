import { createElement } from "react";
import type { AdminShellNavSection } from "@peppermint/admin";
import {
  ArticleIcon,
  BuildingsIcon,
  ClockCounterClockwiseIcon,
  FileTextIcon,
  GaugeIcon,
  HardDrivesIcon,
  IdentificationCardIcon,
  ImageIcon,
  LockKeyIcon,
  PackageIcon,
  PercentIcon,
  RowsIcon,
  QuestionIcon,
  SquaresFourIcon,
  StackIcon,
  TreeStructureIcon,
} from "@peppermint/ui/icons";

/** One size for every nav icon, so no row's glyph reads heavier than another's. */
const ICON_SIZE = 16;

/**
 * The admin navigation.
 *
 * **A row exists only for a route that exists.** A rail with rows that 404
 * teaches the operator that the navigation lies.
 *
 * The shape (`docs/requirements/mwi-admin-rebuild.md`):
 *
 * ```
 * —            Overview
 * Catalogue    Products · Stock · Structure
 * Storefront   Home hero · Home browse · Collections · FAQ · Blog · Pages
 * Promotions   Campaigns
 * Store        Company profile
 * Platform     Accounts (superadmin) · Audit log · Backups (superadmin) · Security
 * ```
 *
 * That grouping is the *stages of the work*, not a list of database tables:
 * what we sell, how the storefront presents it, what is on offer, and who is allowed
 * to touch any of it. `Platform` is last and deliberately quiet — it is where
 * somebody goes to answer a question about the console, not to run the store.
 *
 * `Accounts` and `Backups` are not the same for everybody: both are
 * `superadmin`-only, and `navigationFor` drops them for an `admin`. Hiding it rather than letting it
 * 403 is the rule everywhere in this app (`lib/superadmin.ts`) — a control you
 * cannot use is a question you should not have been asked.
 *
 * `matchExact` on Overview: it owns `/`, and prefix matching would leave it lit
 * on every route beneath it.
 *
 * `createElement` rather than JSX so this stays a `.ts` file: it is data, and
 * only the icons make it look otherwise.
 */
export const ADMIN_NAVIGATION: AdminShellNavSection[] = [
  {
    key: "overview",
    items: [
      {
        key: "overview",
        label: "Overview",
        href: "/",
        icon: createElement(GaugeIcon, { size: ICON_SIZE }),
        matchExact: true,
      },
    ],
  },
  {
    key: "catalogue",
    label: "Catalogue",
    items: [
      {
        key: "products",
        label: "Products",
        href: "/catalogue/products",
        icon: createElement(PackageIcon, { size: ICON_SIZE }),
      },
      {
        key: "stock",
        label: "Stock",
        href: "/catalogue/stock",
        icon: createElement(StackIcon, { size: ICON_SIZE }),
      },
      {
        key: "structure",
        // "Structure", not "Taxonomy". Nobody behind a counter says taxonomy.
        label: "Structure",
        href: "/catalogue",
        icon: createElement(TreeStructureIcon, { size: ICON_SIZE }),
        matchExact: true,
      },
    ],
  },
  {
    key: "storefront",
    label: "Storefront",
    items: [
      {
        key: "hero",
        label: "Home hero",
        href: "/storefront/hero",
        icon: createElement(ImageIcon, { size: ICON_SIZE }),
      },
      {
        key: "browse",
        label: "Home browse",
        href: "/storefront/browse",
        icon: createElement(RowsIcon, { size: ICON_SIZE }),
      },
      {
        key: "collections",
        label: "Collections",
        href: "/storefront/collections",
        icon: createElement(SquaresFourIcon, { size: ICON_SIZE }),
      },
      {
        key: "faq",
        label: "FAQ",
        href: "/storefront/faq",
        icon: createElement(QuestionIcon, { size: ICON_SIZE }),
      },
      {
        key: "blog",
        label: "Blog",
        href: "/storefront/blog",
        icon: createElement(ArticleIcon, { size: ICON_SIZE }),
      },
      {
        key: "pages",
        label: "Pages",
        href: "/storefront/pages",
        icon: createElement(FileTextIcon, { size: ICON_SIZE }),
      },
    ],
  },
  {
    key: "promotions",
    label: "Promotions",
    items: [
      {
        key: "campaigns",
        label: "Campaigns",
        href: "/campaigns",
        icon: createElement(PercentIcon, { size: ICON_SIZE }),
      },
    ],
  },
  {
    key: "store",
    label: "Store",
    items: [
      {
        key: "company",
        label: "Company profile",
        href: "/company",
        icon: createElement(BuildingsIcon, { size: ICON_SIZE }),
      },
    ],
  },
  {
    key: "platform",
    label: "Platform",
    items: [
      {
        key: "accounts",
        label: "Accounts",
        href: "/accounts",
        icon: createElement(IdentificationCardIcon, { size: ICON_SIZE }),
      },
      {
        key: "audit",
        label: "Audit log",
        href: "/audit",
        icon: createElement(ClockCounterClockwiseIcon, { size: ICON_SIZE }),
      },
      {
        key: "backups",
        label: "Backups",
        href: "/backups",
        icon: createElement(HardDrivesIcon, { size: ICON_SIZE }),
      },
      {
        key: "security",
        label: "Security",
        href: "/security",
        icon: createElement(LockKeyIcon, { size: ICON_SIZE }),
      },
    ],
  },
];

/**
 * The rows only a superadmin may see, by `key`.
 *
 * **Hidden, not disabled.** `/accounts` and `/backups` are superadmin-only, and a greyed row
 * an `admin` can see but never open tells them the console has a room they are
 * locked out of — which is both a worse experience and a small disclosure. The
 * module still refuses the route on its own, because a hidden row is not a
 * guard: the URL can be typed, and it is the route that has to say no.
 */
const SUPERADMIN_ONLY = new Set(["accounts", "backups"]);

/**
 * The rail this account actually gets.
 *
 * A function rather than a second constant, so there is one navigation and one
 * place that decides who sees what. A section that empties out is dropped
 * whole — a "Platform" heading over nothing is furniture.
 */
export function navigationFor(isSuperadmin: boolean): AdminShellNavSection[] {
  if (isSuperadmin) return ADMIN_NAVIGATION;

  return ADMIN_NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter((item) => !SUPERADMIN_ONLY.has(item.key)),
  })).filter((section) => section.items.length > 0);
}
