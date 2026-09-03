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
 * Home is the root crumb, and on the root itself the trail would be one item
 * deep — a trail of one is not a trail. There the signed-in address takes the
 * second slot instead: on the landing page the useful "where am I" is *whose
 * session this is*, which otherwise only shows in the navbar's user block. It
 * appends only at the root; on any deeper page the route has real crumbs of its
 * own and the address would be noise between them.
 *
 * The house is the only glyph in the trail. It marks the one crumb that is a
 * place rather than a label — everything after it, the address included, is
 * read as text.
 */
export function useAdminBreadcrumbs(
  pathname: string,
  email?: string,
): AdminShellBreadcrumb[] {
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

    // The page *is* the root — the address, not the same word twice.
    if (!page || page.href === root.href) {
      return email ? [root, { key: "account", label: email }] : [root];
    }

    return [
      root,
      ...(section?.label ? [{ key: section.key, label: section.label }] : []),
      { key: page.key, label: page.label },
    ];
  }, [pathname, email]);
}
