"use client";

import { createElement, useMemo } from "react";
import type { AdminShellBreadcrumb } from "@peppermint/admin";
import { HouseIcon } from "@peppermint/ui/icons";

import { STAFF_NAVIGATION } from "./staff-layout.navigation";

/**
 * Crumbs for routes that are not nav rows.
 *
 * A detail route has no sidebar entry to borrow a label from, and de-slugging
 * `/queues/scanning` into "Scanning" loses the words the wireframe chose. The
 * rest — anything with an id in it — carries its own header inside the module,
 * so the trail stops at the section rather than inventing a crumb for a record
 * it has not loaded.
 */
const EXTRA_CRUMBS: Record<string, { section?: string; label: string }> = {
  "/queues/supplements": { section: "Queues", label: "Supplements" },
  "/queues/scanning": { section: "Queues", label: "Files awaiting inspection" },
  "/registry/new": { section: undefined, label: "Register a complaint" },
  "/notifications/new": { section: "Queues", label: "Send a notification" },
};

/**
 * The trail for the current route.
 *
 * Derived from the nav config rather than from the path, so a crumb carries the
 * label an operator already read in the sidebar instead of a de-slugged URL
 * segment.
 *
 * Always rooted at the portal, so the trail has a fixed first step and a way
 * home from anywhere. The root is named "Gunaso Portal" rather than "Gunaso"
 * precisely because the navbar brand next to it says the latter — two labels a
 * few inches apart should not read as the same word twice.
 */
export function useStaffBreadcrumbs(pathname: string): AdminShellBreadcrumb[] {
  return useMemo(() => {
    const root: AdminShellBreadcrumb = {
      key: "root",
      label: "Gunaso Portal",
      icon: createElement(HouseIcon, { size: 12 }),
      href: "/",
    };

    const section = STAFF_NAVIGATION.find((s) =>
      s.items.some((item) => item.href === pathname),
    );
    const page = section?.items.find((item) => item.href === pathname);

    if (page) {
      return [
        root,
        ...(section?.label ? [{ key: section.key, label: section.label }] : []),
        { key: page.key, label: page.label },
      ];
    }

    const extra = EXTRA_CRUMBS[pathname];

    if (extra) {
      return [
        root,
        ...(extra.section ? [{ key: "section", label: extra.section }] : []),
        { key: "page", label: extra.label },
      ];
    }

    return [root];
  }, [pathname]);
}
