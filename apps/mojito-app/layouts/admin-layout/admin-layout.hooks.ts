"use client";

import { createElement, useMemo } from "react";
import type { AdminShellBreadcrumb } from "@peppermint/admin";
import { HouseIcon } from "@peppermint/ui/icons";

import { ADMIN_NAVIGATION } from "./admin-layout.navigation";

/**
 * The trail for the current route.
 *
 * Derived from the nav config rather than from the path, so a crumb carries the
 * label the operator already read in the sidebar instead of a de-slugged URL
 * segment.
 *
 * Home is the root crumb and the only page, so the trail is one item deep and
 * the root is not repeated beneath itself. When a second section lands, the
 * root stays fixed and the page appends to it.
 */
export function useAdminBreadcrumbs(pathname: string): AdminShellBreadcrumb[] {
  return useMemo(() => {
    const root: AdminShellBreadcrumb = {
      key: "root",
      label: "Home",
      icon: createElement(HouseIcon, { size: 12 }),
      href: "/",
    };

    const section = ADMIN_NAVIGATION.find((s) =>
      s.items.some((item) => item.href === pathname),
    );
    const page = section?.items.find((item) => item.href === pathname);

    // The page *is* the root — one crumb, not the same word twice.
    if (!page || page.href === root.href) return [root];

    return [
      root,
      ...(section?.label ? [{ key: section.key, label: section.label }] : []),
      { key: page.key, label: page.label },
    ];
  }, [pathname]);
}
