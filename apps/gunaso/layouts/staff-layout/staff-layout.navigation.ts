import { createElement } from "react";
import type { AdminShellNavSection } from "@peppermint/admin";
import {
  ArrowBendUpRightIcon,
  BellIcon,
  BooksIcon,
  CopySimpleIcon,
  GaugeIcon,
  MagnifyingGlassIcon,
  TagIcon,
} from "@peppermint/ui/icons";

/** One size for every nav icon, so no row's glyph reads heavier than another's. */
const ICON_SIZE = 16;

/**
 * The staff portal's navigation.
 *
 * Sections are grouped the way an operator would look for things — the work
 * itself, then the queues that feed it, then the account — rather than by table
 * name. `Dashboard` owns `/` and is matched exactly, so it goes unlit as soon as
 * you move to any route beneath it.
 *
 * There is deliberately no separate `Today` row: today's figures and the overall
 * board answer one question between them, so they are one page. Two rows leading
 * to halves of the same answer is a recognition failure (DESIGN.md §1.4).
 *
 * **Two queues are deliberately absent here.** Supplements awaiting a decision
 * and files awaiting inspection are things staff *read* while an administrator
 * decides — neither is work this operator can clear. They are reached from the
 * dashboard, where they read as status, rather than from a rail that promises
 * "here is your work".
 *
 * `createElement` rather than JSX so this stays a `.ts` file: it is data, and
 * only the icons make it look otherwise.
 */
export const STAFF_NAVIGATION: AdminShellNavSection[] = [
  {
    key: "work",
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        href: "/",
        icon: createElement(GaugeIcon, { size: ICON_SIZE }),
        matchExact: true,
      },
      {
        key: "registry",
        label: "Registry",
        href: "/registry",
        icon: createElement(BooksIcon, { size: ICON_SIZE }),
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
    key: "queues",
    label: "Queues",
    items: [
      {
        key: "unclassified",
        label: "Unclassified",
        href: "/queues/unclassified",
        icon: createElement(TagIcon, { size: ICON_SIZE }),
      },
      {
        key: "candidates",
        label: "Duplicate candidates",
        href: "/queues/candidates",
        icon: createElement(CopySimpleIcon, { size: ICON_SIZE }),
      },
      {
        key: "forwarding",
        label: "Forwarding",
        href: "/queues/forwarding",
        icon: createElement(ArrowBendUpRightIcon, { size: ICON_SIZE }),
      },
      {
        key: "notifications",
        label: "Notifications",
        href: "/queues/notifications",
        icon: createElement(BellIcon, { size: ICON_SIZE }),
      },
    ],
  },
];
