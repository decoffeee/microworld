import { createElement } from "react";
import type { AdminShellNavSection } from "@peppermint/admin";
import {
  BuildingsIcon,
  ClockCounterClockwiseIcon,
  GaugeIcon,
  IdentificationCardIcon,
  KeyIcon,
  LockKeyIcon,
  PackageIcon,
  ReceiptIcon,
  StackIcon,
  StarIcon,
  TreeStructureIcon,
  UsersIcon,
} from "@peppermint/ui/icons";

/** One size for every nav icon, so no row's glyph reads heavier than another's. */
const ICON_SIZE = 16;

/**
 * The admin navigation.
 *
 * **It grows with the build.** A row is added in the same phase as the route it
 * points at — never before it. A rail listing eleven sections where ten of them
 * 404 is worse than a short rail: it teaches the operator that the navigation
 * lies, and that is not a lesson they unlearn once the routes land.
 *
 * The shape it is growing towards (`.todo/implementation-admin.md`, Phase 9):
 *
 * ```
 * —           Overview
 * Catalogue   Products · Stock · Taxonomy
 * Sales       Orders · Customers · Reviews
 * Store       Company profile
 * Platform    Accounts (superadmin) · Audit log · Policy registry · Security
 * ```
 *
 * That grouping is the *stages of the work*, not a list of database tables:
 * what we sell, who bought it, how the shop presents itself, and who is allowed
 * to touch any of it. `Platform` is last and deliberately quiet — it is where
 * somebody goes to answer a question about the console, not to run the store.
 *
 * The `Accounts` row is the one that is not the same for everybody: account
 * management is `superadmin`-only, and Phase 9 makes the rail authority-aware
 * so an `admin` does not see the row at all. Hiding it rather than letting it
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
    key: "sales",
    label: "Sales",
    items: [
      {
        key: "orders",
        label: "Orders",
        href: "/orders",
        icon: createElement(ReceiptIcon, { size: ICON_SIZE }),
      },
      {
        key: "customers",
        label: "Customers",
        href: "/customers",
        icon: createElement(UsersIcon, { size: ICON_SIZE }),
      },
      {
        key: "reviews",
        // "Reviews", not "Moderation". The row names the thing; the screen
        // says what you do to it.
        label: "Reviews",
        href: "/reviews",
        icon: createElement(StarIcon, { size: ICON_SIZE }),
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
        key: "policy",
        label: "Policy registry",
        href: "/policy",
        icon: createElement(KeyIcon, { size: ICON_SIZE }),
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
 * **Hidden, not disabled.** `/accounts` is superadmin-only, and a greyed row
 * an `admin` can see but never open tells them the console has a room they are
 * locked out of — which is both a worse experience and a small disclosure. The
 * module still refuses the route on its own, because a hidden row is not a
 * guard: the URL can be typed, and it is the route that has to say no.
 */
const SUPERADMIN_ONLY = new Set(["accounts"]);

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
